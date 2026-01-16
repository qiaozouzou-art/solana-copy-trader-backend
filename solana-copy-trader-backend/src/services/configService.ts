/**
 * 配置服务
 * 管理机器人配置的创建、更新和查询
 */

import { BotConfig, CreateBotConfigRequest, UpdateBotConfigRequest } from '@types/index';
import { logger } from '@utils/logger';

/**
 * 模拟数据存储（实际应使用数据库）
 */
const configStore = new Map<string, BotConfig>();

/**
 * 配置服务类
 */
export class ConfigService {
  /**
   * 创建新配置
   */
  async createConfig(userId: string, data: CreateBotConfigRequest): Promise<BotConfig> {
    try {
      // 验证输入
      this.validateConfig(data);

      const config: BotConfig = {
        id: this.generateId(),
        userId,
        targetWallet: data.targetWallet,
        copyRatio: data.copyRatio,
        maxTradeAmount: data.maxTradeAmount,
        minTradeAmount: data.minTradeAmount,
        slippageBps: data.slippageBps,
        priorityFee: data.priorityFee,
        stopLoss: data.stopLoss,
        takeProfit: data.takeProfit,
        isStopLossEnabled: data.isStopLossEnabled,
        isTakeProfitEnabled: data.isTakeProfitEnabled,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 保存到存储
      configStore.set(config.id, config);

      logger.info('Config created:', { configId: config.id, userId });
      return config;
    } catch (error) {
      logger.error('Failed to create config:', error);
      throw error;
    }
  }

  /**
   * 获取配置
   */
  async getConfig(configId: string, userId: string): Promise<BotConfig | null> {
    try {
      const config = configStore.get(configId);

      if (!config) {
        logger.warn('Config not found:', { configId });
        return null;
      }

      // 验证所有权
      if (config.userId !== userId) {
        logger.warn('Unauthorized config access:', { configId, userId });
        return null;
      }

      return config;
    } catch (error) {
      logger.error('Failed to get config:', error);
      throw error;
    }
  }

  /**
   * 更新配置
   */
  async updateConfig(
    configId: string,
    userId: string,
    data: UpdateBotConfigRequest
  ): Promise<BotConfig | null> {
    try {
      const config = await this.getConfig(configId, userId);

      if (!config) {
        return null;
      }

      // 验证更新的数据
      if (data.targetWallet) {
        this.validateWalletAddress(data.targetWallet);
      }

      // 更新配置
      const updatedConfig: BotConfig = {
        ...config,
        ...data,
        updatedAt: new Date(),
      };

      configStore.set(configId, updatedConfig);

      logger.info('Config updated:', { configId, userId });
      return updatedConfig;
    } catch (error) {
      logger.error('Failed to update config:', error);
      throw error;
    }
  }

  /**
   * 列出用户的所有配置
   */
  async listConfigs(userId: string, page: number = 1, pageSize: number = 10): Promise<{
    configs: BotConfig[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    try {
      const allConfigs = Array.from(configStore.values()).filter(c => c.userId === userId);

      const total = allConfigs.length;
      const start = (page - 1) * pageSize;
      const configs = allConfigs.slice(start, start + pageSize);

      logger.debug('Configs listed:', { userId, total, page, pageSize });

      return {
        configs,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    } catch (error) {
      logger.error('Failed to list configs:', error);
      throw error;
    }
  }

  /**
   * 删除配置
   */
  async deleteConfig(configId: string, userId: string): Promise<boolean> {
    try {
      const config = await this.getConfig(configId, userId);

      if (!config) {
        return false;
      }

      configStore.delete(configId);

      logger.info('Config deleted:', { configId, userId });
      return true;
    } catch (error) {
      logger.error('Failed to delete config:', error);
      throw error;
    }
  }

  /**
   * 激活/停用配置
   */
  async toggleConfig(configId: string, userId: string, isActive: boolean): Promise<BotConfig | null> {
    return this.updateConfig(configId, userId, { isActive });
  }

  /**
   * 验证配置数据
   */
  private validateConfig(data: CreateBotConfigRequest): void {
    // 验证目标钱包
    this.validateWalletAddress(data.targetWallet);

    // 验证比例
    if (data.copyRatio <= 0 || data.copyRatio > 1) {
      throw new Error('Copy ratio must be between 0 and 1');
    }

    // 验证金额
    if (data.minTradeAmount <= 0 || data.maxTradeAmount <= 0) {
      throw new Error('Trade amounts must be positive');
    }

    if (data.minTradeAmount > data.maxTradeAmount) {
      throw new Error('Min trade amount must be less than max trade amount');
    }

    // 验证滑点
    if (data.slippageBps < 0 || data.slippageBps > 10000) {
      throw new Error('Slippage BPS must be between 0 and 10000');
    }

    // 验证止损止盈
    if (data.stopLoss <= 0 || data.stopLoss > 100) {
      throw new Error('Stop loss must be between 0 and 100');
    }

    if (data.takeProfit <= 0 || data.takeProfit > 1000) {
      throw new Error('Take profit must be between 0 and 1000');
    }
  }

  /**
   * 验证钱包地址
   */
  private validateWalletAddress(address: string): void {
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    if (!base58Regex.test(address)) {
      throw new Error('Invalid Solana wallet address');
    }
  }

  /**
   * 生成唯一 ID
   */
  private generateId(): string {
    return `config_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

/**
 * 创建配置服务实例
 */
export function createConfigService(): ConfigService {
  return new ConfigService();
}
