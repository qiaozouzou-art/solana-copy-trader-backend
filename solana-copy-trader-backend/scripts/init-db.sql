-- ============================================
-- Solana Copy Trader Database Schema
-- ============================================

-- 创建扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- Users Table
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  wallet_address VARCHAR(255) UNIQUE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_wallet_address ON users(wallet_address);

-- ============================================
-- Trading Configurations
-- ============================================
CREATE TABLE IF NOT EXISTS trading_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  target_wallet_addresses TEXT[] NOT NULL,
  is_enabled BOOLEAN DEFAULT true,
  
  -- 风控参数
  stop_loss_percent DECIMAL(10, 2) DEFAULT 10,
  take_profit_percent DECIMAL(10, 2) DEFAULT 50,
  max_single_trade_amount DECIMAL(20, 8) DEFAULT 1,
  min_single_trade_amount DECIMAL(20, 8) DEFAULT 0.01,
  max_daily_trades INT DEFAULT 100,
  max_daily_loss DECIMAL(20, 8) DEFAULT 5,
  max_slippage_bps INT DEFAULT 500,
  
  -- 权重配置
  wallet_weights JSONB,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_trading_configs_user_id ON trading_configs(user_id);
CREATE INDEX idx_trading_configs_enabled ON trading_configs(is_enabled);

-- ============================================
-- Trades Table
-- ============================================
CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  config_id UUID NOT NULL REFERENCES trading_configs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- 交易信息
  transaction_hash VARCHAR(255) UNIQUE,
  source_wallet VARCHAR(255) NOT NULL,
  input_mint VARCHAR(255) NOT NULL,
  output_mint VARCHAR(255) NOT NULL,
  input_amount DECIMAL(20, 8) NOT NULL,
  output_amount DECIMAL(20, 8),
  
  -- 交易状态
  status VARCHAR(50) DEFAULT 'pending', -- pending, confirmed, failed
  pnl DECIMAL(20, 8),
  pnl_percent DECIMAL(10, 4),
  
  -- DEX 信息
  dex_name VARCHAR(255),
  price_impact DECIMAL(10, 4),
  
  -- 时间戳
  source_timestamp TIMESTAMP,
  executed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_trades_config_id ON trades(config_id);
CREATE INDEX idx_trades_user_id ON trades(user_id);
CREATE INDEX idx_trades_status ON trades(status);
CREATE INDEX idx_trades_created_at ON trades(created_at DESC);
CREATE INDEX idx_trades_transaction_hash ON trades(transaction_hash);

-- ============================================
-- Wallet Monitoring
-- ============================================
CREATE TABLE IF NOT EXISTS wallet_monitoring (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  config_id UUID NOT NULL REFERENCES trading_configs(id) ON DELETE CASCADE,
  wallet_address VARCHAR(255) NOT NULL,
  
  -- 监控数据
  last_checked TIMESTAMP,
  balance DECIMAL(20, 8),
  total_trades INT DEFAULT 0,
  total_pnl DECIMAL(20, 8) DEFAULT 0,
  win_rate DECIMAL(5, 2) DEFAULT 0,
  
  -- 风险评分
  risk_score INT DEFAULT 50,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_wallet_monitoring_config_id ON wallet_monitoring(config_id);
CREATE INDEX idx_wallet_monitoring_address ON wallet_monitoring(wallet_address);

-- ============================================
-- Audit Logs
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(255) NOT NULL,
  resource_type VARCHAR(255),
  resource_id VARCHAR(255),
  details JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- ============================================
-- API Keys
-- ============================================
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key_hash VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  is_active BOOLEAN DEFAULT true,
  last_used TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP
);

CREATE INDEX idx_api_keys_user_id ON api_keys(user_id);
CREATE INDEX idx_api_keys_key_hash ON api_keys(key_hash);

-- ============================================
-- System Settings
-- ============================================
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(255) UNIQUE NOT NULL,
  value TEXT,
  description TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 插入默认设置
INSERT INTO system_settings (key, value, description) VALUES
  ('maintenance_mode', 'false', '系统维护模式'),
  ('max_users', '1000', '最大用户数'),
  ('trading_enabled', 'true', '交易功能是否启用'),
  ('devnet_mode', 'true', '是否在 Devnet 模式运行')
ON CONFLICT (key) DO NOTHING;

-- ============================================
-- Create Updated Trigger
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trading_configs_updated_at BEFORE UPDATE ON trading_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallet_monitoring_updated_at BEFORE UPDATE ON wallet_monitoring
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Create Views
-- ============================================

-- 用户交易统计视图
CREATE OR REPLACE VIEW user_trade_stats AS
SELECT
  u.id,
  u.username,
  COUNT(t.id) as total_trades,
  SUM(CASE WHEN t.status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_trades,
  SUM(CASE WHEN t.pnl > 0 THEN 1 ELSE 0 END) as winning_trades,
  SUM(t.pnl) as total_pnl,
  AVG(t.pnl) as avg_pnl,
  MAX(t.created_at) as last_trade_time
FROM users u
LEFT JOIN trades t ON u.id = t.user_id
GROUP BY u.id, u.username;

-- 配置性能视图
CREATE OR REPLACE VIEW config_performance AS
SELECT
  tc.id,
  tc.user_id,
  tc.name,
  COUNT(t.id) as total_trades,
  SUM(CASE WHEN t.pnl > 0 THEN 1 ELSE 0 END) as winning_trades,
  ROUND(100.0 * SUM(CASE WHEN t.pnl > 0 THEN 1 ELSE 0 END) / NULLIF(COUNT(t.id), 0), 2) as win_rate,
  SUM(t.pnl) as total_pnl,
  AVG(t.pnl) as avg_pnl
FROM trading_configs tc
LEFT JOIN trades t ON tc.id = t.config_id
GROUP BY tc.id, tc.user_id, tc.name;

-- ============================================
-- Grants (for application user)
-- ============================================
-- 假设应用用户是 'trader_app'
-- GRANT CONNECT ON DATABASE solana_trader TO trader_app;
-- GRANT USAGE ON SCHEMA public TO trader_app;
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO trader_app;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO trader_app;
