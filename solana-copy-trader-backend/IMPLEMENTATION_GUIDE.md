# 完整实现指南

## 第一阶段：后端基础设施

### 1. 数据库设置

#### 1.1 安装 PostgreSQL

```bash
# macOS
brew install postgresql@15

# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib

# 启动服务
sudo systemctl start postgresql
```

#### 1.2 创建数据库

```bash
# 连接到 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE solana_copy_trader;

# 创建用户
CREATE USER trader_user WITH PASSWORD 'secure_password';

# 授予权限
ALTER ROLE trader_user SET client_encoding TO 'utf8';
ALTER ROLE trader_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE trader_user SET default_transaction_deferrable TO on;
ALTER ROLE trader_user SET default_transaction_read_only TO off;
GRANT ALL PRIVILEGES ON DATABASE solana_copy_trader TO trader_user;

# 退出
\q
```

#### 1.3 更新 .env 文件

```bash
DATABASE_URL=postgresql://trader_user:secure_password@localhost:5432/solana_copy_trader
```

#### 1.4 运行数据库迁移

```bash
# 生成迁移文件
pnpm run db:push

# 查看数据库
pnpm run db:studio
```

### 2. 安装依赖

```bash
cd solana-copy-trader-backend
pnpm install
```

### 3. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入实际的配置值
```

### 4. 启动开发服务器

```bash
pnpm run dev
```

服务器将在 `http://localhost:3001` 启动。

---

## 第二阶段：实现核心服务

### 1. 实现认证服务

**文件**: `src/services/authService.ts`

```typescript
import jwt from 'jsonwebtoken';
import { hash, compare } from 'bcrypt';

export class AuthService {
  async hashPassword(password: string): Promise<string> {
    return hash(password, 10);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return compare(password, hash);
  }

  generateToken(userId: string, email: string): string {
    return jwt.sign(
      { userId, email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: process.env.JWT_EXPIRY || '7d' }
    );
  }

  verifyToken(token: string): { userId: string; email: string } | null {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    } catch {
      return null;
    }
  }
}
```

### 2. 实现配置服务

**文件**: `src/services/configService.ts`

```typescript
import { db } from '@config/database';
import { botConfigs } from '@config/database';
import { BotConfig, CreateBotConfigRequest } from '@types/index';

export class ConfigService {
  async createConfig(userId: string, data: CreateBotConfigRequest): Promise<BotConfig> {
    // 验证目标钱包地址
    // 保存到数据库
    // 返回配置
  }

  async getConfig(configId: string, userId: string): Promise<BotConfig | null> {
    // 获取配置并验证所有权
  }

  async updateConfig(configId: string, userId: string, data: Partial<CreateBotConfigRequest>): Promise<BotConfig> {
    // 更新配置
  }

  async listConfigs(userId: string, page: number, pageSize: number) {
    // 列出用户的所有配置
  }

  async deleteConfig(configId: string, userId: string): Promise<void> {
    // 删除配置
  }
}
```

### 3. 实现交易服务

**文件**: `src/services/tradeService.ts`

```typescript
import { db } from '@config/database';
import { trades, targetWalletTrades } from '@config/database';

export class TradeService {
  async recordTrade(tradeData: any): Promise<void> {
    // 记录用户交易到数据库
  }

  async recordTargetTrade(tradeData: any): Promise<void> {
    // 记录目标钱包交易到数据库
  }

  async getTrades(configId: string, filters: any, pagination: any) {
    // 获取交易历史
  }

  async calculatePnL(configId: string, startDate?: Date, endDate?: Date) {
    // 计算 PnL 统计
  }

  async getTargetTrades(configId: string, pagination: any) {
    // 获取目标钱包交易
  }
}
```

### 4. 实现机器人服务

**文件**: `src/services/botService.ts`

