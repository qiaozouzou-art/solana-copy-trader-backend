# Solana 跟单交易机器人 - 后端服务

这是 Solana 跟单交易机器人的后端服务实现，负责处理与 Solana 区块链的所有交互，包括实时监控、交易执行和数据管理。

## 🚀 快速开始

### 前置条件

- Node.js 18+
- PostgreSQL 13+
- pnpm (或 npm/yarn)

### 安装

```bash
# 克隆仓库
git clone https://github.com/your-repo/solana-copy-trader-backend.git
cd solana-copy-trader-backend

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 初始化数据库
pnpm run db:push

# 启动开发服务器
pnpm run dev
```

服务器将在 `http://localhost:3001` 启动。

## 📁 项目结构

```
src/
├── services/           # 业务逻辑服务
│   ├── authService.ts        # 认证服务
│   ├── configService.ts       # 配置管理
│   ├── tradeService.ts        # 交易记录
│   ├── botService.ts          # 机器人控制
│   ├── solanaMonitor.ts       # Solana 监控
│   └── jupiterSwap.ts         # Jupiter 交易
├── routes/             # API 路由
│   ├── auth.ts               # 认证路由
│   ├── config.ts             # 配置路由
│   ├── trade.ts              # 交易路由
│   └── bot.ts                # 机器人路由
├── middleware/         # 中间件
│   ├── auth.ts               # 认证中间件
│   └── errorHandler.ts       # 错误处理
├── types/              # TypeScript 类型定义
├── config/             # 配置文件
│   └── database.ts           # 数据库 Schema
├── utils/              # 工具函数
│   └── logger.ts             # 日志工具
└── index.ts            # 应用入口
```

## 🔧 配置

### 环境变量

参考 `.env.example` 文件，主要配置项：

| 变量 | 说明 | 示例 |
|:---|:---|:---|
| `NODE_ENV` | 运行环境 | `development` \| `production` |
| `PORT` | 服务器端口 | `3001` |
| `DATABASE_URL` | 数据库连接 | `postgresql://...` |
| `JWT_SECRET` | JWT 签名密钥 | `your-secret-key` |
| `SOLANA_RPC_URL` | Solana RPC 端点 | `https://api.mainnet-beta.solana.com` |
| `SOLANA_WSS_URL` | Solana WebSocket 端点 | `wss://api.mainnet-beta.solana.com` |
| `HELIUS_API_KEY` | Helius API 密钥（可选） | `your-api-key` |
| `FRONTEND_URL` | 前端 URL（CORS） | `http://localhost:3000` |

## 📚 API 文档

详见 [API_SPECIFICATION.md](./API_SPECIFICATION.md)

### 主要端点

- **认证**: `POST /api/auth/login`, `POST /api/auth/register`
- **配置**: `GET/POST /api/config`, `PUT /api/config/:id`
- **交易**: `GET /api/trades`, `GET /api/trades/stats/:configId`
- **机器人**: `POST /api/bot/:configId/start`, `POST /api/bot/:configId/stop`
- **WebSocket**: 实时交易事件推送

## 🔌 WebSocket 事件

```javascript
// 连接
const socket = io('http://localhost:3001', {
  auth: { token: 'your-jwt-token' }
});

// 订阅交易
socket.emit('subscribe_trades', 'config-id');

// 监听事件
socket.on('user_trade', (data) => console.log('Trade:', data));
socket.on('target_trade', (data) => console.log('Target trade:', data));
socket.on('pnl_update', (data) => console.log('PnL:', data));
```

## 🗄️ 数据库

### 表结构

- **users**: 用户账户
- **bot_configs**: 机器人配置
- **trades**: 用户交易记录
- **target_wallet_trades**: 目标钱包交易记录
- **pnl_records**: 盈亏统计记录

### 数据库操作

```bash
# 查看数据库 UI
pnpm run db:studio

# 生成迁移
pnpm run db:migrate

# 推送 Schema
pnpm run db:push
```

## 🤖 核心功能

### 1. Solana 监控服务

实时监听目标钱包的交易活动，通过 WebSocket 连接到 Solana RPC 节点。

