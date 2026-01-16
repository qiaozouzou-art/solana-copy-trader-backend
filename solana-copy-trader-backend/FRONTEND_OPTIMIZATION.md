# 前端代码优化方案

## 1. 拆分 TradingContext

当前 `TradingContext.tsx` 文件过大且职责复杂。建议按照以下方式拆分为多个专注的 Context：

### 1.1 ConfigContext - 配置管理

**文件**: `client/src/contexts/ConfigContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { loadConfig, saveConfig, type StoredConfig } from '@/lib/storage';

export interface BotConfig {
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
  rpcEndpoint: string;
  wssEndpoint: string;
}

interface ConfigContextType {
  config: BotConfig;
  updateConfig: (config: Partial<BotConfig>) => void;
  resetConfig: () => void;
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

const DEFAULT_CONFIG: BotConfig = {
  targetWallet: 'CyaE1VxvBrahnPWkqm5VsdCvyS2QmNht2UFrKJHga54o',
  copyRatio: 0.1,
  maxTradeAmount: 1.0,
  minTradeAmount: 0.01,
  slippageBps: 500,
  priorityFee: 100000,
  stopLoss: 10,
  takeProfit: 50,
  isStopLossEnabled: true,
  isTakeProfitEnabled: true,
  rpcEndpoint: 'https://api.mainnet-beta.solana.com',
  wssEndpoint: 'wss://api.mainnet-beta.solana.com',
};

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<BotConfig>(() => {
    const saved = loadConfig();
    return { ...DEFAULT_CONFIG, ...saved };
  });

  const updateConfig = useCallback((newConfig: Partial<BotConfig>) => {
    setConfig(prev => {
      const updated = { ...prev, ...newConfig };
      saveConfig(updated);
      return updated;
    });
  }, []);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    saveConfig(DEFAULT_CONFIG);
  }, []);

  return (
    <ConfigContext.Provider value={{ config, updateConfig, resetConfig }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within ConfigProvider');
  }
  return context;
}
```

### 1.2 WalletContext - 钱包管理

**文件**: `client/src/contexts/WalletContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { getWalletBalance, isValidSolanaAddress } from '@/lib/wallet';
import { loadWalletAddress, saveWalletAddress, loadTargetAddress, saveTargetAddress } from '@/lib/storage';

export interface WalletInfo {
  address: string;
  balance: number;
  lastUpdate: Date;
}

interface WalletContextType {
  targetWallet: WalletInfo | null;
  userWallet: WalletInfo | null;
  setTargetWalletAddress: (address: string) => void;
  setUserWalletAddress: (address: string) => void;
  refreshBalances: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [targetWallet, setTargetWallet] = useState<WalletInfo | null>(null);
  const [userWallet, setUserWallet] = useState<WalletInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rpcEndpoint = 'https://api.mainnet-beta.solana.com'; // 从 ConfigContext 获取

  const refreshBalances = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (targetWallet?.address && isValidSolanaAddress(targetWallet.address)) {
        const balance = await getWalletBalance(targetWallet.address, rpcEndpoint);
        setTargetWallet(prev => prev ? { ...prev, balance, lastUpdate: new Date() } : null);
      }

      if (userWallet?.address && isValidSolanaAddress(userWallet.address)) {
        const balance = await getWalletBalance(userWallet.address, rpcEndpoint);
        setUserWallet(prev => prev ? { ...prev, balance, lastUpdate: new Date() } : null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh balances');
    } finally {
      setIsLoading(false);
    }
  }, [targetWallet?.address, userWallet?.address, rpcEndpoint]);

  // 初始化钱包地址
  useEffect(() => {
    const targetAddr = loadTargetAddress();
    const userAddr = loadWalletAddress();

    if (targetAddr) {
      setTargetWallet({ address: targetAddr, balance: 0, lastUpdate: new Date() });
    }

    if (userAddr) {
      setUserWallet({ address: userAddr, balance: 0, lastUpdate: new Date() });
    }
  }, []);

  // 定期刷新余额
  useEffect(() => {
    refreshBalances();
    const interval = setInterval(refreshBalances, 30000);
    return () => clearInterval(interval);
  }, [refreshBalances]);

  const setTargetWalletAddress = useCallback((address: string) => {
    saveTargetAddress(address);
    setTargetWallet({ address, balance: 0, lastUpdate: new Date() });
  }, []);

  const setUserWalletAddress = useCallback((address: string) => {
    saveWalletAddress(address);
    setUserWallet({ address, balance: 0, lastUpdate: new Date() });
  }, []);

  return (
    <WalletContext.Provider value={{
      targetWallet,
      userWallet,
      setTargetWalletAddress,
      setUserWalletAddress,
      refreshBalances,
      isLoading,
      error,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
}
```

### 1.3 TradeContext - 交易管理

