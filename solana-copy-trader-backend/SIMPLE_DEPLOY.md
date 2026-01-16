# 🚀 Solana Copy Trader - 超级简化部署指南

## 📋 你需要准备的东西

在开始之前，请确保你有：

1. ✅ **GitHub 账户** - https://github.com
2. ✅ **Helius API Key** - https://www.helius.dev
3. ✅ **Railway 账户** - https://railway.app（用 GitHub 登录）

---

## 🎯 部署步骤（总共 3 步）

### 第一步：上传代码到 GitHub（5 分钟）

#### 方法 A：使用 GitHub 网页上传（最简单，推荐！）

1. 访问 https://github.com/new
2. 创建新仓库：
   - **Repository name**: `solana-copy-trader-backend`
   - **Visibility**: Public
   - 点击 **Create repository**

3. 在新仓库页面，点击 **"uploading an existing file"** 链接

4. 将解压后的 `solana-copy-trader-backend` 文件夹中的**所有文件**拖拽到上传区域

5. 在页面底部：
   - **Commit message**: `Initial commit`
   - 点击 **Commit changes**

✅ 完成！代码已上传到 GitHub

---

#### 方法 B：使用命令行（如果方法 A 不行）

1. 双击运行 `deploy-windows.bat` 脚本
2. 按提示输入你的 GitHub 用户名和邮箱
3. 当提示输入密码时，输入你的 Personal Access Token

---

### 第二步：部署到 Railway（10 分钟）

1. 访问 https://railway.app
2. 点击 **"Login"** → 选择 **"Login with GitHub"**
3. 点击 **"New Project"**
4. 选择 **"Deploy from GitHub repo"**
5. 找到并选择 `solana-copy-trader-backend` 仓库
6. Railway 会自动开始部署

#### 添加数据库：
1. 在项目页面，点击 **"+ New"**
2. 选择 **"Database"** → **"Add PostgreSQL"**
3. 等待数据库创建完成

#### 配置环境变量：
1. 点击你的应用服务
2. 点击 **"Variables"** 标签
3. 点击 **"Raw Editor"**
4. 粘贴以下内容（替换 YOUR_xxx 为你的实际值）：

```
NODE_ENV=production
PORT=3001
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
SOLANA_RPC_URL=https://devnet.helius-rpc.com/?api-key=YOUR_HELIUS_API_KEY
SOLANA_WS_URL=wss://devnet.helius-rpc.com/?api-key=YOUR_HELIUS_API_KEY
SOLANA_NETWORK=devnet
```

5. 点击 **"Update Variables"**
6. Railway 会自动重新部署

#### 获取你的 API 地址：
1. 点击 **"Settings"** 标签
2. 在 **"Domains"** 部分，点击 **"Generate Domain"**
3. 复制生成的域名（类似 `xxx.railway.app`）

✅ 完成！后端已部署

---

### 第三步：测试 API（5 分钟）

打开浏览器，访问：
```
https://你的域名.railway.app/api/health
```

如果看到 `{"status":"ok"}` 或类似的响应，说明部署成功！

---

## 🎉 部署完成！

你的后端 API 现在运行在：`https://你的域名.railway.app`

### 下一步：

1. **连接前端** - 在前端应用中配置 API 地址
2. **测试功能** - 使用 Devnet 进行测试
3. **升级 Mainnet** - 测试通过后，更换 RPC 地址为 Mainnet

---

## ❓ 常见问题

### Q: 部署失败怎么办？
A: 检查 Railway 的 **"Deployments"** 标签查看错误日志

### Q: 数据库连接失败？
A: Railway 会自动注入 `DATABASE_URL`，无需手动配置

### Q: 如何查看日志？
A: 在 Railway 项目页面，点击应用 → **"Logs"** 标签

---

## 📞 需要帮助？

如果遇到问题，请截图错误信息发给我，我会帮你解决！
