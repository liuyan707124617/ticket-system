import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import { codeToOpenId } from '../../services/wechat.service';

/**
 * 游客端微信授权登录
 * POST /api/tourist/auth/login
 */
export async function login(req: Request, res: Response) {
  const { code, phone, idCard } = req.body;

  if (!code) {
    return errorResponse(res, 1001, '缺少微信授权code');
  }

  try {
    const { openid } = await codeToOpenId(code);

    // 查找或创建用户
    let user = await prisma.user.findUnique({ where: { openid } });

    const isNewUser = !user;

    if (!user) {
      user = await prisma.user.create({
        data: { openid, phone, idCard },
      });
    } else {
      // 更新用户信息（手机号可能变化）
      if (phone || idCard) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { phone, idCard },
        });
      }
    }

    // 脱敏手机号
    const maskedPhone = user.phone
      ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
      : null;

    return successResponse(res, {
      openid: user.openid,
      phone: maskedPhone,
      isNewUser,
    });
  } catch (err: any) {
    console.error('[TouristAuth] 授权失败:', err.message);
    return errorResponse(res, 1002, '微信授权失败');
  }
}
