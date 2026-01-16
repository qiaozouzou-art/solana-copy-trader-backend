# API 规范文档

## 基础信息

- **基础 URL**: `http://localhost:3001/api`
- **认证**: JWT Bearer Token
- **响应格式**: JSON

## 认证相关 API

### 1. 用户注册

**POST** `/auth/register`

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "secure_password",
  "walletAddress": "5pVyoAeURQHNMVU7DmfMHvCDNmTEYXWfEwc136GYhTKG"
}
```

**响应** (201):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "walletAddress": "5pVyoAeURQHNMVU7DmfMHvCDNmTEYXWfEwc136GYhTKG",
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### 2. 用户登录

**POST** `/auth/login`

**请求体**:
```json
{
  "email": "user@example.com",
  "password": "secure_password"
}
```

**响应** (200):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

---

## 配置管理 API

### 3. 获取机器人配置

**GET** `/config/:configId`

**认证**: 必需 (Bearer Token)

**响应** (200):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "targetWallet": "CyaE1VxvBrahnPWkqm5VsdCvyS2QmNht2UFrKJHga54o",
    "copyRatio": 0.1,
    "maxTradeAmount": 1.0,
    "minTradeAmount": 0.01,
    "slippageBps": 500,
    "priorityFee": 100000,
    "stopLoss": 10,
    "takeProfit": 50,
    "isStopLossEnabled": true,
    "isTakeProfitEnabled": true,
    "isActive": true,
    "createdAt": "2024-01-16T10:00:00Z",
    "updatedAt": "2024-01-16T10:00:00Z"
  }
}
```

### 4. 创建机器人配置

**POST** `/config`

**认证**: 必需

**请求体**:
```json
{
  "targetWallet": "CyaE1VxvBrahnPWkqm5VsdCvyS2QmNht2UFrKJHga54o",
  "copyRatio": 0.1,
  "maxTradeAmount": 1.0,
  "minTradeAmount": 0.01,
  "slippageBps": 500,
  "priorityFee": 100000,
  "stopLoss": 10,
  "takeProfit": 50,
  "isStopLossEnabled": true,
  "isTakeProfitEnabled": true
}
```

**响应** (201):
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    ...
  }
}
```

### 5. 更新机器人配置

**PUT** `/config/:configId`

**认证**: 必需

**请求体**: (所有字段可选)
```json
{
  "copyRatio": 0.15,
  "maxTradeAmount": 2.0,
  "isActive": true
}
```

**响应** (200):
```json
{
  "success": true,
  "data": { ... }
}
```

### 6. 获取用户的所有配置

**GET** `/config`

**认证**: 必需

**查询参数**:
- `page`: 页码 (默认: 1)
- `pageSize`: 每页数量 (默认: 10)

**响应** (200):
```json
{
  "success": true,
  "data": [
    { ... },
    { ... }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1
  }
}
```

---

## 交易相关 API

### 7. 获取交易历史

**GET** `/trades`

**认证**: 必需

**查询参数**:
- `configId`: 配置 ID (必需)
- `page`: 页码 (默认: 1)
- `pageSize`: 每页数量 (默认: 20)
- `type`: 交易类型 ('BUY' 或 'SELL', 可选)
- `status`: 交易状态 ('pending', 'success', 'failed', 可选)
- `startDate`: 开始日期 (ISO 8601, 可选)
- `endDate`: 结束日期 (ISO 8601, 可选)

**响应** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "configId": "uuid",
      "type": "BUY",
      "tokenMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      "tokenSymbol": "USDC",
      "inputAmount": 1.0,
      "outputAmount": 100.0,
      "inputToken": "SOL",
      "outputToken": "USDC",
      "price": 100.0,
      "signature": "5Tz...",
      "dex": "Jupiter",
      "status": "success",
      "timestamp": "2024-01-16T10:30:00Z",
      "createdAt": "2024-01-16T10:30:00Z"
    }
  ],
  "pagination": { ... }
}
```

### 8. 获取 PnL 统计

**GET** `/trades/stats/:configId`

**认证**: 必需

**查询参数**:
- `startDate`: 开始日期 (可选)
- `endDate`: 结束日期 (可选)

**响应** (200):
```json
{
  "success": true,
  "data": {
    "totalPnL": 0.5,
    "totalPnLPercent": 4.2,
    "winRate": 65.5,
    "totalTrades": 20,
    "winningTrades": 13,
    "losingTrades": 7,
    "bestTrade": 0.15,
    "worstTrade": -0.08,
    "timestamp": "2024-01-16T10:30:00Z"
  }
}
```

### 9. 获取目标钱包交易

**GET** `/target-trades/:configId`

**认证**: 必需

**查询参数**:
- `page`: 页码 (默认: 1)
- `pageSize`: 每页数量 (默认: 20)