```typescript
import { SolanaMonitor } from './solanaMonitor';
import { JupiterSwapService } from './jupiterSwap';

export class BotService {
  private monitors = new Map<string, SolanaMonitor>();
  private swapService: JupiterSwapService;

  async startBot(configId: string, config: any): Promise<void> {
    // 创建监控器
    const monitor = new SolanaMonitor({
      targetWallet: config.targetWallet,
      rpcUrl: config.rpcEndpoint,
      wssUrl: config.wssEndpoint,
    });

    // 监听交易事件
    monitor.on('trade', async (trade) => {
      // 执行跟单交易
      await this.executeCopyTrade(configId, config, trade);
    });

    // 启动监控
    await monitor.start();
    this.monitors.set(configId, monitor);
  }

  async stopBot(configId: string): Promise<void> {
    const monitor = this.monitors.get(configId);
    if (monitor) {
      await monitor.stop();
      this.monitors.delete(configId);
    }
  }

  private async executeCopyTrade(configId: string, config: any, targetTrade: any): Promise<void> {
    // 根据配置计算交易金额
    const copyAmount = targetTrade.inputAmount * config.copyRatio;

    // 检查金额限制
    if (copyAmount < config.minTradeAmount || copyAmount > config.maxTradeAmount) {
      return;
    }

    // 获取交换报价
    const quote = await this.swapService.getQuote({
      inputMint: targetTrade.inputToken,
      outputMint: targetTrade.outputToken,
      amount: copyAmount,
      userPublicKey: config.userWallet,
      slippageBps: config.slippageBps,
    });

    // 检查价格影响
    if (parseFloat(quote.priceImpactPct) > 5) {
      // 价格影响过大，跳过
      return;
    }

    // 获取交换交易
    const swapTx = await this.swapService.getSwapTransaction(quote, config.userWallet);

    // 执行交换（需要签名）
    // 这里应该通过 WebSocket 通知前端进行签名
  }

  getStatus(configId: string) {
    const monitor = this.monitors.get(configId);
    return {
      isRunning: !!monitor,
      status: monitor?.getStatus(),
    };
  }
}
```

---

## 第三阶段：实现 API 路由

### 1. 认证路由

**文件**: `src/routes/auth.ts`

```typescript
import express from 'express';
import { AuthService } from '@services/authService';

const router = express.Router();
const authService = new AuthService();

router.post('/register', async (req, res) => {
  const { email, password, walletAddress } = req.body;
  
  // 验证输入
  // 检查邮箱是否已存在
  // 哈希密码
  // 创建用户
  // 返回 token
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  // 查找用户
  // 验证密码
  // 生成 token
  // 返回 token
});

export default router;
```

### 2. 配置路由

**文件**: `src/routes/config.ts`

```typescript
import express from 'express';
import { requireAuth } from '@middleware/auth';
import { ConfigService } from '@services/configService';

const router = express.Router();
const configService = new ConfigService();

router.post('/', requireAuth, async (req, res) => {
  // 创建配置
});

router.get('/:configId', requireAuth, async (req, res) => {
  // 获取配置
});

router.put('/:configId', requireAuth, async (req, res) => {
  // 更新配置
});

router.get('/', requireAuth, async (req, res) => {
  // 列出配置
});

export default router;
```

### 3. 交易路由

**文件**: `src/routes/trade.ts`

```typescript
import express from 'express';
import { requireAuth } from '@middleware/auth';
import { TradeService } from '@services/tradeService';

const router = express.Router();
const tradeService = new TradeService();

router.get('/', requireAuth, async (req, res) => {
  // 获取交易历史
});

router.get('/stats/:configId', requireAuth, async (req, res) => {
  // 获取 PnL 统计
});

export default router;
```

### 4. 机器人路由

**文件**: `src/routes/bot.ts`

```typescript
import express from 'express';
import { requireAuth } from '@middleware/auth';
import { BotService } from '@services/botService';

const router = express.Router();
const botService = new BotService();

router.post('/:configId/start', requireAuth, async (req, res) => {
  // 启动机器人
});

router.post('/:configId/stop', requireAuth, async (req, res) => {
  // 停止机器人
});

router.get('/:configId/status', requireAuth, async (req, res) => {
  // 获取机器人状态
});

export default router;
```

---

## 第四阶段：前端集成

### 1. 安装依赖

```bash
cd ../solana-copy-trader
pnpm install axios socket.io-client
```

### 2. 创建 API 客户端

**文件**: `client/src/lib/api.ts`

