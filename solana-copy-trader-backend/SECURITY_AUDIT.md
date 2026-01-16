# Solana Copy Trader - 安全审计报告

## 📋 执行摘要

本文档提供了完整的安全审计检查清单和最佳实践指南，确保 Solana 跟单交易机器人在生产环境中的安全运行。

---

## 1. 私钥管理安全

### 1.1 当前实现

```typescript
// ✅ 安全实现：使用 Phantom 钱包代理签名
import { PhantomWalletService } from '@/lib/phantom';

const phantomService = new PhantomWalletService();
const signature = await phantomService.signTransaction(transaction);
```

### 1.2 安全最佳实践

#### ✅ 推荐方案

**方案 A：Phantom 钱包代理（最安全）**
- 私钥永远不离开用户的钱包
- 每次交易都需要用户确认
- 适合大多数用户

```typescript
// 前端：请求 Phantom 签名
const signedTx = await window.solana.signTransaction(transaction);
const txHash = await connection.sendRawTransaction(signedTx.serialize());
```

**方案 B：后端密钥管理（企业级）**
- 使用 AWS KMS 或 Azure Key Vault 加密存储私钥
- 实现密钥轮换策略
- 完整的审计日志

```typescript
// 后端：使用 KMS 签名
import { KMSClient, SignCommand } from "@aws-sdk/client-kms";

const kms = new KMSClient({ region: "us-east-1" });
const command = new SignCommand({
  KeyId: "arn:aws:kms:...",
  Message: transactionBuffer,
  SigningAlgorithm: "ECDSA_SHA256"
});
const signature = await kms.send(command);
```

**方案 C：多签钱包（最高安全）**
- 使用 Squads 或 Gnosis Safe 多签钱包
- 需要多个签署者授权交易
- 防止单点故障

```typescript
// 使用 Squads 多签
const multisigTx = await squads.createTransaction({
  multisigPda: multisigAddress,
  transactionIndex: 0,
  instruction: transaction.instructions[0]
});
```

#### ❌ 禁止做法

```typescript
// ❌ 不要在代码中硬编码私钥
const privateKey = "5Ks3V...";

// ❌ 不要在环境变量中明文存储私钥
// PRIVATE_KEY=5Ks3V...

// ❌ 不要在客户端存储私钥
localStorage.setItem('privateKey', key);

// ❌ 不要在日志中打印私钥
console.log("Signing with key:", privateKey);

// ❌ 不要在 Git 中提交私钥
// git add .env (包含私钥)
```

### 1.3 实施检查清单

- [ ] 所有私钥都通过 Phantom 钱包或 KMS 管理
- [ ] 没有私钥硬编码在代码中
- [ ] 没有私钥在日志中打印
- [ ] 私钥不存储在客户端
- [ ] 实现了密钥轮换策略
- [ ] 有完整的密钥访问审计日志

---

## 2. API 安全

### 2.1 认证和授权

#### JWT 配置

```typescript
// ✅ 安全的 JWT 配置
const jwtConfig = {
  secret: process.env.JWT_SECRET, // 强随机字符串，至少 32 字符
  expiresIn: '7d',
  algorithm: 'HS256'
};

// 生成强随机 JWT Secret
// node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### 认证中间件

```typescript
// ✅ 实现完整的认证检查
import { verifyJWT } from '@/middleware/auth';

app.use('/api/protected', verifyJWT);

const verifyJWT = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Missing token' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

### 2.2 CORS 配置

```typescript
// ✅ 严格的 CORS 配置
const corsOptions = {
  origin: [
    'https://yourdomain.com',
    'https://app.yourdomain.com',
    'https://admin.yourdomain.com'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 3600
};

app.use(cors(corsOptions));
```

### 2.3 速率限制

```typescript
// ✅ 实现速率限制防止 DDoS
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100, // 限制 100 个请求
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false
});

// 为不同的端点设置不同的限制
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // 登录限制更严格
  skipSuccessfulRequests: true
});

app.post('/api/auth/login', authLimiter, loginHandler);
app.use('/api/', limiter);
```

### 2.4 输入验证

