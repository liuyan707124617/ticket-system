import cron from 'node-cron';
import { prisma } from '../../config/database';
import { incrementStock } from '../services/stock.service';
import redis from '../../config/redis';
import logger from '../middleware/logger';

/**
 * 订单超时取消定时任务
 * 每1分钟执行一次，取消超过5分钟未支付的订单
 */
export function startOrderTimeoutTask() {
  cron.schedule('* * * * *', async () => {
    try {
      const expiredOrders = await prisma.order.findMany({
        where: { status: 'pending', expireTime: { lt: new Date() } },
        include: { ticketType: true },
      });

      for (const order of expiredOrders) {
        await prisma.$transaction(async (tx) => {
          await tx.order.update({
            where: { id: order.id },
            data: { status: 'cancelled' },
          });

          // 回补库存
          await incrementStock(order.ticketTypeId, order.visitDate.toISOString().slice(0, 10), order.quantity);
        });

        await redis.del(`ticket:lock:${order.id}`);
        logger.info(`[TimeoutTask] 订单 ${order.orderNo} 已超时取消，库存已回补`);
      }
    } catch (err) {
      logger.error('[TimeoutTask] 执行失败', err as Error);
    }
  });

  logger.info('[TimeoutTask] 订单超时取消任务已启动');
}

/**
 * 库存一致性校验
 * 每1小时执行一次，对比Redis和MySQL库存
 */
export function startStockCheckTask() {
  cron.schedule('0 * * * *', async () => {
    try {
      const stocks = await prisma.dailyStock.findMany({
        include: { ticketType: true },
      });

      const pipeline = redis.pipeline();
      for (const stock of stocks) {
        const key = `ticket:stock:${stock.ticketTypeId}:${stock.date.toISOString().slice(0, 10)}`;
        pipeline.get(key);
      }
      const results = await pipeline.exec();

      for (let i = 0; i < stocks.length; i++) {
        const stock = stocks[i];
        const redisVal = results?.[i]?.[1] as string | null;
        const redisStock = redisVal ? parseInt(redisVal, 10) : null;
        const dbStock = stock.totalStock - stock.soldCount - stock.lockedCount;

        if (redisStock !== null && redisStock !== dbStock) {
          logger.warn(`[StockCheck] 库存不一致: ${stock.ticketType.name} ${stock.date} Redis=${redisStock} DB=${dbStock}`);
          // 自动补偿：以Redis为准更新数据库
          await prisma.dailyStock.update({
            where: { ticketTypeId_date: { ticketTypeId: stock.ticketTypeId, date: stock.date } },
            data: { lockedCount: Math.max(0, stock.totalStock - stock.soldCount - redisStock) },
          });
        }
      }
    } catch (err) {
      logger.error('[StockCheck] 执行失败', err as Error);
    }
  });

  logger.info('[StockCheck] 库存一致性校验任务已启动');
}
