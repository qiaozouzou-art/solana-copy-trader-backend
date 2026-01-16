/**
 * 交易服务
 * 管理交易记录和 PnL 计算
 */

import { Trade, TargetWalletTrade, PnLRecord, TradeStatus, TradeType } from '@types/index';
import { logger } from '@utils/logger';

/**
 * 模拟数据存储
 */
const tradeStore = new Map<string, Trade>();
const targetTradeStore = new Map<string, TargetWalletTrade>();
const pnlStore = new Map<string, PnLRecord>();

/**
 * 交易服务类
 */
export class TradeService {
  /**
   * 记录用户交易
   */
  async recordTrade(trade: Omit<Trade, 'id' | 'createdAt'>): Promise<Trade> {
    try {
      const fullTrade: Trade = {
        ...trade,
        id: this.generateId(),
        createdAt: new Date(),
      };

      tradeStore.set(fullTrade.id, fullTrade);

      logger.info('Trade recorded:', {
        tradeId: fullTrade.id,
        type: fullTrade.type,
        tokenSymbol: fullTrade.tokenSymbol,
      });

      return fullTrade;
    } catch (error) {
      logger.error('Failed to record trade:', error);
      throw error;
    }
  }

  /**
   * 记录目标钱包交易
   */
  async recordTargetTrade(trade: Omit<TargetWalletTrade, 'id' | 'createdAt'>): Promise<TargetWalletTrade> {
    try {
      const fullTrade: TargetWalletTrade = {
        ...trade,
        id: this.generateId(),
        createdAt: new Date(),
      };

      targetTradeStore.set(fullTrade.id, fullTrade);

      logger.info('Target trade recorded:', {
        tradeId: fullTrade.id,
        type: fullTrade.type,
        tokenSymbol: fullTrade.tokenSymbol,
      });

      return fullTrade;
    } catch (error) {
      logger.error('Failed to record target trade:', error);
      throw error;
    }
  }

  /**
   * 获取交易历史
   */
  async getTrades(
    configId: string,
    filters?: {
      type?: TradeType;
      status?: TradeStatus;
      startDate?: Date;
      endDate?: Date;
    },
    pagination?: { page: number; pageSize: number }
  ): Promise<{
    trades: Trade[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    try {
      let trades = Array.from(tradeStore.values()).filter(t => t.configId === configId);

      // 应用过滤器
      if (filters?.type) {
        trades = trades.filter(t => t.type === filters.type);
      }

      if (filters?.status) {
        trades = trades.filter(t => t.status === filters.status);
      }

      if (filters?.startDate) {
        trades = trades.filter(t => new Date(t.timestamp) >= filters.startDate!);
      }

      if (filters?.endDate) {
        trades = trades.filter(t => new Date(t.timestamp) <= filters.endDate!);
      }

      // 按时间排序（最新优先）
      trades.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // 分页
      const page = pagination?.page || 1;
      const pageSize = pagination?.pageSize || 20;
      const total = trades.length;
      const start = (page - 1) * pageSize;
      const paginatedTrades = trades.slice(start, start + pageSize);

      return {
        trades: paginatedTrades,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    } catch (error) {
      logger.error('Failed to get trades:', error);
      throw error;
    }
  }

  /**
   * 获取目标钱包交易
   */
  async getTargetTrades(
    configId: string,
    pagination?: { page: number; pageSize: number }
  ): Promise<{
    trades: TargetWalletTrade[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    try {
      let trades = Array.from(targetTradeStore.values()).filter(t => t.configId === configId);

      // 按时间排序（最新优先）
      trades.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // 分页
      const page = pagination?.page || 1;
      const pageSize = pagination?.pageSize || 20;
      const total = trades.length;
      const start = (page - 1) * pageSize;
      const paginatedTrades = trades.slice(start, start + pageSize);

      return {
        trades: paginatedTrades,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    } catch (error) {
      logger.error('Failed to get target trades:', error);
      throw error;
    }
  }

  /**
   * 计算 PnL 统计
   */
  async calculatePnL(
    configId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<PnLRecord> {
    try {
      const { trades } = await this.getTrades(configId, { startDate, endDate });

      if (trades.length === 0) {
        return {
          id: this.generateId(),
          userId: '',
          configId,
          totalPnL: 0,
          totalPnLPercent: 0,
          winRate: 0,
          totalTrades: 0,
          winningTrades: 0,
          losingTrades: 0,
          bestTrade: 0,
          worstTrade: 0,
          timestamp: new Date(),
        };
      }

      // 计算 PnL
      let totalPnL = 0;
      let winningTrades = 0;
      let losingTrades = 0;
      let bestTrade = -Infinity;
      let worstTrade = Infinity;

      for (const trade of trades) {
        const pnl = trade.pnl || 0;
        totalPnL += pnl;

        if (pnl > 0) {
          winningTrades++;
        } else if (pnl < 0) {
          losingTrades++;
        }

        bestTrade = Math.max(bestTrade, pnl);
        worstTrade = Math.min(worstTrade, pnl);
      }

      const totalTrades = trades.length;
      const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

      // 假设初始资金为 10 SOL
      const initialBalance = 10;
      const totalPnLPercent = (totalPnL / initialBalance) * 100;

      const pnlRecord: PnLRecord = {
        id: this.generateId(),
        userId: '',
        configId,
        totalPnL,
        totalPnLPercent,
        winRate,
        totalTrades,
        winningTrades,
        losingTrades,
        bestTrade: bestTrade === -Infinity ? 0 : bestTrade,
        worstTrade: worstTrade === Infinity ? 0 : worstTrade,
        timestamp: new Date(),
      };

      logger.info('PnL calculated:', {
        configId,
        totalPnL,
        winRate: winRate.toFixed(2),
        totalTrades,
      });

      return pnlRecord;
    } catch (error) {
      logger.error('Failed to calculate PnL:', error);
      throw error;
    }
  }

  /**
   * 更新交易状态
   */
  async updateTradeStatus(tradeId: string, status: TradeStatus, error?: string): Promise<Trade | null> {
    try {
      const trade = tradeStore.get(tradeId);

      if (!trade) {
        logger.warn('Trade not found:', { tradeId });
        return null;
      }

      const updatedTrade: Trade = {
        ...trade,
        status,
        error,
      };

      tradeStore.set(tradeId, updatedTrade);

      logger.info('Trade status updated:', { tradeId, status });
      return updatedTrade;
    } catch (error) {
      logger.error('Failed to update trade status:', error);
      throw error;
    }
  }

  /**
   * 获取交易统计
   */
  async getTradeStats(configId: string): Promise<{
    totalTrades: number;
    successfulTrades: number;
    failedTrades: number;
    pendingTrades: number;
    totalVolume: number;
  }> {
    try {
      const { trades } = await this.getTrades(configId);

      const stats = {
        totalTrades: trades.length,
        successfulTrades: trades.filter(t => t.status === 'success').length,
        failedTrades: trades.filter(t => t.status === 'failed').length,
        pendingTrades: trades.filter(t => t.status === 'pending').length,
        totalVolume: trades.reduce((sum, t) => sum + t.inputAmount, 0),
      };

      return stats;
    } catch (error) {
      logger.error('Failed to get trade stats:', error);
      throw error;
    }
  }

  /**
   * 生成唯一 ID
   */
  private generateId(): string {
    return `trade_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * 创建交易服务实例
 */
export function createTradeService(): TradeService {
  return new TradeService();
}