```typescript
// ✅ 使用 Zod 进行严格的输入验证
import { z } from 'zod';

const CreateConfigSchema = z.object({
  name: z.string().min(1).max(255),
  targetWallets: z.array(z.string().regex(/^[1-9A-HJ-NP-Z]{32,34}$/)), // Solana 地址格式
  maxTradeAmount: z.number().positive().max(1000),
  stopLossPercent: z.number().min(0.1).max(100)
});

app.post('/api/config', (req, res) => {
  const result = CreateConfigSchema.safeParse(req.body);
  
  if (!result.success) {
    return res.status(400).json({ errors: result.error.flatten() });
  }
  
  // 处理有效数据
});
```

### 2.5 API 安全检查清单

- [ ] 所有端点都需要 JWT 认证（除了登录/注册）
- [ ] JWT Secret 是强随机字符串（至少 32 字符）
- [ ] CORS 只允许受信任的来源
- [ ] 实现了速率限制
- [ ] 所有输入都经过验证
- [ ] 没有敏感信息在 URL 中
- [ ] 使用 HTTPS（生产环境强制）
- [ ] 实现了请求签名验证

---

## 3. 数据库安全

### 3.1 连接安全

```typescript
// ✅ 安全的数据库连接
const connectionString = process.env.DATABASE_URL;

// 确保使用 SSL
const pgConfig = {
  connectionString,
  ssl: {
    rejectUnauthorized: true, // 验证 SSL 证书
    ca: process.env.DB_CA_CERT // 可选：自定义 CA 证书
  }
};

const pool = new Pool(pgConfig);
```

### 3.2 SQL 注入防护

```typescript
// ✅ 使用参数化查询防止 SQL 注入
const result = await db.query(
  'SELECT * FROM users WHERE email = $1',
  [userEmail]
);

// ❌ 不要使用字符串拼接
const query = `SELECT * FROM users WHERE email = '${userEmail}'`; // 危险！
```

### 3.3 敏感数据加密

```typescript
// ✅ 加密敏感数据
import crypto from 'crypto';

const encryptSensitiveData = (data, masterKey) => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv);
  
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return {
    iv: iv.toString('hex'),
    encrypted,
    authTag: authTag.toString('hex')
  };
};

// 在数据库中存储加密数据
await db.query(
  'INSERT INTO encrypted_keys (user_id, data) VALUES ($1, $2)',
  [userId, JSON.stringify(encryptedData)]
);
```

### 3.4 备份和恢复

```bash
# ✅ 定期备份数据库
pg_dump $DATABASE_URL | gzip > backup_$(date +%Y%m%d_%H%M%S).sql.gz

# ✅ 加密备份
gpg --symmetric --cipher-algo AES256 backup_20240116.sql.gz

# ✅ 测试恢复
gunzip < backup_20240116.sql.gz | psql $DATABASE_URL
```

### 3.5 数据库安全检查清单

- [ ] 数据库连接使用 SSL
- [ ] 所有查询都使用参数化语句
- [ ] 敏感数据已加密
- [ ] 定期备份数据库
- [ ] 备份已加密
- [ ] 测试过恢复流程
- [ ] 实现了行级安全 (RLS)
- [ ] 数据库用户权限最小化

---

## 4. 交易安全

### 4.1 交易验证

```typescript
// ✅ 完整的交易验证
const validateTransaction = async (tx) => {
  // 1. 验证交易签名
  if (!tx.verifySignatures()) {
    throw new Error('Invalid transaction signature');
  }
  
  // 2. 验证交易指令
  for (const instruction of tx.instructions) {
    if (!isValidInstruction(instruction)) {
      throw new Error('Invalid instruction');
    }
  }
  
  // 3. 验证账户权限
  for (const account of tx.accounts) {
    if (!account.isSigner && account.isWritable) {
      throw new Error('Unauthorized account modification');
    }
  }
  
  // 4. 验证费用
  const estimatedFee = await connection.getFeeForMessage(tx.compileMessage());
  if (estimatedFee > MAX_FEE) {
    throw new Error('Fee too high');
  }
  
  return true;
};
```

