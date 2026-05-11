import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import logger from './middleware/logger';
import { errorHandler } from './middleware/error-handler';
import touristRoutes from './routes/tourist';
import adminRoutes from './routes/admin';
import callbackRoutes from './routes/callback';
import redis from './config/redis';
import { prisma } from './config/database';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// 全局中间件
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://your-domain.com']
    : ['http://localhost:5173', 'http://localhost:3001'],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session（管理后台）
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000, // 8小时
  },
}));

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 路由
app.use('/api/tourist', touristRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/callback', callbackRoutes);

// 错误处理
app.use(errorHandler);

// 启动服务器
async function start() {
  try {
    // 测试数据库连接
    await prisma.$connect();
    logger.info('[DB] MySQL连接成功');

    // 测试Redis连接
    await redis.ping();
    logger.info('[Redis] Redis连接成功');

    app.listen(PORT, () => {
      logger.info(`[Server] 服务已启动 http://localhost:${PORT}`);
      logger.info(`[Env] ${process.env.NODE_ENV} 模式`);
    });
  } catch (error) {
    logger.error('[Startup] 启动失败', error as Error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGTERM', async () => {
  logger.info('[Shutdown] 收到SIGTERM，正在关闭...');
  await prisma.$disconnect();
  redis.quit();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('[Shutdown] 收到SIGINT，正在关闭...');
  await prisma.$disconnect();
  redis.quit();
  process.exit(0);
});

start();
