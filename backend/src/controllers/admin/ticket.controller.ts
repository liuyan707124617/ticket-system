import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';

/**
 * 获取票种列表
 * GET /api/admin/ticket-types
 */
export async function list(_req: Request, res: Response) {
  const ticketTypes = await prisma.ticketType.findMany({
    orderBy: { id: 'asc' },
  });

  return successResponse(res, {
    list: ticketTypes.map((t) => ({
      id: t.id,
      name: t.name,
      basePrice: Number(t.basePrice),
      status: t.status,
      limitPerUser: t.limitPerUser,
      createTime: t.createdAt,
    })),
  });
}

/**
 * 编辑票种
 * PUT /api/admin/ticket-types/:id
 */
export async function update(req: Request, res: Response) {
  const id = parseInt(req.params.id, 10);
  const { name, basePrice, status, limitPerUser } = req.body;

  const ticketType = await prisma.ticketType.findUnique({ where: { id } });
  if (!ticketType) {
    return errorResponse(res, 1001, '票种不存在');
  }

  await prisma.ticketType.update({
    where: { id },
    data: { name, basePrice, status, limitPerUser },
  });

  return successResponse(res, null, '票种信息已更新');
}