### 4.2 滑点保护

```typescript
// ✅ 实现滑点保护
const executeSwap = async (inputAmount, outputMint, maxSlippageBps) => {
  // 1. 获取报价
  const quote = await jupiter.getQuote({
    inputMint,
    outputMint,
    amount: inputAmount,
    slippageBps: maxSlippageBps
  });
  
  // 2. 验证滑点
  const slippagePercent = (quote.priceImpactPct * 100).toFixed(2);
  if (slippagePercent > maxSlippageBps / 100) {
    throw new Error(`Slippage too high: ${slippagePercent}%`);
  }
  
  // 3. 设置最小输出金额
  const minOutAmount = BigInt(quote.outAmount) * BigInt(100 - maxSlippageBps) / BigInt(10000);
  
  // 4. 执行交易
  return await jupiter.executeSwap({
    ...quote,
    userPublicKey: userWallet,
    slippageBps: maxSlippageBps
  });
};
```

### 4.3 风险管理

```typescript
// ✅ 实现完整的风险管理
const checkRiskLimits = async (config, tradeAmount) => {
  // 1. 检查单笔交易限额
  if (tradeAmount > config.maxSingleTradeAmount) {
    throw new Error('Trade amount exceeds limit');
  }
  
  // 2. 检查每日交易数量
  const todayTrades = await db.query(
    'SELECT COUNT(*) FROM trades WHERE config_id = $1 AND DATE(created_at) = CURRENT_DATE',
    [config.id]
  );
  
  if (todayTrades.rows[0].count >= config.maxDailyTrades) {
    throw new Error('Daily trade limit reached');
  }
  
  // 3. 检查每日亏损
  const todayLoss = await db.query(
    'SELECT COALESCE(SUM(pnl), 0) as loss FROM trades WHERE config_id = $1 AND DATE(created_at) = CURRENT_DATE AND pnl < 0',
    [config.id]
  );
  
  if (Math.abs(todayLoss.rows[0].loss) > config.maxDailyLoss) {
    throw new Error('Daily loss limit reached');
  }
  
  return true;
};
```

### 4.4 交易安全检查清单

- [ ] 所有交易都经过签名验证
- [ ] 实现了滑点保护
- [ ] 实现了风险限制检查
- [ ] 有止损和止盈机制
- [ ] 交易前验证账户权限
- [ ] 实现了交易超时机制
- [ ] 有交易失败重试逻辑
- [ ] 记录所有交易详情用于审计

---

## 5. 监控和日志

### 5.1 审计日志

```typescript
// ✅ 实现完整的审计日志
const auditLog = async (action, userId, details) => {
  await db.query(
    `INSERT INTO audit_logs (user_id, action, details, ip_address, user_agent, created_at)
     VALUES ($1, $2, $3, $4, $5, NOW())`,
    [userId, action, JSON.stringify(details), req.ip, req.get('user-agent')]
  );
};

// 记录所有敏感操作
auditLog('config_created', userId, { configId, targetWallets });
auditLog('trade_executed', userId, { configId, amount, dex, txHash });
auditLog('api_key_created', userId, { keyId, permissions });
```

### 5.2 错误监控

```typescript
// ✅ 使用 Sentry 进行错误追踪
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0
});

app.use(Sentry.Handlers.errorHandler());

// 捕获异常
try {
  await executeSwap(config, amount);
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      configId: config.id,
      userId: user.id
    }
  });
}
```

### 5.3 性能监控

```typescript
// ✅ 监控关键指标
const monitorPerformance = async () => {
  // 记录 API 响应时间
  const startTime = Date.now();
  
  try {
    const result = await apiCall();
    const duration = Date.now() - startTime;
    
    if (duration > 5000) {
      console.warn(`Slow API call: ${duration}ms`);
    }
  } catch (error) {
    console.error('API call failed:', error);
  }
};
```

### 5.4 告警规则

