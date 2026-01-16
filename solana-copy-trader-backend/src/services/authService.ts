/**
 * 认证服务
 * 处理用户注册、登录和令牌管理
 */

import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { logger } from '@utils/logger';

interface TokenPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * 简单的密码哈希实现
 * 生产环境应使用 bcrypt
 */
function hashPassword(password: string, salt: string = crypto.randomBytes(16).toString('hex')): { hash: string; salt: string } {
  const hash = crypto
    .pbkdf2Sync(password, salt, 1000, 64, 'sha512')
    .toString('hex');
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const { hash: newHash } = hashPassword(password, salt);
  return newHash === hash;
}

/**
 * 认证服务类
 */
export class AuthService {
  private jwtSecret: string;
  private jwtExpiry: string;

  constructor(jwtSecret?: string, jwtExpiry?: string) {
    this.jwtSecret = jwtSecret || process.env.JWT_SECRET || 'your-secret-key-change-this';
    this.jwtExpiry = jwtExpiry || process.env.JWT_EXPIRY || '7d';

    if (this.jwtSecret === 'your-secret-key-change-this') {
      logger.warn('Using default JWT secret! Change JWT_SECRET in production!');
    }
  }

  /**
   * 哈希密码
   */
  hashPassword(password: string): { hash: string; salt: string } {
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    return hashPassword(password);
  }

  /**
   * 验证密码
   */
  verifyPassword(password: string, hash: string, salt: string): boolean {
    try {
      return verifyPassword(password, hash, salt);
    } catch (error) {
      logger.error('Password verification error:', error);
      return false;
    }
  }

  /**
   * 生成 JWT 令牌
   */
  generateToken(userId: string, email: string): string {
    try {
      const payload: TokenPayload = {
        userId,
        email,
      };

      const token = jwt.sign(payload, this.jwtSecret, {
        expiresIn: this.jwtExpiry,
        algorithm: 'HS256',
      });

      logger.debug('Token generated for user:', { userId, email });
      return token;
    } catch (error) {
      logger.error('Token generation error:', error);
      throw new Error('Failed to generate token');
    }
  }

  /**
   * 验证 JWT 令牌
   */
  verifyToken(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.jwtSecret, {
        algorithms: ['HS256'],
      }) as TokenPayload;

      return decoded;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        logger.warn('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        logger.warn('Invalid token:', error.message);
      } else {
        logger.error('Token verification error:', error);
      }
      return null;
    }
  }

  /**
   * 刷新令牌
   */
  refreshToken(token: string): string | null {
    const payload = this.verifyToken(token);
    if (!payload) {
      return null;
    }

    return this.generateToken(payload.userId, payload.email);
  }

  /**
   * 从令牌中提取用户 ID
   */
  extractUserId(token: string): string | null {
    const payload = this.verifyToken(token);
    return payload?.userId || null;
  }

  /**
   * 验证电子邮件格式
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * 验证钱包地址格式
   */
  isValidWalletAddress(address: string): boolean {
    // Solana 地址是 32-44 个 Base58 字符
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    return base58Regex.test(address);
  }

  /**
   * 生成随机令牌（用于重置密码等）
   */
  generateRandomToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * 验证请求中的令牌
   */
  extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }
}

/**
 * 创建认证服务实例
 */
export function createAuthService(): AuthService {
  return new AuthService();
}
