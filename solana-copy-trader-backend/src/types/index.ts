/**
 * 类型定义文件
 * 定义整个应用中使用的 TypeScript 类型
 */

// ============ 用户相关 ============
export interface User {
  id: string;
  email: string;
  walletAddress: string;
  encryptedPrivateKey?: string; // 可选，仅在后端存储私钥时使用
  createdAt: Date;
  updatedAt: Date;
}

// ============ 配置相关 ============
export interface BotConfig {
  id: string;
  userId: string;
  targetWallet: string;
  copyRatio: number; // 0.1 = 10%
  maxTradeAmount: number; // SOL
  minTradeAmount: number; // SOL
  slippageBps: number; // 基点，500 = 5%
  priorityFee: number; // lamports
  stopLoss: number; // 百分比，10 = 10%
  takeProfit: number; // 百分比，50 = 50%
  isStopLossEnabled: boolean;
  isTakeProfitEnabled: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============ 交易相关 ============
export type TradeType = 'BUY' | 'SELL';
export type TradeStatus = 'pending' | 'success' | 'failed';

export interface Trade {
  id: string;
  userId: string;
  configId: string;
  type: TradeType;
  tokenMint: string;
  tokenSymbol: string;
  inputAmount: number;
  outputAmount: number;
  inputToken: string; // 通常是 SOL
  outputToken: string; // 交易得到的代币
  price: number; // 执行价格
  signature: string; // 交易签名
  dex: string; // 交易所名称，如 Jupiter, Raydium
  status: TradeStatus;
  error?: string;
  timestamp: Date;
  createdAt: Date;
}

export interface TargetWalletTrade {
  id: string;
  configId: string;
  type: TradeType;
  tokenMint: string;
  tokenSymbol: string;
  inputAmount: number;
  outputAmount: number;
  signature: string;
  dex: string;
  timestamp: Date;
  createdAt: Date;
}

// ============ PnL 相关 ============
export interface PnLRecord {
  id: string;
  userId: string;
  configId: string;
  totalPnL: number; // SOL
  totalPnLPercent: number; // 百分比
  winRate: number; // 0-100
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  bestTrade: number;
  worstTrade: number;
  timestamp: Date;
}

// ============ 钱包相关 ============
export interface WalletInfo {
  address: string;
  balance: number; // SOL
  lastUpdate: Date;
}

// ============ API 响应 ============
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

// ============ WebSocket 事件 ============
export interface WebSocketEvent {
  type: 'trade' | 'balance_update' | 'pnl_update' | 'error' | 'status';
  data: any;
  timestamp: Date;
}

export interface TargetTradeEvent {
  type: 'target_trade';
  configId: string;
  trade: TargetWalletTrade;
  timestamp: Date;
}

export interface UserTradeEvent {
  type: 'user_trade';
  configId: string;
  trade: Trade;
  timestamp: Date;
}

// ============ Jupiter API 相关 ============
export interface JupiterQuote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: 'ExactIn' | 'ExactOut';
  slippageBps: number;
  priceImpactPct: string;
  routePlan: Array<{
    swapInfo: {
      ammKey: string;
      label: string;
      inputMint: string;
      outputMint: string;
      inAmount: string;
      outAmount: string;
    };
    percent: number;
  }>;
}

export interface JupiterSwapTransaction {
  swapTransaction: string; // base64 encoded transaction
  lastValidBlockHeight: number;
}

// ============ 监控相关 ============
export interface MonitoringState {
  isRunning: boolean;
  isConnected: boolean;
  lastUpdate: Date;
  error?: string;
}

// ============ 请求体类型 ============
export interface CreateBotConfigRequest {
  targetWallet: string;
  copyRatio: number;
  maxTradeAmount: number;
  minTradeAmount: number;
  slippageBps: number;
  priorityFee: number;
  stopLoss: number;
  takeProfit: number;
  isStopLossEnabled: boolean;
  isTakeProfitEnabled: boolean;
}

export interface UpdateBotConfigRequest extends Partial<CreateBotConfigRequest> {
  isActive?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest extends LoginRequest {
  walletAddress: string;
}