```typescript
const monitor = new SolanaMonitor({
  targetWallet: 'wallet-address',
  rpcUrl: 'https://api.mainnet-beta.solana.com',
  wssUrl: 'wss://api.mainnet-beta.solana.com'
});

monitor.on('trade', (trade) => {
  console.log('Detected trade:', trade);
});

await monitor.start();
```

### 2. Jupiter Swap 集成

与 Jupiter Aggregator 集成，执行代币交换。

```typescript
const swapService = new JupiterSwapService({
  apiUrl: 'https://api.jup.ag/v6',
  rpcUrl: 'https://api.mainnet-beta.solana.com'
});

const quote = await swapService.getQuote({
  inputMint: 'SOL',
  outputMint: 'USDC',
  amount: 1000000000, // 1 SOL in lamports
  userPublicKey: 'user-wallet',
  slippageBps: 500
});
```

### 3. 自动跟单

根据目标钱包交易自动执行跟单交易。

```typescript
const botService = new BotService();
await botService.startBot('config-id', config);
// 机器人会自动监听并执行跟单
```

## 🔐 安全性

### 私钥管理

- **推荐**: 浏览器钱包代理模式（用户在 Phantom 中签名）
- **可选**: 后端加密存储（使用 AWS KMS 或类似服务）

### 认证

- JWT 令牌认证
- 令牌过期时间可配置
- 支持刷新令牌（可扩展）

### 数据保护

- 所有敏感数据加密存储
- HTTPS/WSS 加密传输
- CORS 跨域保护
- 速率限制防止滥用

## 📊 监控和日志

### 日志级别

```typescript
logger.debug('Debug message');
logger.info('Info message');
logger.warn('Warning message');
logger.error('Error message', error);
```

### 集成外部服务

- Sentry: 错误追踪
- DataDog: 性能监控
- LogRocket: 用户行为记录

## 🚀 部署

### Docker 部署

```bash
# 构建镜像
docker build -t solana-copy-trader-backend .

# 运行容器
docker run -p 3001:3001 --env-file .env solana-copy-trader-backend
```

### Docker Compose

```bash
docker-compose up -d
```

### 云平台部署

- **Vercel**: 适合前端
- **Railway**: 适合后端和数据库
- **Render**: 完整栈部署
- **AWS**: 企业级部署

## 🧪 测试

```bash
# 运行测试
pnpm run test

# 监视模式
pnpm run test:watch

# 覆盖率报告
pnpm run test:coverage
```

## 📈 性能优化

### 推荐配置

1. **使用付费 RPC 服务**
   - Helius: 低延迟，支持高级功能
   - QuickNode: 稳定可靠
   - Triton RPC: 企业级服务

2. **数据库优化**
   - 添加适当的索引
   - 使用连接池
   - 定期清理旧数据

3. **缓存策略**
   - 使用 Redis 缓存配置和报价
   - 减少数据库查询

4. **异步处理**
   - 使用消息队列处理交易
   - 后台任务处理 PnL 计算

## 🐛 故障排除

### 常见问题

**Q: WebSocket 连接失败**
- 检查 RPC 端点是否可用
- 确认防火墙允许 WebSocket 连接
- 查看日志获取详细错误

**Q: 交易执行失败**
- 检查钱包余额是否充足
- 验证滑点设置是否过小
- 检查 Jupiter API 是否可用

**Q: 数据库连接错误**
- 确认 PostgreSQL 服务运行
- 检查连接字符串是否正确
- 验证数据库用户权限

## 📝 开发指南

### 添加新的 API 端点

1. 在 `src/routes/` 中创建路由文件
2. 在 `src/services/` 中实现业务逻辑
3. 在 `src/index.ts` 中注册路由
4. 更新 API 文档

### 添加新的数据库表

1. 在 `src/config/database.ts` 中定义表
2. 运行 `pnpm run db:push`
3. 在服务中使用新表

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 📞 支持

- 文档: [API_SPECIFICATION.md](./API_SPECIFICATION.md), [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
- 问题: 提交 GitHub Issue
- 讨论: 加入社区讨论

---

**版本**: 1.0.0  
**最后更新**: 2024年1月16日