**响应** (200):
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "configId": "uuid",
      "type": "BUY",
      "tokenMint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      "tokenSymbol": "USDC",
      "inputAmount": 10.0,
      "outputAmount": 1000.0,
      "signature": "5Tz...",
      "dex": "Jupiter",
      "timestamp": "2024-01-16T10:30:00Z",
      "createdAt": "2024-01-16T10:30:00Z"
    }
  ],
  "pagination": { ... }
}
```

---

## 机器人控制 API

### 10. 启动机器人

**POST** `/bot/:configId/start`

**认证**: 必需

**请求体**: (空)

**响应** (200):
```json
{
  "success": true,
  "message": "Bot started successfully",
  "data": {
    "configId": "uuid",
    "isRunning": true,
    "startedAt": "2024-01-16T10:30:00Z"
  }
}
```

### 11. 停止机器人

**POST** `/bot/:configId/stop`

**认证**: 必需

**响应** (200):
```json
{
  "success": true,
  "message": "Bot stopped successfully",
  "data": {
    "configId": "uuid",
    "isRunning": false,
    "stoppedAt": "2024-01-16T10:35:00Z"
  }
}
```

### 12. 获取机器人状态

**GET** `/bot/:configId/status`

**认证**: 必需

**响应** (200):
```json
{
  "success": true,
  "data": {
    "configId": "uuid",
    "isRunning": true,
    "isConnected": true,
    "lastUpdate": "2024-01-16T10:35:00Z",
    "targetWalletBalance": 902.9855,
    "userWalletBalance": 12.5,
    "error": null
  }
}
```

---

## 钱包相关 API

### 13. 获取钱包余额

**GET** `/wallet/:address/balance`

**认证**: 可选

**响应** (200):
```json
{
  "success": true,
  "data": {
    "address": "5pVyoAeURQHNMVU7DmfMHvCDNmTEYXWfEwc136GYhTKG",
    "balance": 12.5,
    "lastUpdate": "2024-01-16T10:35:00Z"
  }
}
```

---

## WebSocket 事件

### 连接

```javascript
const socket = io('http://localhost:3001', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

### 订阅交易事件

```javascript
// 订阅特定配置的交易
socket.emit('subscribe_trades', 'config-id');

// 监听目标钱包交易
socket.on('target_trade', (data) => {
  console.log('Target wallet trade:', data);
  // {
  //   configId: 'uuid',
  //   trade: { ... },
  //   timestamp: '2024-01-16T10:30:00Z'
  // }
});

// 监听用户交易
socket.on('user_trade', (data) => {
  console.log('User trade executed:', data);
});

// 监听 PnL 更新
socket.on('pnl_update', (data) => {
  console.log('PnL updated:', data);
});

// 监听错误
socket.on('error', (data) => {
  console.error('Bot error:', data);
});

// 取消订阅
socket.emit('unsubscribe_trades', 'config-id');
```

---

## 错误响应

所有错误响应都遵循以下格式：

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

### 常见错误码

| 状态码 | 错误码 | 说明 |
|:---|:---|:---|
| 400 | INVALID_REQUEST | 请求参数无效 |
| 401 | UNAUTHORIZED | 未授权，需要登录 |
| 403 | FORBIDDEN | 禁止访问 |
| 404 | NOT_FOUND | 资源不存在 |
| 409 | CONFLICT | 资源冲突 |
| 429 | RATE_LIMITED | 请求过于频繁 |
| 500 | INTERNAL_ERROR | 服务器内部错误 |

---

## 速率限制

- 认证端点: 10 请求/分钟
- 一般 API: 100 请求/分钟
- WebSocket: 无限制（但单个连接有消息频率限制）

---

## 示例代码

### JavaScript/TypeScript 客户端

```typescript
import axios from 'axios';
import io from 'socket.io-client';

class CopyTradingClient {
  private apiClient = axios.create({ baseURL: 'http://localhost:3001/api' });
  private socket: any;
  private token: string = '';

  async login(email: string, password: string) {
    const response = await this.apiClient.post('/auth/login', { email, password });
    this.token = response.data.data.token;
    this.apiClient.defaults.headers.Authorization = `Bearer ${this.token}`;
    
    // 连接 WebSocket
    this.socket = io('http://localhost:3001', {
      auth: { token: this.token }
    });
  }

  async createConfig(configData: any) {
    return this.apiClient.post('/config', configData);
  }

  async startBot(configId: string) {
    return this.apiClient.post(`/bot/${configId}/start`);
  }

  async getTrades(configId: string) {
    return this.apiClient.get('/trades', { params: { configId } });
  }

  subscribeToTrades(configId: string, callback: (trade: any) => void) {
    this.socket.emit('subscribe_trades', configId);
    this.socket.on('user_trade', callback);
  }
}
```

---

## 部署注意事项

1. **HTTPS/WSS**: 生产环境必须使用 HTTPS 和 WSS (Secure WebSocket)
2. **CORS**: 配置正确的 CORS 来源
3. **认证**: 使用强密钥生成 JWT
4. **速率限制**: 实施速率限制以防止滥用
5. **日志**: 记录所有 API 请求和错误
6. **监控**: 监控 API 性能和可用性
