import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import redis from '../../config/redis';

/**
 * 查询指定日期、票种的库存详情（管理后台）
 * GET /api/admin/stock/:date/:ticketTypeId
 */
export async function getStock(req: Request, res: Response) {
  const { date, ticketTypeId } = req.params;
  const id = parseInt(ticketTypeId, 10);

  const stock = await prisma.dailyStock.findUnique({
    where: { ticketTypeId_date: { ticketTypeId: id, date: new Date(date) } },
    include: { ticketType: true },
  });

  if (!stock) {
    return errorResponse(res, 3002, '库存数据不存在');
  }

  // 从Redis获取实时数据
  const redisStock = await redis.get(`ticket:stock:${id}:${date}`);
  const redisRemaining = redisStock ? parseInt(redisStock, 10) : null;

  return successResponse(res, {
    date,
    ticketTypeId: id,
    ticketTypeName: stock.ticketType.name,
    totalStock: stock.totalStock,
    soldCount: stock.soldCount,
    lockedCount: stock.lockedCount,
    remainingStock: redisRemaining ?? (stock.totalStock - stock.soldCount - stock.lockedCount),
    updateTime: stock.updatedAt,
  });
}

/**
 * 设置每日库存
 * PUT /api/admin/stock
 */
export async function setStock(req: Request, res: Response) {
  const { ticketTypeId, date, totalStock } = req.body;

  if (!ticketTypeId || !date || totalStock === undefined) {
    return errorResponse(res, 1001, '缺少必填参数');
  }

  const ticketType = await prisma.ticketType.findUnique({ where: { id: ticketTypeId } });
  if (!ticketType) {
    return errorResponse(res, 1001, '票种不存在');
  }

  await prisma.dailyStock.upsert({
    where: {
      ticketTypeId_date: { ticketTypeId, date: new Date(date) },
    },
    update: { totalStock },
    create: { ticketTypeId, date: new Date(date), totalStock },
  });

  return successResponse(res, null, '库存设置已保存');
}

/**
 * 查询指定日期、票种的库存（游客端）
 * GET /api/tourist/stock/:date/:ticketTypeId
 */
export async function getTouristStock(req: Request, res: Response) {
  const { date, ticketTypeId } = req.params;
  const id = parseInt(ticketTypeId, 10);

  const stock = await prisma.dailyStock.findUnique({
    where: { ticketTypeId_date: { ticketTypeId: id, date: new Date(date) } },
  });

  if (!stock) {
    return errorResponse(res, 3002, '库存数据不存在');
  }

  const redisStock = await redis.get(`ticket:stock:${id}:${date}`);
  const remaining = redisStock ? parseInt(redisStock, 10) : Math.max(0, stock.totalStock - stock.soldCount - stock.lockedCount);

  let status = 'normal';
  if (remaining === 0) status = 'sold_out';
  else if (remaining <= 10) status = 'critical';
  else if (remaining <= 30) status = 'warning';

  return successResponse(res, {
    date,
    ticketTypeId: id,
    totalStock: stock.totalStock,
    soldCount: stock.soldCount,
    remainingStock: remaining,
    status,
  });
}