```typescript
// ✅ 设置关键告警
const setupAlerts = () => {
  // 告警 1：异常高的交易失败率
  const checkFailureRate = async () => {
    const failureRate = await db.query(
      `SELECT COUNT(*) FILTER (WHERE status = 'failed') * 100.0 / COUNT(*) as rate
       FROM trades WHERE created_at > NOW() - INTERVAL '1 hour'`
    );
    
    if (failureRate.rows[0].rate > 10) {
      await sendAlert('High trade failure rate detected');
    }
  };
  
  // 告警 2：异常大的单笔交易
  const checkLargeTransaction = async (amount) => {
    if (amount > 100) { // 100 SOL
      await sendAlert(`Large transaction detected: ${amount} SOL`);
    }
  };
  
  // 告警 3：异常的 API 调用
  const checkAnomalousActivity = async (userId) => {
    const recentActivity = await db.query(
      `SELECT COUNT(*) FROM audit_logs WHERE user_id = $1 AND created_at > NOW() - INTERVAL '5 minutes'`,
      [userId]
    );
    
    if (recentActivity.rows[0].count > 100) {
      await sendAlert(`Anomalous activity detected for user ${userId}`);
    }
  };
};
```

### 5.5 监控检查清单

- [ ] 实现了完整的审计日志
- [ ] 所有敏感操作都被记录
- [ ] 集成了 Sentry 或类似的错误追踪
- [ ] 监控 API 响应时间
- [ ] 监控交易成功率
- [ ] 设置了关键告警
- [ ] 定期审查日志
- [ ] 实现了日志保留策略

---

## 6. 部署安全

### 6.1 环境隔离

```bash
# ✅ 使用不同的环境变量文件
.env.development  # 本地开发
.env.staging      # 测试环境
.env.production   # 生产环境

# ✅ 不要提交敏感信息到 Git
echo ".env.local" >> .gitignore
echo ".env.production" >> .gitignore
```

### 6.2 Docker 安全

```dockerfile
# ✅ 使用非 root 用户
RUN useradd -m -u 1000 appuser
USER appuser

# ✅ 最小化镜像大小
FROM node:22-alpine AS builder
# ... 构建阶段
FROM node:22-alpine
# ... 复制必要文件

# ✅ 扫描漏洞
docker scan solana-copy-trader-api
```

### 6.3 依赖管理

```bash
# ✅ 定期更新依赖
npm audit
npm audit fix

# ✅ 使用 pnpm 的锁定文件
pnpm-lock.yaml

# ✅ 扫描供应链安全
npm audit --audit-level=moderate
```

### 6.4 部署检查清单

- [ ] 所有环境变量都已设置（不使用默认值）
- [ ] 敏感信息不在 Git 中
- [ ] Docker 镜像使用非 root 用户
- [ ] 定期运行安全扫描
- [ ] 依赖项已更新到最新版本
- [ ] 实现了蓝绿部署策略
- [ ] 有回滚计划
- [ ] 监控部署后的应用状态

---

## 7. 安全审计总结

### 通过检查清单

- [ ] **私钥管理** - 使用 Phantom 钱包或 KMS
- [ ] **API 安全** - JWT + CORS + 速率限制 + 输入验证
- [ ] **数据库安全** - SSL + 参数化查询 + 加密 + 备份
- [ ] **交易安全** - 签名验证 + 滑点保护 + 风险管理
- [ ] **监控日志** - 审计日志 + 错误追踪 + 告警
- [ ] **部署安全** - 环境隔离 + Docker 安全 + 依赖管理

### 建议的改进

1. **实现 WAF（Web 应用防火墙）**
   - 使用 Cloudflare 或 AWS WAF
   - 防止常见的 Web 攻击

2. **定期安全审计**
   - 每季度进行一次外部安全审计
   - 使用 OWASP Top 10 作为参考

3. **渗透测试**
   - 聘请专业的安全公司进行渗透测试
   - 在上线前完成

4. **保险覆盖**
   - 考虑网络安全保险
   - 覆盖潜在的安全事件

---

## 联系和支持

如有安全问题或漏洞，请立即报告：
- **Email**: security@yourdomain.com
- **Bug Bounty**: https://yourdomain.com/security/bounty

---

**最后更新**: 2024-01-16
**版本**: 1.0.0
**审计员**: Security Team
