# Solana Copy Trader - 完整部署指南

## 📋 目录

1. [前置要求](#前置要求)
2. [第一步：部署后端服务](#第一步部署后端服务)
3. [第二步：配置 Solana RPC](#第二步配置-solana-rpc)
4. [第三步：Devnet 测试](#第三步devnet-测试)
5. [第四步：安全审计](#第四步安全审计)
6. [故障排除](#故障排除)

---

## 前置要求

### 必需的账户和工具

- **GitHub 账户** - 用于代码管理
- **Railway 或 Render 账户** - 用于部署后端
- **PostgreSQL 数据库** - 用于存储数据
- **Solana RPC 提供商账户** - 用于连接区块链
- **Git** - 版本控制工具

### 推荐的 RPC 提供商

| 提供商 | 优点 | 价格 | 链接 |
|:---|:---|:---|:---|
| **Helius** | 最快速度，最好的 Devnet 支持 | 免费 + 付费 | https://www.helius.dev |
| **Quicknode** | 稳定可靠，良好的 API | 免费 + 付费 | https://www.quicknode.com |
| **Alchemy** | 企业级支持，完整工具 | 免费 + 付费 | https://www.alchemy.com |
| **Triton** | 低延迟，高可用 | 付费 | https://www.triton.one |

---

## 第一步：部署后端服务

### 方案 A：使用 Railway（推荐）

Railway 是最简单的部署方案，支持一键部署。

#### 1. 创建 Railway 账户

访问 https://railway.app，使用 GitHub 账户登录。

#### 2. 连接 GitHub 仓库

1. 在 Railway Dashboard 点击 "New Project"
2. 选择 "Deploy from GitHub"
3. 授权 Railway 访问你的 GitHub 仓库
4. 选择 `solana-copy-trader-backend` 仓库

#### 3. 配置环境变量

在 Railway Dashboard 中，进入项目设置，添加以下环境变量：

```bash
NODE_ENV=production
PORT=3001
LOG_LEVEL=info

# Solana Configuration
SOLANA_RPC_URL=https://api.devnet.solana.com
SOLANA_NETWORK=devnet
SOLANA_WS_URL=wss://api.devnet.solana.com

# Database (Railway 会自动提供)
DATABASE_URL=postgresql://...

# JWT Secret (生成强随机字符串)
JWT_SECRET=your-super-secret-key-here

# CORS
CORS_ORIGIN=https://your-frontend-domain.com,http://localhost:3000
```

#### 4. 添加 PostgreSQL 数据库

1. 在 Railway Dashboard 点击 "Add Service"
2. 选择 "PostgreSQL"
3. Railway 会自动设置 `DATABASE_URL` 环境变量

#### 5. 初始化数据库

```bash
# 连接到 Railway PostgreSQL
psql $DATABASE_URL < scripts/init-db.sql
```

#### 6. 部署

Railway 会自动检测到 Dockerfile 并部署。部署完成后，你会获得一个公开 URL。

### 方案 B：使用 Render

#### 1. 创建 Render 账户

访问 https://render.com，使用 GitHub 账户登录。

#### 2. 创建 Web Service

1. 点击 "New +"，选择 "Web Service"
2. 连接 GitHub 仓库
3. 选择 `solana-copy-trader-backend`
4. 配置如下：
   - **Name**: solana-copy-trader-api
   - **Environment**: Docker
   - **Region**: Singapore
   - **Plan**: Standard

#### 3. 添加环境变量

在 Render Dashboard 中添加所有必需的环境变量（见上方 Railway 配置）。

#### 4. 添加 PostgreSQL 数据库

1. 点击 "New +"，选择 "PostgreSQL"
2. 配置数据库名称和地区
3. Render 会自动提供 `DATABASE_URL`

#### 5. 初始化数据库

```bash
# 使用 Render 提供的数据库连接字符串
psql $DATABASE_URL < scripts/init-db.sql
```

### 方案 C：本地 Docker 部署

如果你想在本地测试或自托管：

```bash
# 1. 构建 Docker 镜像
docker build -t solana-copy-trader-api .

# 2. 启动 PostgreSQL 容器
docker run -d \
  --name postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=solana_trader \
  -p 5432:5432 \
  postgres:15-alpine

# 3. 初始化数据库
docker exec postgres psql -U postgres -d solana_trader < scripts/init-db.sql

# 4. 启动应用容器
docker run -d \
  --name solana-api \
  -e NODE_ENV=production \
  -e DATABASE_URL=postgresql://postgres:password@postgres:5432/solana_trader \
  -e SOLANA_RPC_URL=https://api.devnet.solana.com \
  -e JWT_SECRET=your-secret-key \
  -p 3001:3001 \
  --link postgres \
  solana-copy-trader-api

# 5. 验证
curl http://localhost:3001/health
```

---

## 第二步：配置 Solana RPC

### 获取 RPC 端点

#### 使用 Helius（推荐）

1. 访问 https://www.helius.dev
2. 注册账户
3. 创建新的 API Key
4. 获取 Devnet RPC URL：
   ```
   https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
   ```

#### 使用 Quicknode

1. 访问 https://www.quicknode.com
2. 注册账户
3. 创建新的 Endpoint
4. 选择 Solana 网络和 Devnet
5. 获取 RPC URL

### 配置环境变量

更新后端的环境变量：

```bash
# Devnet 配置（用于测试）
SOLANA_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_WS_URL=wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_NETWORK=devnet

# Mainnet 配置（生产环境）
# SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
# SOLANA_WS_URL=wss://mainnet.helius-rpc.com/?api-key=YOUR_API_KEY
# SOLANA_NETWORK=mainnet-beta
```

### 测试 RPC 连接

```bash
# 测试 HTTP RPC
curl -X POST https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# 预期响应
# {"jsonrpc":"2.0","result":"ok","id":1}
```

---

## 第三步：Devnet 测试

### 获取测试 SOL

Devnet 上的 SOL 是免费的，可以从水龙头获取：

```bash
# 使用 Solana CLI
solana airdrop 2 YOUR_WALLET_ADDRESS --url devnet

# 或访问 https://faucet.solana.com
```

### 测试交易流程

#### 1. 创建测试账户

```bash
# 生成新的钱包
solana-keygen new --outfile ~/.config/solana/test-wallet.json

# 获取公钥
solana address -k ~/.config/solana/test-wallet.json
```

#### 2. 请求测试 SOL

```bash
# 获取 2 SOL 用于测试
solana airdrop 2 YOUR_WALLET_ADDRESS --url devnet
```

#### 3. 测试 API 端点

```bash
# 1. 注册用户
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'

# 2. 登录
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'

# 3. 创建交易配置
curl -X POST http://localhost:3001/api/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Test Config",
    "targetWallets": ["WALLET_ADDRESS_1", "WALLET_ADDRESS_2"],
    "maxTradeAmount": 1.0,
    "stopLossPercent": 10,
    "takeProfitPercent": 50
  }'

# 4. 启动机器人
curl -X POST http://localhost:3001/api/bot/CONFIG_ID/start \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 5. 查看机器人状态
curl -X GET http://localhost:3001/api/bot/CONFIG_ID/status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 监控交易

```bash
# 查看交易历史
curl -X GET http://localhost:3001/api/trades \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 查看 PnL 统计
curl -X GET http://localhost:3001/api/trades/stats/CONFIG_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 第四步：安全审计

### 1. 私钥管理

#### ✅ 安全做法

```typescript
// 使用环境变量存储敏感信息
const privateKey = process.env.PRIVATE_KEY;

// 使用加密存储
const encryptedKey = encrypt(privateKey, masterKey);
await db.saveEncryptedKey(userId, encryptedKey);

// 使用 Phantom 钱包代理签名（推荐）
const signature = await window.solana.signTransaction(transaction);
```

#### ❌ 不安全做法

```typescript
// 不要在代码中硬编码私钥
const privateKey = "5Ks3V..."; // ❌ 危险！

// 不要在日志中打印私钥
console.log("Private Key:", privateKey); // ❌ 危险！

// 不要在客户端存储私钥
localStorage.setItem('privateKey', privateKey); // ❌ 危险！
```

### 2. API 安全

#### 启用 HTTPS

```bash
# 在 Railway/Render 中自动启用
# 确保所有请求都使用 HTTPS
```

#### 启用 CORS

```typescript
// 只允许特定的来源
const corsOptions = {
  origin: ['https://yourdomain.com', 'https://app.yourdomain.com'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
```

#### 速率限制

```typescript
// 防止 DDoS 攻击
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100 // 限制 100 个请求
});

app.use('/api/', limiter);
```

### 3. 数据库安全

#### 启用 SSL

```bash
# PostgreSQL SSL 连接
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require
```

#### 备份策略

```bash
# 定期备份数据库
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# 加密备份
gpg --symmetric backup_20240116.sql
```

### 4. 监控和日志

#### 启用审计日志

```typescript
// 记录所有敏感操作
await auditLog.create({
  userId,
  action: 'trade_executed',
  details: { configId, amount, dex },
  timestamp: new Date()
});
```

#### 设置告警

```typescript
// 监控异常活动
if (dailyLoss > maxDailyLoss) {
  await sendAlert('Daily loss limit exceeded', userId);
}
```

### 5. 安全检查清单

- [ ] 所有环境变量都已设置（不使用默认值）
- [ ] JWT_SECRET 是强随机字符串（至少 32 字符）
- [ ] 数据库连接使用 SSL
- [ ] CORS 只允许受信任的来源
- [ ] 启用速率限制
- [ ] 所有 API 端点都需要认证
- [ ] 私钥不存储在代码或日志中
- [ ] 定期备份数据库
- [ ] 启用审计日志
- [ ] 设置监控和告警

---

## 故障排除

### 问题 1：无法连接到数据库

```bash
# 检查数据库连接字符串
echo $DATABASE_URL

# 测试连接
psql $DATABASE_URL -c "SELECT 1"

# 检查防火墙规则
# 确保 Railway/Render 的 IP 被允许
```

### 问题 2：RPC 连接超时

```bash
# 检查 RPC URL
curl -X POST $SOLANA_RPC_URL \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# 尝试不同的 RPC 提供商
# 增加超时时间
REQUEST_TIMEOUT=60000
```

### 问题 3：交易失败

```bash
# 检查钱包余额
solana balance YOUR_WALLET_ADDRESS --url devnet

# 检查交易日志
curl -X GET http://localhost:3001/api/trades \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 查看详细错误信息
LOG_LEVEL=debug
```

### 问题 4：WebSocket 连接断开

```bash
# 检查 WebSocket URL
wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY

# 增加重连次数
WEBSOCKET_RECONNECT_ATTEMPTS=10
WEBSOCKET_RECONNECT_DELAY=5000
```

---

## 下一步

1. ✅ 部署后端服务
2. ✅ 配置 Solana RPC
3. ✅ 在 Devnet 测试
4. ✅ 完成安全审计
5. 🔄 **连接前端应用**
6. 🔄 **在 Mainnet 上线**（生产环境）

---

## 支持和资源

- **Solana 文档**: https://docs.solana.com
- **Jupiter 文档**: https://station.jup.ag
- **Railway 文档**: https://docs.railway.app
- **Render 文档**: https://render.com/docs

---

**最后更新**: 2024-01-16
**版本**: 1.0.0
