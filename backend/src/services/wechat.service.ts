import axios from 'axios';
import { wechatConfig } from '../config/wechat';

const WECHAT_API = 'https://api.weixin.qq.com';

/**
 * 通过微信授权code换取openid
 * MVP阶段：若无真实微信环境，走Mock逻辑
 */
export async function codeToOpenId(code: string): Promise<{
  openid: string;
  sessionKey?: string;
}> {
  // 开发环境：Mock openid
  if (process.env.NODE_ENV === 'development' && code.startsWith('mock_')) {
    return {
      openid: `wx_openid_${code.replace('mock_', '')}`,
      sessionKey: 'mock_session_key',
    };
  }

  const url = `${WECHAT_API}/sns/jscode2session?appid=${wechatConfig.appId}&secret=${wechatConfig.appSecret}&js_code=${code}&grant_type=authorization_code`;
  const { data } = await axios.get(url);

  if (data.errcode) {
    throw new Error(`微信授权失败: ${data.errcode} ${data.errmsg}`);
  }

  return {
    openid: data.openid,
    sessionKey: data.session_key,
  };
}
