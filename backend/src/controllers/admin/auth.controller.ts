import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import bcrypt from 'bcrypt';
import svgCaptcha from 'svg-captcha';

// 内存存储验证码（生产环境应存Redis）
const captchaStore = new Map<string, string>();

/**
 * 获取验证码
 * GET /api/admin/auth/captcha
 */
export async function getCaptcha(req: Request, res: Response) {
  const captcha = svgCaptcha.create({
    size: 4,
    noise: 2,
    width: 120,
    height: 40,
    fontSize: 50,
  });

  const captchaId = `cap_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  // 验证码5分钟有效
  captchaStore.set(captchaId, captcha.text.toLowerCase());
  setTimeout(() => captchaStore.delete(captchaId), 5 * 60 * 1000);

  return successResponse(res, {
    captchaId,
    captchaImage: `data:image/svg+xml;base64,${Buffer.from(captcha.data).toString('base64')}`,
  });
}

/**
 * 管理员登录
 * POST /api/admin/auth/login
 */
export async function login(req: Request, res: Response) {
  const { username, password, captcha, captchaId } = req.body;

  // 校验必填参数
  if (!username || !password || !captcha || !captchaId) {
    return errorResponse(res, 1001, '缺少必填参数');
  }

  // 校验验证码
  const storedCaptcha = captchaStore.get(captchaId);
  if (!storedCaptcha || storedCaptcha !== captcha.toLowerCase()) {
    captchaStore.delete(captchaId);
    return errorResponse(res, 1001, '验证码错误');
  }
  captchaStore.delete(captchaId);

  // 查找管理员
  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin) {
    return errorResponse(res, 1002, '用户名或密码错误');
  }

  // 校验密码
  const validPassword = await bcrypt.compare(password, admin.passwordHash);
  if (!validPassword) {
    return errorResponse(res, 1002, '用户名或密码错误');
  }

  // 写入Session
  (req.session as any).adminId = admin.id;
  (req.session as any).username = admin.username;
  (req.session as any).role = admin.role;

  return successResponse(res, {
    adminId: admin.id,
    username: admin.username,
    role: admin.role,
    permissions: JSON.parse(admin.permissions),
  });
}

/**
 * 退出登录
 * POST /api/admin/auth/logout
 */
export async function logout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) {
      return errorResponse(res, 9001, '退出失败');
    }
    res.clearCookie('connect.sid');
    return successResponse(res, null, '已退出登录');
  });
}
