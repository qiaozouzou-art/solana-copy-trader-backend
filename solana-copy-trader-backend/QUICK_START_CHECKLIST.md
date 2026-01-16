# Solana Copy Trader - 快速开始检查清单

## 📋 部署前准备

### 账户和工具
- [ ] GitHub 账户已创建
- [ ] Railway 账户已创建（https://railway.app）
- [ ] Helius 账户已创建（https://www.helius.dev）
- [ ] Git 已安装
- [ ] Node.js 已安装（v18+）
- [ ] pnpm 已安装

### 获取必需的信息

#### 1. GitHub 仓库信息
- [ ] 后端代码已推送到 GitHub
- [ ] 仓库 URL: `https://github.com/YOUR_USERNAME/solana-copy-trader-backend`

#### 2. Helius API Key
- [ ] 访问 https://www.helius.dev
- [ ] 创建 API Key
- [ ] 获取 Devnet RPC URL:
  ```
  https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
  ```
- [ ] 获取 WebSocket URL:
  ```
  wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
  ```

#### 3. Solana 钱包地址
- [ ] 创建测试钱包地址（或使用现有地址）
- [ ] 钱包地址: `YOUR_WALLET_ADDRESS`

---

## 🚀 第一步：部署到 Railway（5-10 分钟）

### 1.1 连接 GitHub 仓库

- [ ] 访问 https://railway.app
- [ ] 点击 "New Project"
- [ ] 选择 "Deploy from GitHub"
- [ ] 授权 Railway 访问 GitHub
- [ ] 选择 `solana-copy-trader-backend` 仓库
- [ ] 点击 "Deploy"

### 1.2 等待初始部署

- [ ] 等待 Docker 镜像构建（约 3-5 分钟）
- [ ] 等待应用启动
- [ ] 检查部署日志是否有错误

### 1.3 获取部署 URL

- [ ] 在 Railway Dashboard 中找到应用
- [ ] 复制公开 URL: `https://YOUR_RAILWAY_URL.railway.app`
- [ ] 保存此 URL 用于后续步骤

---

## 🔧 第二步：配置环境变量（5 分钟）

### 2.1 在 Railway 中添加环境变量

在 Railway Dashboard 中，进入项目设置，添加以下环境变量：

```bash
# 基础配置
NODE_ENV=production
PORT=3001
LOG_LEVEL=info

# Solana 配置
SOLANA_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_WS_URL=wss://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
SOLANA_NETWORK=devnet

# JWT 配置（生成强随机字符串）
JWT_SECRET=your-super-secret-key-here-at-least-32-characters

# CORS 配置
CORS_ORIGIN=http://localhost:3000,https://YOUR_FRONTEND_DOMAIN.com

# 数据库（Railway 自动提供）
DATABASE_URL=postgresql://...
```

### 2.2 添加 PostgreSQL 数据库

- [ ] 在 Railway Dashboard 点击 "Add Service"
- [ ] 选择 "PostgreSQL"
- [ ] 等待数据库创建
- [ ] Railway 自动设置 `DATABASE_URL` 环境变量

### 2.3 初始化数据库

```bash
# 连接到 Railway PostgreSQL
psql $DATABASE_URL < scripts/init-db.sql
```

- [ ] 数据库初始化成功
- [ ] 所有表已创建

---

## 🌐 第三步：配置 Solana RPC（5 分钟）

### 3.1 获取 Helius API Key

- [ ] 访问 https://www.helius.dev
- [ ] 登录账户
- [ ] 创建新的 API Key
- [ ] 复制 Devnet RPC URL
- [ ] 复制 WebSocket URL

### 3.2 更新环境变量

- [ ] 在 Railway 中更新 `SOLANA_RPC_URL`
- [ ] 在 Railway 中更新 `SOLANA_WS_URL`
- [ ] 保存变更
- [ ] 等待应用重新部署

### 3.3 测试 RPC 连接

```bash
# 测试 HTTP RPC
curl -X POST https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}'

# 预期响应：{"jsonrpc":"2.0","result":"ok","id":1}
```

- [ ] RPC 连接成功

---

## 🧪 第四步：Devnet 测试（15-20 分钟）

### 4.1 创建测试钱包

```bash
# 安装 Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"

# 创建测试钱包
solana-keygen new --outfile ~/.config/solana/test-wallet.json

# 获取钱包地址
solana address
```

