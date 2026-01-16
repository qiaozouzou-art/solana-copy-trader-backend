/**
 * 后端服务主入口
 * Express 服务器和 WebSocket 配置
 */

import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import { logger } from '@utils/logger';

// 加载环境变量
dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// ============ 中间件 ============
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============ 健康检查端点 ============
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============ API 路由 ============
import authRoutes from '@routes/auth';
import configRoutes from '@routes/config';
import tradeRoutes from '@routes/trade';
import botRoutes from '@routes/bot';

app.use('/api/auth', authRoutes);
app.use('/api/config', configRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/bot', botRoutes);

// 导出 botService 供 WebSocket 使用
export { botService };

// ============ WebSocket 事件处理 ============
import { BotService } from '@services/botService';
import { createWebSocketManager } from '@services/websocketManager';

const botService = new BotService();
const wsManager = createWebSocketManager(io, botService);

logger.info('WebSocket manager initialized');

// ============ 错误处理中间件 ============
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);

  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ============ 404 处理 ============
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
  });
});

// ============ 服务器启动 ============
const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${PORT}`);
  logger.info(`📡 WebSocket server ready on ws://localhost:${PORT}`);
  logger.info(`🌍 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
});

// ============ 优雅关闭 ============
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully...');
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// 未捕获的异常处理
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export { app, io };
