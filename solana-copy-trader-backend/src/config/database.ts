/**
 * 数据库 Schema 定义
 * 使用 Drizzle ORM 定义数据库表结构
 */

import { pgTable, text, numeric, integer, boolean, timestamp, uuid, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============ 用户表 ============
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  walletAddress: text('wallet_address').unique().notNull(),
  encryptedPrivateKey: text('encrypted_private_key'), // 可选，用于后端存储私钥
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  emailIdx: index('users_email_idx').on(table.email),
  walletIdx: index('users_wallet_idx').on(table.walletAddress),
}));

// ============ 机器人配置表 ============
export const botConfigs = pgTable('bot_configs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  targetWallet: text('target_wallet').notNull(),
  copyRatio: numeric('copy_ratio', { precision: 5, scale: 4 }).notNull(), // 0.0001 - 9.9999
  maxTradeAmount: numeric('max_trade_amount', { precision: 20, scale: 9 }).notNull(),
  minTradeAmount: numeric('min_trade_amount', { precision: 20, scale: 9 }).notNull(),
  slippageBps: integer('slippage_bps').notNull(), // 基点
  priorityFee: integer('priority_fee').notNull(), // lamports
  stopLoss: numeric('stop_loss', { precision: 5, scale: 2 }).notNull(),
  takeProfit: numeric('take_profit', { precision: 5, scale: 2 }).notNull(),
  isStopLossEnabled: boolean('is_stop_loss_enabled').default(true),
  isTakeProfitEnabled: boolean('is_take_profit_enabled').default(true),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdx: index('bot_configs_user_idx').on(table.userId),
  targetWalletIdx: index('bot_configs_target_wallet_idx').on(table.targetWallet),
}));

// ============ 用户交易表 ============
export const trades = pgTable('trades', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  configId: uuid('config_id').notNull().references(() => botConfigs.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['BUY', 'SELL'] }).notNull(),
  tokenMint: text('token_mint').notNull(),
  tokenSymbol: text('token_symbol').notNull(),
  inputAmount: numeric('input_amount', { precision: 20, scale: 9 }).notNull(),
  outputAmount: numeric('output_amount', { precision: 20, scale: 9 }).notNull(),
  inputToken: text('input_token').notNull(), // SOL
  outputToken: text('output_token').notNull(),
  price: numeric('price', { precision: 30, scale: 18 }).notNull(),
  signature: text('signature').unique().notNull(),
  dex: text('dex').notNull(), // Jupiter, Raydium 等
  status: text('status', { enum: ['pending', 'success', 'failed'] }).notNull(),
  error: text('error'),
  timestamp: timestamp('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userIdx: index('trades_user_idx').on(table.userId),
  configIdx: index('trades_config_idx').on(table.configId),
  signatureIdx: index('trades_signature_idx').on(table.signature),
  timestampIdx: index('trades_timestamp_idx').on(table.timestamp),
}));

// ============ 目标钱包交易表 ============
export const targetWalletTrades = pgTable('target_wallet_trades', {
  id: uuid('id').primaryKey().defaultRandom(),
  configId: uuid('config_id').notNull().references(() => botConfigs.id, { onDelete: 'cascade' }),
  type: text('type', { enum: ['BUY', 'SELL'] }).notNull(),
  tokenMint: text('token_mint').notNull(),
  tokenSymbol: text('token_symbol').notNull(),
  inputAmount: numeric('input_amount', { precision: 20, scale: 9 }).notNull(),
  outputAmount: numeric('output_amount', { precision: 20, scale: 9 }).notNull(),
  signature: text('signature').unique().notNull(),
  dex: text('dex').notNull(),
  timestamp: timestamp('timestamp').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  configIdx: index('target_trades_config_idx').on(table.configId),
  signatureIdx: index('target_trades_signature_idx').on(table.signature),
  timestampIdx: index('target_trades_timestamp_idx').on(table.timestamp),
}));

// ============ PnL 记录表 ============
export const pnlRecords = pgTable('pnl_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  configId: uuid('config_id').notNull().references(() => botConfigs.id, { onDelete: 'cascade' }),
  totalPnL: numeric('total_pnl', { precision: 20, scale: 9 }).notNull(),
  totalPnLPercent: numeric('total_pnl_percent', { precision: 8, scale: 4 }).notNull(),
  winRate: numeric('win_rate', { precision: 5, scale: 2 }).notNull(),
  totalTrades: integer('total_trades').notNull(),
  winningTrades: integer('winning_trades').notNull(),
  losingTrades: integer('losing_trades').notNull(),
  bestTrade: numeric('best_trade', { precision: 20, scale: 9 }).notNull(),
  worstTrade: numeric('worst_trade', { precision: 20, scale: 9 }).notNull(),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
}, (table) => ({
  userIdx: index('pnl_records_user_idx').on(table.userId),
  configIdx: index('pnl_records_config_idx').on(table.configId),
  timestampIdx: index('pnl_records_timestamp_idx').on(table.timestamp),
}));

// ============ 关系定义 ============
export const usersRelations = relations(users, ({ many }) => ({
  botConfigs: many(botConfigs),
  trades: many(trades),
  pnlRecords: many(pnlRecords),
}));

export const botConfigsRelations = relations(botConfigs, ({ one, many }) => ({
  user: one(users, { fields: [botConfigs.userId], references: [users.id] }),
  trades: many(trades),
  targetWalletTrades: many(targetWalletTrades),
  pnlRecords: many(pnlRecords),
}));

export const tradesRelations = relations(trades, ({ one }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  config: one(botConfigs, { fields: [trades.configId], references: [botConfigs.id] }),
}));

export const targetWalletTradesRelations = relations(targetWalletTrades, ({ one }) => ({
  config: one(botConfigs, { fields: [targetWalletTrades.configId], references: [botConfigs.id] }),
}));

export const pnlRecordsRelations = relations(pnlRecords, ({ one }) => ({
  user: one(users, { fields: [pnlRecords.userId], references: [users.id] }),
  config: one(botConfigs, { fields: [pnlRecords.configId], references: [botConfigs.id] }),
}));
