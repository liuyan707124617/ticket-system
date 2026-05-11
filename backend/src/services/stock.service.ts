import { prisma } from '../../config/database';

// Redis key前缀
const STOCK_KEY = 'ticket:stock';
const LOCK_KEY = 'ticket:lock';
const LOCK_TTL = 300; // 5分钟

/**
 * 获取指定日期、票种的Redis库存key
 */
function stockKey(ticketTypeId: number, date: string): string {
  return `${STOCK_KEY}:${ticketTypeId}:${date}`;
}

/**
 * 订单锁key
 */
function lockKey(orderId: string): string {
  return `${LOCK_KEY}:${orderId}`;
}

/**
 * 从Redis获取剩余库存
 */
export async function getRemainingStock(ticketTypeId: number, date: string): Promise<number | null> {
  const redis = (await import('../../config/redis')).default;
  const key = stockKey(ticketTypeId, date);
  const stock = await redis.get(key);
  return stock ? parseInt(stock, 10) : null;
}

/**
 * 原子扣减库存（DECR）
 * 返回扣减后的值，-1表示库存不足
 */
export async function decrementStock(ticketTypeId: number, date: string, quantity: number): Promise<{
  success: boolean;
  remaining: number;
}> {
  const redis = (await import('../../config/redis')).default;
  const key = stockKey(ticketTypeId, date);

  const remaining = await redis.decrby(key, quantity);
  if (remaining < 0) {
    // 库存不足，回滚
    await redis.incrby(key, quantity);
    return { success: false, remaining: 0 };
  }
  return { success: true, remaining };
}

/**
 * 回补库存（INCR）
 */
export async function incrementStock(ticketTypeId: number, date: string, quantity: number): Promise<void> {
  const redis = (await import('../../config/redis')).default;
  const key = stockKey(ticketTypeId, date);
  await redis.incrby(key, quantity);
}

/**
 * 设置订单锁
 */
export async function setOrderLock(orderId: string): Promise<boolean> {
  const redis = (await import('../../config/redis')).default;
  const key = lockKey(orderId);
  const result = await redis.set(key, '1', 'EX', LOCK_TTL, 'NX');
  return result === 'OK';
}

/**
 * 删除订单锁
 */
export async function removeOrderLock(orderId: string): Promise<void> {
  const redis = (await import('../../config/redis')).default;
  const key = lockKey(orderId);
  await redis.del(key);
}

/**
 * 从数据库初始化当日Redis库存
 */
export async function initDailyStock(date: string): Promise<void> {
  const { prisma } = await import('../../config/database');
  const redis = (await import('../../config/redis')).default;

  const stocks = await prisma.dailyStock.findMany({
    where: { date: new Date(date) },
  });

  const pipeline = redis.pipeline();
  for (const stock of stocks) {
    const key = stockKey(stock.ticketTypeId, date);
    const remaining = stock.totalStock - stock.soldCount - stock.lockedCount;
    pipeline.set(key, remaining.toString());
    // 设置过期时间到当天24点
    const expireSeconds = Math.max(0, 86400 - (new Date().getHours() * 3600 + new Date().getMinutes() * 60 + new Date().getSeconds()));
    pipeline.expire(key, expireSeconds);
  }
  await pipeline.exec();
}
