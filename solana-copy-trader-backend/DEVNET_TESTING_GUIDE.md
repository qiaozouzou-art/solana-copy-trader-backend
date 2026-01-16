# Solana Devnet 测试完整指南

## 📋 目录

1. [Devnet 概述](#devnet-概述)
2. [环境设置](#环境设置)
3. [获取测试 SOL](#获取测试-sol)
4. [API 测试流程](#api-测试流程)
5. [交易测试](#交易测试)
6. [监控和调试](#监控和调试)

---

## Devnet 概述

### 什么是 Devnet？

Devnet 是 Solana 的测试网络，用于：
- ✅ 测试应用功能
- ✅ 验证交易流程
- ✅ 调试智能合约
- ✅ 测试 RPC 连接

### Devnet vs Mainnet

| 特性 | Devnet | Mainnet |
|:---|:---|:---|
| **网络** | 测试网络 | 生产网络 |
| **真实价值** | 否（测试 SOL） | 是（真实 SOL） |
| **风险** | 无 | 高 |
| **速度** | 较快 | 较快 |
| **用途** | 开发测试 | 生产交易 |

---

## 环境设置

### 第一步：安装 Solana CLI

```bash
# macOS/Linux
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# 验证安装
solana --version

# 添加到 PATH
export PATH="/home/ubuntu/.local/share/solana/install/active_release/bin:$PATH"
```

### 第二步：配置 Solana CLI

```bash
# 设置 Devnet 为默认网络
solana config set --url devnet

# 验证配置
solana config get

# 输出应该显示：
# RPC URL: https://api.devnet.solana.com
# WebSocket URL: wss://api.devnet.solana.com/
# Keypair Path: /home/ubuntu/.config/solana/id.json
# Commitment: confirmed
```

### 第三步：创建测试钱包

```bash
# 生成新钱包
solana-keygen new --outfile ~/.config/solana/test-wallet.json

# 设置为默认钱包
solana config set --keypair ~/.config/solana/test-wallet.json

# 获取钱包地址
solana address

# 查看钱包信息
solana account
```

---

## 获取测试 SOL

### 方法 1：使用 Solana CLI（推荐）

```bash
# 获取 2 SOL
solana airdrop 2

# 获取 5 SOL
solana airdrop 5

# 查看余额
solana balance

# 输出示例：
# 2.5 SOL
```

### 方法 2：使用 Web 水龙头

1. 访问 https://faucet.solana.com
2. 输入你的钱包地址
3. 点击 "Devnet" 选项卡
4. 点击 "Request 1 SOL"
5. 等待 1-2 分钟

### 方法 3：使用 Helius 水龙头

1. 访问 https://www.helius.dev/faucet
2. 输入你的钱包地址
3. 点击 "Request SOL"
4. 立即获得 SOL

### 查看交易

```bash
# 查看最近的交易
solana transaction-history

# 查看特定交易
solana confirm <TRANSACTION_SIGNATURE>
```

---

## API 测试流程

### 1. 启动后端服务

```bash
# 本地运行
npm run dev

# 或使用 Docker
docker run -e SOLANA_NETWORK=devnet -p 3001:3001 solana-api
```

### 2. 测试基础端点

#### 测试 RPC 连接

```bash
# 检查 RPC 健康状态
curl http://localhost:3001/api/rpc/health

# 预期响应
# {
#   "status": "ok",
#   "timestamp": "2024-01-16T10:00:00.000Z"
# }
```

#### 获取账户余额

```bash
# 首先获取 JWT token
TOKEN=$(curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }' | jq -r '.token')

# 获取余额
curl http://localhost:3001/api/rpc/balance/YOUR_WALLET_ADDRESS \
  -H "Authorization: Bearer $TOKEN"

# 预期响应
# {
#   "address": "YOUR_WALLET_ADDRESS",
#   "balance": 2.5,
#   "unit": "SOL"
# }
```

### 3. 用户认证测试

```bash
# 注册新用户
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'

# 登录
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'

# 预期响应
# {
#   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": {
#     "id": "uuid",
#     "username": "testuser",
#     "email": "test@example.com"
#   }
# }
```

### 4. 配置管理测试

```bash
# 创建交易配置
curl -X POST http://localhost:3001/api/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Config",
    "targetWallets": ["WALLET_ADDRESS_1", "WALLET_ADDRESS_2"],
    "maxTradeAmount": 1.0,
    "minTradeAmount": 0.01,
    "stopLossPercent": 10,
    "takeProfitPercent": 50,
    "maxDailyTrades": 100,
    "maxDailyLoss": 5
  }'

# 列出所有配置
curl http://localhost:3001/api/config \
  -H "Authorization: Bearer $TOKEN"

# 获取特定配置
curl http://localhost:3001/api/config/CONFIG_ID \
  -H "Authorization: Bearer $TOKEN"

# 更新配置
curl -X PUT http://localhost:3001/api/config/CONFIG_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Updated Config",
    "maxTradeAmount": 2.0
  }'

# 删除配置
curl -X DELETE http://localhost:3001/api/config/CONFIG_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## 交易测试

### 1. 启动机器人

```bash
# 启动机器人
curl -X POST http://localhost:3001/api/bot/CONFIG_ID/start \
  -H "Authorization: Bearer $TOKEN"

# 预期响应
# {
#   "status": "started",
#   "configId": "CONFIG_ID",
#   "startedAt": "2024-01-16T10:00:00.000Z"
# }
```

### 2. 监控机器人状态

```bash
# 获取机器人状态
curl http://localhost:3001/api/bot/CONFIG_ID/status \
  -H "Authorization: Bearer $TOKEN"

# 预期响应
# {
#   "configId": "CONFIG_ID",
#   "isRunning": true,
#   "uptime": 3600,
#   "tradesExecuted": 5,
#   "totalPnL": 0.25,
#   "lastTradeTime": "2024-01-16T10:30:00.000Z"
# }
```

### 3. 查看交易历史

```bash
# 获取交易列表
curl http://localhost:3001/api/trades \
  -H "Authorization: Bearer $TOKEN"

# 获取特定配置的 PnL 统计
curl http://localhost:3001/api/trades/stats/CONFIG_ID \
  -H "Authorization: Bearer $TOKEN"

# 预期响应
# {
#   "configId": "CONFIG_ID",
#   "totalTrades": 5,
#   "winningTrades": 3,
#   "winRate": 60,
#   "totalPnL": 0.25,
#   "avgPnL": 0.05,
#   "maxProfit": 0.15,
#   "maxLoss": -0.05
# }
```

### 4. 停止机器人

```bash
# 停止机器人
curl -X POST http://localhost:3001/api/bot/CONFIG_ID/stop \
  -H "Authorization: Bearer $TOKEN"

# 预期响应
# {
#   "status": "stopped",
#   "configId": "CONFIG_ID",
#   "stoppedAt": "2024-01-16T11:00:00.000Z",
#   "totalUptime": 3600
# }
```

---

## 监控和调试

### 1. 查看日志

```bash
# 查看后端日志
docker logs solana-api

# 或本地运行时查看控制台输出
npm run dev

# 设置日志级别
LOG_LEVEL=debug npm run dev
```

### 2. 数据库查询

```bash
# 连接到数据库
psql $DATABASE_URL

# 查看用户
SELECT * FROM users;

# 查看配置
SELECT * FROM trading_configs;

# 查看交易
SELECT * FROM trades ORDER BY created_at DESC LIMIT 10;

# 查看审计日志
SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10;
```

### 3. 监控 RPC 性能

```bash
# 检查 RPC 响应时间
time curl -X POST $SOLANA_RPC_URL \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# 监控 WebSocket 连接
wscat -c wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
```

### 4. 测试 WebSocket 监控

```typescript
// 测试脚本：test-websocket.ts

import { Connection, PublicKey } from '@solana/web3.js';

const connection = new Connection(
  'https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY',
  {
    wsEndpoint: 'wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY'
  }
);

const walletAddress = new PublicKey('YOUR_WALLET_ADDRESS');

// 监听账户变化
connection.onAccountChange(walletAddress, (accountInfo) => {
  console.log('Account changed:', {
    lamports: accountInfo.lamports,
    owner: accountInfo.owner.toString()
  });
});

// 监听交易
connection.onLogs(walletAddress, (logs) => {
  console.log('Transaction:', {
    signature: logs.signature,
    err: logs.err
  });
});

console.log('Listening for changes...');
```

运行测试：
```bash
npx ts-node test-websocket.ts
```

---

## 完整测试场景

### 场景 1：基础交易流程

```bash
#!/bin/bash

# 1. 启动后端
npm run dev &
sleep 5

# 2. 注册用户
REGISTER=$(curl -s -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123!"
  }')

# 3. 登录
LOGIN=$(curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }')

TOKEN=$(echo $LOGIN | jq -r '.token')
echo "Token: $TOKEN"

# 4. 创建配置
CONFIG=$(curl -s -X POST http://localhost:3001/api/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Config",
    "targetWallets": ["YOUR_WALLET_ADDRESS"],
    "maxTradeAmount": 1.0
  }')

CONFIG_ID=$(echo $CONFIG | jq -r '.id')
echo "Config ID: $CONFIG_ID"

# 5. 启动机器人
curl -s -X POST http://localhost:3001/api/bot/$CONFIG_ID/start \
  -H "Authorization: Bearer $TOKEN"

# 6. 等待交易
sleep 30

# 7. 查看统计
curl -s http://localhost:3001/api/trades/stats/$CONFIG_ID \
  -H "Authorization: Bearer $TOKEN" | jq .

# 8. 停止机器人
curl -s -X POST http://localhost:3001/api/bot/$CONFIG_ID/stop \
  -H "Authorization: Bearer $TOKEN"
```

---

## 常见问题

### Q1：如何获得更多测试 SOL？

A：可以多次请求空投，每次间隔 24 小时。或者使用多个钱包地址。

### Q2：交易为什么失败？

A：检查：
- 钱包余额是否充足
- 目标代币是否存在
- 滑点设置是否合理
- RPC 连接是否正常

### Q3：如何监控实时交易？

A：使用 WebSocket 连接或查看交易历史 API。

### Q4：如何从 Devnet 切换到 Mainnet？

A：更改环境变量：
```bash
SOLANA_NETWORK=mainnet-beta
SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
```

---

**最后更新**: 2024-01-16
**版本**: 1.0.0
