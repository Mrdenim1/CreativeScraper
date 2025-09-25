import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const portfolios = pgTable("portfolios", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  asset: text("asset").notNull(), // BTC, ETH, USDT, etc.
  totalAmount: decimal("total_amount", { precision: 20, scale: 8 }).default("0"),
  availableAmount: decimal("available_amount", { precision: 20, scale: 8 }).default("0"),
  lockedAmount: decimal("locked_amount", { precision: 20, scale: 8 }).default("0"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  symbol: text("symbol").notNull(), // BTC/USDT, ETH/USDT, etc.
  side: text("side").notNull(), // BUY, SELL
  type: text("type").notNull(), // MARKET, LIMIT, STOP_LOSS, TAKE_PROFIT
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  price: decimal("price", { precision: 20, scale: 8 }),
  stopPrice: decimal("stop_price", { precision: 20, scale: 8 }),
  leverage: integer("leverage").default(1),
  status: text("status").notNull().default("PENDING"), // PENDING, FILLED, PARTIALLY_FILLED, CANCELLED
  filledAmount: decimal("filled_amount", { precision: 20, scale: 8 }).default("0"),
  avgPrice: decimal("avg_price", { precision: 20, scale: 8 }),
  fee: decimal("fee", { precision: 20, scale: 8 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const trades = pgTable("trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").references(() => orders.id),
  userId: varchar("user_id").references(() => users.id),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  price: decimal("price", { precision: 20, scale: 8 }).notNull(),
  fee: decimal("fee", { precision: 20, scale: 8 }).default("0"),
  executedAt: timestamp("executed_at").defaultNow(),
});

export const positions = pgTable("positions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(), // LONG, SHORT
  size: decimal("size", { precision: 20, scale: 8 }).notNull(),
  entryPrice: decimal("entry_price", { precision: 20, scale: 8 }).notNull(),
  leverage: integer("leverage").notNull(),
  margin: decimal("margin", { precision: 20, scale: 8 }).notNull(),
  unrealizedPnl: decimal("unrealized_pnl", { precision: 20, scale: 8 }).default("0"),
  realizedPnl: decimal("realized_pnl", { precision: 20, scale: 8 }).default("0"),
  status: text("status").notNull().default("OPEN"), // OPEN, CLOSED
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  symbol: text("symbol").notNull(),
  condition: text("condition").notNull(), // ABOVE, BELOW, CHANGE_PERCENT
  targetValue: decimal("target_value", { precision: 20, scale: 8 }).notNull(),
  currentValue: decimal("current_value", { precision: 20, scale: 8 }),
  isActive: boolean("is_active").default(true),
  isTriggered: boolean("is_triggered").default(false),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow(),
  triggeredAt: timestamp("triggered_at"),
});

export const marketData = pgTable("market_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(),
  price: decimal("price", { precision: 20, scale: 8 }).notNull(),
  volume24h: decimal("volume_24h", { precision: 20, scale: 8 }),
  change24h: decimal("change_24h", { precision: 10, scale: 4 }),
  high24h: decimal("high_24h", { precision: 20, scale: 8 }),
  low24h: decimal("low_24h", { precision: 20, scale: 8 }),
  timestamp: timestamp("timestamp").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertPortfolioSchema = createInsertSchema(portfolios).omit({
  id: true,
  updatedAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  filledAmount: true,
  avgPrice: true,
  fee: true,
}).extend({
  leverage: z.number().min(1).max(20).default(1),
  type: z.enum(["MARKET", "LIMIT", "STOP_LOSS", "TAKE_PROFIT"]),
  side: z.enum(["BUY", "SELL"]),
});

export const insertTradeSchema = createInsertSchema(trades).omit({
  id: true,
  executedAt: true,
});

export const insertPositionSchema = createInsertSchema(positions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  unrealizedPnl: true,
  realizedPnl: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
  triggeredAt: true,
  currentValue: true,
  isTriggered: true,
}).extend({
  condition: z.enum(["ABOVE", "BELOW", "CHANGE_PERCENT"]),
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Portfolio = typeof portfolios.$inferSelect;
export type InsertPortfolio = z.infer<typeof insertPortfolioSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type Trade = typeof trades.$inferSelect;
export type InsertTrade = z.infer<typeof insertTradeSchema>;

export type Position = typeof positions.$inferSelect;
export type InsertPosition = z.infer<typeof insertPositionSchema>;

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

export type MarketData = typeof marketData.$inferSelect;
