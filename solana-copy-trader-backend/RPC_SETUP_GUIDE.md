# Solana RPC 配置和集成指南

## 📋 目录

1. [RPC 提供商对比](#rpc-提供商对比)
2. [Helius 配置（推荐）](#helius-配置推荐)
3. [RPC 集成代码](#rpc-集成代码)
4. [性能优化](#性能优化)
5. [故障排除](#故障排除)

---

## RPC 提供商对比

| 提供商 | Devnet | Mainnet | 速度 | 价格 | 推荐指数 |
|:---|:---|:---|:---|:---|:---|
| **Helius** | ✅ | ✅ | ⭐⭐⭐⭐⭐ | 免费 + 付费 | ⭐⭐⭐⭐⭐ |
| **Quicknode** | ✅ | ✅ | ⭐⭐⭐⭐ | 免费 + 付费 | ⭐⭐⭐⭐ |
| **Alchemy** | ✅ | ✅ | ⭐⭐⭐⭐ | 免费 + 付费 | ⭐⭐⭐⭐ |
| **Triton** | ⚠️ | ✅ | ⭐⭐⭐⭐⭐ | 付费 | ⭐⭐⭐ |
| **公共 RPC** | ✅ | ✅ | ⭐⭐ | 免费 | ⭐ |

### 推荐理由

**Helius 最佳选择**：
- ✅ 最快的 Devnet 速度
- ✅ 最好的 WebSocket 支持
- ✅ 免费额度充足（10M 请求/月）
- ✅ 完整的 Solana 生态工具
- ✅ 优秀的客户支持

---

## Helius 配置（推荐）

### 第一步：创建账户

1. 访问 https://www.helius.dev
2. 点击 "Get Started"
3. 使用 GitHub 或 Google 账户登录
4. 验证邮箱

### 第二步：创建 API Key

1. 登录后进入 Dashboard
2. 点击 "Create API Key"
3. 选择网络：
   - **Devnet** - 用于测试
   - **Mainnet** - 用于生产
4. 获取 API Key

### 第三步：获取 RPC 端点

#### Devnet 端点

```
HTTP RPC:
https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY

WebSocket:
wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
```

#### Mainnet 端点

```
HTTP RPC:
https://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY

WebSocket:
wss://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
```

### 第四步：配置环境变量

```bash
# .env.production

# Devnet 配置（测试）
SOLANA_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_WS_URL=wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_NETWORK=devnet

# Mainnet 配置（生产）
# SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
# SOLANA_WS_URL=wss://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
# SOLANA_NETWORK=mainnet-beta
```

### 第五步：测试连接

```bash
# 测试 HTTP RPC
curl -X POST https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getHealth"
  }'

# 预期响应
# {"jsonrpc":"2.0","result":"ok","id":1}
```

---

## RPC 集成代码

### 1. 基础 RPC 连接

```typescript
// src/services/solanaRpc.ts

import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';

export class SolanaRpcService {
  private connection: Connection;
  private network: 'devnet' | 'mainnet-beta';

  constructor() {
    this.network = (process.env.SOLANA_NETWORK as any) || 'devnet';
    
    const rpcUrl = process.env.SOLANA_RPC_URL || clusterApiUrl(this.network);
    
    this.connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
      wsEndpoint: process.env.SOLANA_WS_URL
    });
  }

  /**
   * 获取账户信息
   */
  async getAccountInfo(publicKey: string) {
    try {
      const pubkey = new PublicKey(publicKey);
      const accountInfo = await this.connection.getAccountInfo(pubkey);
      
      if (!accountInfo) {
        return null;
      }
      
      return {
        address: publicKey,
        lamports: accountInfo.lamports,
        owner: accountInfo.owner.toString(),
        executable: accountInfo.executable,
        rentEpoch: accountInfo.rentEpoch
      };
    } catch (error) {
      console.error('Error getting account info:', error);
      throw error;
    }
  }

  /**
   * 获取账户余额（SOL）
   */
  async getBalance(publicKey: string): Promise<number> {
    try {
      const pubkey = new PublicKey(publicKey);
      const lamports = await this.connection.getBalance(pubkey);
      return lamports / 1e9; // 转换为 SOL
    } catch (error) {
      console.error('Error getting balance:', error);
      throw error;
    }
  }

  /**
   * 获取代币余额
   */
  async getTokenBalance(walletAddress: string, tokenMint: string) {
    try {
      const wallet = new PublicKey(walletAddress);
      const mint = new PublicKey(tokenMint);
      
      const tokenAccounts = await this.connection.getParsedTokenAccountsByOwner(wallet, {
        mint
      });
      
      if (tokenAccounts.value.length === 0) {
        return {
          amount: '0',
          decimals: 0,
          uiAmount: 0
        };
      }
      
      const tokenAccount = tokenAccounts.value[0];
      const parsedInfo = tokenAccount.account.data.parsed.info;
      
      return {
        amount: parsedInfo.tokenAmount.amount,
        decimals: parsedInfo.tokenAmount.decimals,
        uiAmount: parsedInfo.tokenAmount.uiAmount
      };
    } catch (error) {
      console.error('Error getting token balance:', error);
      throw error;
    }
  }

  /**
   * 获取交易历史
   */
  async getTransactionHistory(publicKey: string, limit: number = 10) {
    try {
      const pubkey = new PublicKey(publicKey);
      const signatures = await this.connection.getSignaturesForAddress(pubkey, {
        limit
      });
      
      const transactions = [];
      
      for (const sig of signatures) {
        const tx = await this.connection.getTransaction(sig.signature, {
          maxSupportedTransactionVersion: 0
        });
        
        if (tx) {
          transactions.push({
            signature: sig.signature,
            blockTime: tx.blockTime,
            slot: tx.slot,
            err: tx.meta?.err,
            fee: tx.meta?.fee,
            status: sig.confirmationStatus
          });
        }
      }
      
      return transactions;
    } catch (error) {
      console.error('Error getting transaction history:', error);
      throw error;
    }
  }

  /**
   * 获取区块信息
   */
  async getBlockInfo(slot?: number) {
    try {
      if (!slot) {
        slot = await this.connection.getSlot();
      }
      
      const block = await this.connection.getBlock(slot, {
        maxSupportedTransactionVersion: 0
      });
      
      return {
        slot,
        blockTime: block?.blockTime,
        transactionCount: block?.transactions.length || 0,
        parentSlot: block?.parentSlot
      };
    } catch (error) {
      console.error('Error getting block info:', error);
      throw error;
    }
  }

  /**
   * 获取 RPC 健康状态
   */
  async getHealth(): Promise<string> {
    try {
      const health = await this.connection.getHealth();
      return health;
    } catch (error) {
      console.error('Error getting health:', error);
      throw error;
    }
  }

  /**
   * 获取 RPC 连接信息
   */
  async getConnectionInfo() {
    return {
      network: this.network,
      rpcUrl: this.connection.rpcEndpoint,
      commitment: this.connection.commitment
    };
  }
}

// 导出单例
export const solanaRpc = new SolanaRpcService();
```

### 2. WebSocket 监听

```typescript
// src/services/solanaWebSocket.ts

import { Connection, PublicKey, AccountChangeCallback } from '@solana/web3.js';
import { solanaRpc } from './solanaRpc';

export class SolanaWebSocketService {
  private connection: Connection;
  private subscriptions: Map<string, number> = new Map();

  constructor() {
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      {
        wsEndpoint: process.env.SOLANA_WS_URL,
        commitment: 'confirmed'
      }
    );
  }

  /**
   * 监听账户变化
   */
  subscribeToAccount(
    publicKey: string,
    callback: AccountChangeCallback
  ): string {
    try {
      const pubkey = new PublicKey(publicKey);
      
      const subscriptionId = this.connection.onAccountChange(pubkey, callback, 'confirmed');
      
      this.subscriptions.set(publicKey, subscriptionId);
      
      console.log(`Subscribed to account ${publicKey}`);
      
      return `${publicKey}:${subscriptionId}`;
    } catch (error) {
      console.error('Error subscribing to account:', error);
      throw error;
    }
  }

  /**
   * 监听交易
   */
  subscribeToTransaction(
    publicKey: string,
    callback: (txSignature: string) => void
  ): string {
    try {
      const pubkey = new PublicKey(publicKey);
      
      const subscriptionId = this.connection.onLogs(
        pubkey,
        (logs) => {
          if (logs.err === null) {
            callback(logs.signature);
          }
        },
        'confirmed'
      );
      
      console.log(`Subscribed to transactions for ${publicKey}`);
      
      return `${publicKey}:${subscriptionId}`;
    } catch (error) {
      console.error('Error subscribing to transactions:', error);
      throw error;
    }
  }

  /**
   * 取消订阅
   */
  async unsubscribe(publicKey: string): Promise<void> {
    try {
      const subscriptionId = this.subscriptions.get(publicKey);
      
      if (subscriptionId) {
        await this.connection.removeAccountChangeListener(subscriptionId);
        this.subscriptions.delete(publicKey);
        console.log(`Unsubscribed from account ${publicKey}`);
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
      throw error;
    }
  }

  /**
   * 取消所有订阅
   */
  async unsubscribeAll(): Promise<void> {
    try {
      for (const [publicKey, subscriptionId] of this.subscriptions.entries()) {
        await this.connection.removeAccountChangeListener(subscriptionId);
      }
      this.subscriptions.clear();
      console.log('Unsubscribed from all accounts');
    } catch (error) {
      console.error('Error unsubscribing from all:', error);
      throw error;
    }
  }
}

export const solanaWebSocket = new SolanaWebSocketService();
```

### 3. API 路由集成

```typescript
// src/routes/rpc.ts

import { Router } from 'express';
import { verifyJWT } from '@/middleware/auth';
import { solanaRpc } from '@/services/solanaRpc';

const router = Router();

/**
 * 获取账户余额
 * GET /api/rpc/balance/:address
 */
router.get('/balance/:address', verifyJWT, async (req, res) => {
  try {
    const { address } = req.params;
    
    // 验证地址格式
    if (!/^[1-9A-HJ-NP-Z]{32,34}$/.test(address)) {
      return res.status(400).json({ error: 'Invalid Solana address' });
    }
    
    const balance = await solanaRpc.getBalance(address);
    
    res.json({
      address,
      balance,
      unit: 'SOL'
    });
  } catch (error) {
    console.error('Error getting balance:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
});

/**
 * 获取代币余额
 * GET /api/rpc/token-balance/:wallet/:mint
 */
router.get('/token-balance/:wallet/:mint', verifyJWT, async (req, res) => {
  try {
    const { wallet, mint } = req.params;
    
    const tokenBalance = await solanaRpc.getTokenBalance(wallet, mint);
    
    res.json({
      wallet,
      mint,
      ...tokenBalance
    });
  } catch (error) {
    console.error('Error getting token balance:', error);
    res.status(500).json({ error: 'Failed to get token balance' });
  }
});

/**
 * 获取交易历史
 * GET /api/rpc/transactions/:address?limit=10
 */
router.get('/transactions/:address', verifyJWT, async (req, res) => {
  try {
    const { address } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
    
    const transactions = await solanaRpc.getTransactionHistory(address, limit);
    
    res.json({
      address,
      count: transactions.length,
      transactions
    });
  } catch (error) {
    console.error('Error getting transactions:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

/**
 * 获取 RPC 健康状态
 * GET /api/rpc/health
 */
router.get('/health', async (req, res) => {
  try {
    const health = await solanaRpc.getHealth();
    
    res.json({
      status: health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting health:', error);
    res.status(500).json({ error: 'RPC connection failed' });
  }
});

/**
 * 获取连接信息
 * GET /api/rpc/info
 */
router.get('/info', (req, res) => {
  try {
    const info = solanaRpc.getConnectionInfo();
    
    res.json(info);
  } catch (error) {
    console.error('Error getting connection info:', error);
    res.status(500).json({ error: 'Failed to get connection info' });
  }
});

export default router;
```

---

## 性能优化

### 1. 连接池

```typescript
// 使用连接池减少开销
const connections = new Map<string, Connection>();

function getConnection(network: string): Connection {
  if (!connections.has(network)) {
    const rpcUrl = process.env[`SOLANA_RPC_URL_${network.toUpperCase()}`];
    connections.set(network, new Connection(rpcUrl, 'confirmed'));
  }
  return connections.get(network)!;
}
```

### 2. 缓存

```typescript
// 缓存账户信息
import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 60 }); // 60 秒过期

async function getBalanceWithCache(address: string): Promise<number> {
  const cached = cache.get(`balance:${address}`);
  if (cached) return cached as number;
  
  const balance = await solanaRpc.getBalance(address);
  cache.set(`balance:${address}`, balance);
  
  return balance;
}
```

### 3. 批量请求

```typescript
// 批量获取多个账户的余额
async function getMultipleBalances(addresses: string[]): Promise<Record<string, number>> {
  const balances: Record<string, number> = {};
  
  // 使用 Promise.all 并行请求
  const results = await Promise.all(
    addresses.map(addr => solanaRpc.getBalance(addr))
  );
  
  addresses.forEach((addr, index) => {
    balances[addr] = results[index];
  });
  
  return balances;
}
```

---

## 故障排除

### 问题 1：RPC 连接超时

```bash
# 解决方案
# 1. 检查 RPC URL
echo $SOLANA_RPC_URL

# 2. 测试连接
curl -X POST $SOLANA_RPC_URL \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# 3. 增加超时时间
REQUEST_TIMEOUT=60000
```

### 问题 2：WebSocket 连接断开

```typescript
// 实现自动重连
class ResilientWebSocket {
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  
  async connect() {
    try {
      // 连接逻辑
    } catch (error) {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const delay = Math.pow(2, this.reconnectAttempts) * 1000;
        setTimeout(() => this.connect(), delay);
      }
    }
  }
}
```

### 问题 3：速率限制

```typescript
// 实现速率限制器
import PQueue from 'p-queue';

const queue = new PQueue({ concurrency: 10, interval: 1000 });

async function rateLimitedRpcCall<T>(
  fn: () => Promise<T>
): Promise<T> {
  return queue.add(() => fn());
}
```

---

**最后更新**: 2024-01-16
**版本**: 1.0.0