**文件**: `client/src/contexts/TradeContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export interface Trade {
  id: string;
  type: 'BUY' | 'SELL';
  tokenMint: string;
  tokenSymbol: string;
  inputAmount: number;
  outputAmount: number;
  timestamp: Date;
  signature: string;
  dex: string;
  status: 'pending' | 'success' | 'failed';
  pnl?: number;
}

interface TradeContextType {
  targetTrades: Trade[];
  userTrades: Trade[];
  addTargetTrade: (trade: Trade) => void;
  addUserTrade: (trade: Trade) => void;
  clearTrades: () => void;
}

const TradeContext = createContext<TradeContextType | undefined>(undefined);

export function TradeProvider({ children }: { children: ReactNode }) {
  const [targetTrades, setTargetTrades] = useState<Trade[]>([]);
  const [userTrades, setUserTrades] = useState<Trade[]>([]);

  const addTargetTrade = useCallback((trade: Trade) => {
    setTargetTrades(prev => [trade, ...prev].slice(0, 100)); // 保留最近 100 条
  }, []);

  const addUserTrade = useCallback((trade: Trade) => {
    setUserTrades(prev => [trade, ...prev].slice(0, 100));
  }, []);

  const clearTrades = useCallback(() => {
    setTargetTrades([]);
    setUserTrades([]);
  }, []);

  return (
    <TradeContext.Provider value={{
      targetTrades,
      userTrades,
      addTargetTrade,
      addUserTrade,
      clearTrades,
    }}>
      {children}
    </TradeContext.Provider>
  );
}

export function useTrade() {
  const context = useContext(TradeContext);
  if (!context) {
    throw new Error('useTrade must be used within TradeProvider');
  }
  return context;
}
```

### 1.4 BotContext - 机器人控制

**文件**: `client/src/contexts/BotContext.tsx`

```typescript
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface BotContextType {
  isRunning: boolean;
  isConnected: boolean;
  startBot: () => void;
  stopBot: () => void;
  setConnected: (connected: boolean) => void;
}

const BotContext = createContext<BotContextType | undefined>(undefined);

export function BotProvider({ children }: { children: ReactNode }) {
  const [isRunning, setIsRunning] = useState(false);
  const [isConnected, setIsConnected] = useState(true);

  const startBot = useCallback(() => {
    setIsRunning(true);
    // 这里应该调用后端 API 启动机器人
  }, []);

  const stopBot = useCallback(() => {
    setIsRunning(false);
    // 这里应该调用后端 API 停止机器人
  }, []);

  const setConnectedState = useCallback((connected: boolean) => {
    setIsConnected(connected);
  }, []);

  return (
    <BotContext.Provider value={{
      isRunning,
      isConnected,
      startBot,
      stopBot,
      setConnected: setConnectedState,
    }}>
      {children}
    </BotContext.Provider>
  );
}

export function useBot() {
  const context = useContext(BotContext);
  if (!context) {
    throw new Error('useBot must be used within BotProvider');
  }
  return context;
}
```

## 2. 优化 App.tsx

```typescript
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ConfigProvider } from "./contexts/ConfigContext";
import { WalletProvider } from "./contexts/WalletContext";
import { TradeProvider } from "./contexts/TradeContext";
import { BotProvider } from "./contexts/BotContext";
import Dashboard from "./pages/Dashboard";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Dashboard} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <ConfigProvider>
          <WalletProvider>
            <TradeProvider>
              <BotProvider>
                <TooltipProvider>
                  <Toaster 
                    position="top-right"
                    toastOptions={{
                      style: {
                        background: 'oklch(0.15 0.025 260)',
                        border: '1px solid oklch(0.3 0.04 260)',
                        color: 'oklch(0.95 0.01 260)',
                      },
                    }}
                  />
                  <Router />
                </TooltipProvider>
              </BotProvider>
            </TradeProvider>
          </WalletProvider>
        </ConfigProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
```

## 3. 性能优化建议

### 3.1 使用 useMemo 优化计算

在组件中使用 `useMemo` 包裹成本较高的计算：

```typescript
const pnlPercentage = useMemo(() => {
  if (!userWallet?.balance) return 0;
  return (totalPnL / userWallet.balance) * 100;
}, [totalPnL, userWallet?.balance]);
```

### 3.2 使用 useCallback 优化函数

```typescript
const handleRefresh = useCallback(async () => {
  await refreshBalances();
}, [refreshBalances]);
```

### 3.3 虚拟化长列表

对于交易历史列表，使用虚拟滚动库（如 `react-window`）来优化性能：

```typescript
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={400}
  itemCount={trades.length}
  itemSize={50}
  width="100%"
>
  {({ index, style }) => (
    <div style={style}>
      {/* 交易项 */}
    </div>
  )}
</FixedSizeList>
```

## 4. 与后端集成

### 4.1 创建 API 客户端

**文件**: `client/src/lib/api.ts`

```typescript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 添加认证令牌到请求头
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  // 配置 API
  config: {
    get: () => apiClient.get('/api/config'),
    update: (data: any) => apiClient.put('/api/config', data),
  },
  
  // 交易 API
  trades: {
    list: (configId: string) => apiClient.get(`/api/trades?configId=${configId}`),
    getStats: (configId: string) => apiClient.get(`/api/trades/stats?configId=${configId}`),
  },
  
  // 机器人 API
  bot: {
    start: (configId: string) => apiClient.post(`/api/bot/${configId}/start`),
    stop: (configId: string) => apiClient.post(`/api/bot/${configId}/stop`),
    status: (configId: string) => apiClient.get(`/api/bot/${configId}/status`),
  },
};
```

### 4.2 在 Context 中使用 API

```typescript
const startBot = useCallback(async () => {
  try {
    await api.bot.start(configId);
    setIsRunning(true);
  } catch (error) {
    console.error('Failed to start bot:', error);
  }
}, [configId]);
```

这样的拆分使得代码更加模块化、易于维护和测试。