- [ ] 测试钱包已创建
- [ ] 钱包地址: `YOUR_WALLET_ADDRESS`

### 4.2 获取测试 SOL

```bash
# 配置 Solana CLI 使用 Devnet
solana config set --url devnet

# 获取测试 SOL
solana airdrop 2

# 验证余额
solana balance
```

- [ ] 获得至少 1 SOL 用于测试
- [ ] 余额显示正确

### 4.3 测试 API 端点

#### 测试 1：RPC 健康检查

```bash
curl http://YOUR_RAILWAY_URL/api/rpc/health
```

- [ ] 返回 `{"status":"ok"}`

#### 测试 2：用户注册

```bash
curl -X POST http://YOUR_RAILWAY_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'
```

- [ ] 注册成功
- [ ] 收到用户 ID

#### 测试 3：用户登录

```bash
curl -X POST http://YOUR_RAILWAY_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'
```

- [ ] 登录成功
- [ ] 获得 JWT Token

#### 测试 4：获取账户余额

```bash
TOKEN=your_jwt_token_here

curl http://YOUR_RAILWAY_URL/api/rpc/balance/YOUR_WALLET_ADDRESS \
  -H "Authorization: Bearer $TOKEN"
```

- [ ] 返回正确的余额

#### 测试 5：创建交易配置

```bash
curl -X POST http://YOUR_RAILWAY_URL/api/config \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Test Config",
    "targetWallets": ["WALLET_ADDRESS_1"],
    "maxTradeAmount": 1.0,
    "stopLossPercent": 10,
    "takeProfitPercent": 50
  }'
```

- [ ] 配置创建成功
- [ ] 获得配置 ID

#### 测试 6：启动机器人

```bash
CONFIG_ID=your_config_id_here

curl -X POST http://YOUR_RAILWAY_URL/api/bot/$CONFIG_ID/start \
  -H "Authorization: Bearer $TOKEN"
```

- [ ] 机器人启动成功

#### 测试 7：查看机器人状态

```bash
curl http://YOUR_RAILWAY_URL/api/bot/$CONFIG_ID/status \
  -H "Authorization: Bearer $TOKEN"
```

- [ ] 返回机器人运行状态

---

## 🔒 第五步：安全审计（10 分钟）

### 5.1 私钥管理检查

- [ ] 没有私钥硬编码在代码中
- [ ] 所有私钥通过环境变量管理
- [ ] 使用 Phantom 钱包代理签名

### 5.2 API 安全检查

- [ ] JWT Secret 是强随机字符串（32+ 字符）
- [ ] CORS 只允许受信任的来源
- [ ] 所有 API 端点都需要认证（除了登录/注册）
- [ ] 实现了速率限制

### 5.3 数据库安全检查

- [ ] 数据库连接使用 SSL
- [ ] 所有查询都使用参数化语句
- [ ] 敏感数据已加密
- [ ] 定期备份已启用

### 5.4 交易安全检查

- [ ] 实现了滑点保护
- [ ] 实现了风险限制检查
- [ ] 有止损和止盈机制
- [ ] 交易前验证账户权限

### 5.5 监控检查

- [ ] 审计日志已启用
- [ ] 错误追踪已配置
- [ ] 关键告警已设置
- [ ] 日志保留策略已定义

---

## ✅ 完成标记

### 部署完成指标

- [ ] 后端已部署到 Railway
- [ ] 数据库已初始化
- [ ] RPC 连接已配置
- [ ] 所有 API 测试通过
- [ ] 安全审计完成
- [ ] 文档已更新

### 生产就绪检查

- [ ] 所有环境变量已正确设置
- [ ] 没有调试代码或日志
- [ ] 错误处理完善
- [ ] 监控和告警已启用
- [ ] 备份和恢复流程已测试

---

## 📊 部署信息汇总

```
后端 URL: https://YOUR_RAILWAY_URL.railway.app
RPC 端点: https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY
数据库: PostgreSQL (Railway)
网络: Devnet (测试)
状态: ✅ 生产就绪
```

---

## 🎯 下一步

1. **连接前端** - 更新前端的 API 端点指向 Railway URL
2. **配置 Mainnet** - 准备好后切换到 Mainnet
3. **监控运营** - 定期检查日志和性能指标
4. **持续优化** - 根据实际使用情况优化配置

---

**最后更新**: 2024-01-16
**版本**: 1.0.0
**状态**: 🟢 准备就绪
