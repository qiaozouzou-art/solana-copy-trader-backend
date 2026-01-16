/**
 * 认证中间件
 * 验证请求中的 JWT 令牌
 */

import { Request, Response, NextFunction } from 'express';
import { AuthService } from '@services/authService';
import { logger } from '@utils/logger';

// 扩展 Express Request 类型
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      email?: string;
      token?: string;
    }
  }
}

const authService = new AuthService();

/**
 * 认证中间件
 * 验证请求中的 Bearer 令牌
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    const token = authService.extractTokenFromHeader(authHeader);

    if (!token) {
      logger.warn('Missing or invalid authorization header');
      res.status(401).json({
        success: false,
        error: 'Missing authorization token',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    const payload = authService.verifyToken(token);
    if (!payload) {
      logger.warn('Invalid or expired token');
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    // 将用户信息附加到请求对象
    req.userId = payload.userId;
    req.email = payload.email;
    req.token = token;

    logger.debug('User authenticated:', { userId: payload.userId, email: payload.email });
    next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication error',
      code: 'INTERNAL_ERROR',
    });
  }
}

/**
 * 可选认证中间件
 * 如果提供了令牌则验证，否则继续
 */
export function optionalAuth(req: Request, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    const token = authService.extractTokenFromHeader(authHeader);

    if (token) {
      const payload = authService.verifyToken(token);
      if (payload) {
        req.userId = payload.userId;
        req.email = payload.email;
        req.token = token;
        logger.debug('User authenticated (optional):', { userId: payload.userId });
      }
    }

    next();
  } catch (error) {
    logger.error('Optional authentication middleware error:', error);
    next(); // 继续，即使出错
  }
}

/**
 * 验证用户所有权
 * 确保用户只能访问自己的资源
 */
export function verifyOwnership(req: Request, res: Response, next: NextFunction): void {
  const userId = req.userId;
  const resourceUserId = req.params.userId || req.body.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      error: 'User not authenticated',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  if (resourceUserId && userId !== resourceUserId) {
    logger.warn('Unauthorized resource access attempt:', { userId, resourceUserId });
    res.status(403).json({
      success: false,
      error: 'Forbidden: You do not have access to this resource',
      code: 'FORBIDDEN',
    });
    return;
  }

  next();
}

/**
 * 导出认证服务供其他模块使用
 */
export { authService };
