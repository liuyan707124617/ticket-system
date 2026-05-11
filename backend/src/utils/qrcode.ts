import crypto from 'crypto';

export function generateQrCodeHash(orderId: number, openid: string, secret: string): string {
  const timestamp = Math.floor(Date.now() / 30000) * 30000; // 30秒窗口
  const raw = `${orderId}${openid}${timestamp}${secret}`;
  const md5Hash = crypto.createHash('md5').update(raw).digest('hex');
  return crypto.createHash('sha256').update(md5Hash).digest('hex');
}

export function getNextRefreshTime(): Date {
  const now = new Date();
  now.setSeconds(now.getSeconds() + 30);
  return now;
}