```typescript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// 添加认证拦截器
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  auth: {
    login: (email: string, password: string) =>
      apiClient.post('/auth/login', { email, password }),
    register: (email: string, password: string, walletAddress: string) =>
      apiClient.post('/auth/register', { email, password, walletAddress }),
  },
  config: {
    create: (data: any) => apiClient.post('/config', data),
    get: (configId: string) => apiClient.get(`/config/${configId}`),
    update: (configId: string, data: any) => apiClient.put(`/config/${configId}`, data),
    list: () => apiClient.get('/config'),
  },
  trades: {
    list: (configId: string) => apiClient.get('/trades', { params: { configId } }),
    stats: (configId: string) => apiClient.get(`/trades/stats/${configId}`),
  },
  bot: {
    start: (configId: string) => apiClient.post(`/bot/${configId}/start`),
    stop: (configId: string) => apiClient.post(`/bot/${configId}/stop`),
    status: (configId: string) => apiClient.get(`/bot/${configId}/status`),
  },
};
```

### 3. 创建 WebSocket 客户端

**文件**: `client/src/lib/socket.ts`

```typescript
import io from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

let socket: any = null;

export function initSocket(token: string) {
  socket = io(SOCKET_URL, {
    auth: { token },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function subscribeToTrades(configId: string, callback: (trade: any) => void) {
  if (!socket) return;
  
  socket.emit('subscribe_trades', configId);
  socket.on('user_trade', callback);
}

export function unsubscribeFromTrades(configId: string) {
  if (!socket) return;
  
  socket.emit('unsubscribe_trades', configId);
  socket.off('user_trade');
}
```

### 4. 更新 Context 使用 API

```typescript
// 在 BotContext 中
const startBot = useCallback(async () => {
  try {
    await api.bot.start(configId);
    setIsRunning(true);
  } catch (error) {
    console.error('Failed to start bot:', error);
  }
}, [configId]);

const stopBot = useCallback(async () => {
  try {
    await api.bot.stop(configId);
    setIsRunning(false);
  } catch (error) {
    console.error('Failed to stop bot:', error);
  }
}, [configId]);
```

---

## 第五阶段：部署

### 1. Docker 部署

**Dockerfile**:

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

EXPOSE 3001

CMD ["pnpm", "start"]
```

**docker-compose.yml**:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: solana_copy_trader
      POSTGRES_USER: trader_user
      POSTGRES_PASSWORD: secure_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  backend:
    build: .
    environment:
      DATABASE_URL: postgresql://trader_user:secure_password@db:5432/solana_copy_trader
      NODE_ENV: production
      PORT: 3001
    ports:
      - "3001:3001"
    depends_on:
      - db

volumes:
  postgres_data:
```

### 2. 部署到云服务

#### Vercel (推荐用于前端)

```bash
# 部署前端
cd solana-copy-trader
vercel
```

#### Railway / Render (推荐用于后端)

```bash
# 连接 GitHub 仓库并自动部署
# 或使用 CLI
railway up
```

---

## 测试

### 1. 单元测试

```bash
pnpm run test
```

### 2. 集成测试

```typescript
// 示例测试
import { describe, it, expect } from 'vitest';
import { AuthService } from '@services/authService';

describe('AuthService', () => {
  it('should hash password correctly', async () => {
    const authService = new AuthService();
    const password = 'test_password';
    const hashed = await authService.hashPassword(password);
    
    expect(hashed).not.toBe(password);
    expect(await authService.verifyPassword(password, hashed)).toBe(true);
  });
});
```

---

## 监控和日志

### 1. 集成 Sentry (错误追踪)

```typescript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

### 2. 集成 DataDog (性能监控)

```typescript
// 配置 DataDog APM
```

---

## 常见问题

### Q: 如何处理私钥安全？
A: 推荐使用浏览器钱包代理模式，让用户在 Phantom 中签名，私钥永远不离开用户设备。

### Q: 如何提高交易延迟？
A: 使用付费 RPC 服务（Helius, QuickNode），部署在靠近 Solana 验证节点的数据中心。

### Q: 如何处理交易失败？
A: 实施重试机制，记录失败原因，通知用户。

### Q: 如何扩展到多个目标钱包？
A: 后端已支持多配置，每个配置可以监控不同的目标钱包。
