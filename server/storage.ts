import { 
  type User, 
  type InsertUser, 
  type Portfolio, 
  type InsertPortfolio,
  type Order, 
  type InsertOrder,
  type Trade,
  type InsertTrade,
  type Position,
  type InsertPosition,
  type Alert,
  type InsertAlert,
  type MarketData
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Portfolio
  getPortfolio(userId: string): Promise<Portfolio[]>;
  getPortfolioByAsset(userId: string, asset: string): Promise<Portfolio | undefined>;
  createPortfolio(portfolio: InsertPortfolio): Promise<Portfolio>;
  updatePortfolio(id: string, updates: Partial<Portfolio>): Promise<Portfolio | undefined>;

  // Orders
  getOrders(userId: string): Promise<Order[]>;
  getOpenOrders(userId: string): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined>;
  cancelOrder(id: string): Promise<boolean>;

  // Trades
  getTrades(userId: string): Promise<Trade[]>;
  getTradesBySymbol(userId: string, symbol: string): Promise<Trade[]>;
  createTrade(trade: InsertTrade): Promise<Trade>;

  // Positions
  getPositions(userId: string): Promise<Position[]>;
  getPosition(userId: string, symbol: string): Promise<Position | undefined>;
  createPosition(position: InsertPosition): Promise<Position>;
  updatePosition(id: string, updates: Partial<Position>): Promise<Position | undefined>;

  // Alerts
  getAlerts(userId: string): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlert(id: string, updates: Partial<Alert>): Promise<Alert | undefined>;
  deleteAlert(id: string): Promise<boolean>;

  // Market Data
  getLatestMarketData(symbol: string): Promise<MarketData | undefined>;
  saveMarketData(data: Omit<MarketData, 'id'>): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private portfolios: Map<string, Portfolio> = new Map();
  private orders: Map<string, Order> = new Map();
  private trades: Map<string, Trade> = new Map();
  private positions: Map<string, Position> = new Map();
  private alerts: Map<string, Alert> = new Map();
  private marketData: Map<string, MarketData> = new Map();

  constructor() {
    // Initialize demo user and portfolio
    this.initializeDemoData();
  }

  private async initializeDemoData() {
    const demoUser: User = {
      id: "demo-user-id",
      username: "demo",
      email: "demo@trader.com",
      password: "demo123",
      createdAt: new Date(),
    };
    this.users.set(demoUser.id, demoUser);

    // Initialize demo portfolio with some assets
    const usdtPortfolio: Portfolio = {
      id: randomUUID(),
      userId: demoUser.id,
      asset: "USDT",
      totalAmount: "10000.00000000",
      availableAmount: "10000.00000000",
      lockedAmount: "0.00000000",
      updatedAt: new Date(),
    };
    this.portfolios.set(usdtPortfolio.id, usdtPortfolio);
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  // Portfolio methods
  async getPortfolio(userId: string): Promise<Portfolio[]> {
    return Array.from(this.portfolios.values()).filter(p => p.userId === userId);
  }

  async getPortfolioByAsset(userId: string, asset: string): Promise<Portfolio | undefined> {
    return Array.from(this.portfolios.values()).find(p => p.userId === userId && p.asset === asset);
  }

  async createPortfolio(insertPortfolio: InsertPortfolio): Promise<Portfolio> {
    const id = randomUUID();
    const portfolio: Portfolio = {
      ...insertPortfolio,
      id,
      userId: insertPortfolio.userId || null,
      totalAmount: insertPortfolio.totalAmount || null,
      availableAmount: insertPortfolio.availableAmount || null,
      lockedAmount: insertPortfolio.lockedAmount || null,
      updatedAt: new Date(),
    };
    this.portfolios.set(id, portfolio);
    return portfolio;
  }

  async updatePortfolio(id: string, updates: Partial<Portfolio>): Promise<Portfolio | undefined> {
    const portfolio = this.portfolios.get(id);
    if (portfolio) {
      const updated = { ...portfolio, ...updates, updatedAt: new Date() };
      this.portfolios.set(id, updated);
      return updated;
    }
    return undefined;
  }

  // Order methods
  async getOrders(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.userId === userId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getOpenOrders(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(order => order.userId === userId && order.status === "PENDING");
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const id = randomUUID();
    const order: Order = {
      ...insertOrder,
      id,
      userId: insertOrder.userId || null,
      price: insertOrder.price || null,
      stopPrice: insertOrder.stopPrice || null,
      status: "PENDING",
      filledAmount: "0.00000000",
      avgPrice: null,
      fee: "0.00000000",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: string, updates: Partial<Order>): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (order) {
      const updated = { ...order, ...updates, updatedAt: new Date() };
      this.orders.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async cancelOrder(id: string): Promise<boolean> {
    const order = this.orders.get(id);
    if (order && order.status === "PENDING") {
      const updated = { ...order, status: "CANCELLED" as const, updatedAt: new Date() };
      this.orders.set(id, updated);
      return true;
    }
    return false;
  }

  // Trade methods
  async getTrades(userId: string): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .filter(trade => trade.userId === userId)
      .sort((a, b) => new Date(b.executedAt!).getTime() - new Date(a.executedAt!).getTime());
  }

  async getTradesBySymbol(userId: string, symbol: string): Promise<Trade[]> {
    return Array.from(this.trades.values())
      .filter(trade => trade.userId === userId && trade.symbol === symbol);
  }

  async createTrade(insertTrade: InsertTrade): Promise<Trade> {
    const id = randomUUID();
    const trade: Trade = {
      ...insertTrade,
      id,
      orderId: insertTrade.orderId || null,
      userId: insertTrade.userId || null,
      fee: insertTrade.fee || null,
      executedAt: new Date(),
    };
    this.trades.set(id, trade);
    return trade;
  }

  // Position methods
  async getPositions(userId: string): Promise<Position[]> {
    return Array.from(this.positions.values())
      .filter(position => position.userId === userId);
  }

  async getPosition(userId: string, symbol: string): Promise<Position | undefined> {
    return Array.from(this.positions.values())
      .find(position => position.userId === userId && position.symbol === symbol && position.status === "OPEN");
  }

  async createPosition(insertPosition: InsertPosition): Promise<Position> {
    const id = randomUUID();
    const position: Position = {
      ...insertPosition,
      id,
      userId: insertPosition.userId || null,
      unrealizedPnl: "0.00000000",
      realizedPnl: "0.00000000",
      status: "OPEN",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.positions.set(id, position);
    return position;
  }

  async updatePosition(id: string, updates: Partial<Position>): Promise<Position | undefined> {
    const position = this.positions.get(id);
    if (position) {
      const updated = { ...position, ...updates, updatedAt: new Date() };
      this.positions.set(id, updated);
      return updated;
    }
    return undefined;
  }

  // Alert methods
  async getAlerts(userId: string): Promise<Alert[]> {
    return Array.from(this.alerts.values())
      .filter(alert => alert.userId === userId);
  }

  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const alert: Alert = {
      ...insertAlert,
      id,
      userId: insertAlert.userId || null,
      message: insertAlert.message || null,
      currentValue: null,
      isActive: true,
      isTriggered: false,
      triggeredAt: null,
      createdAt: new Date(),
    };
    this.alerts.set(id, alert);
    return alert;
  }

  async updateAlert(id: string, updates: Partial<Alert>): Promise<Alert | undefined> {
    const alert = this.alerts.get(id);
    if (alert) {
      const updated = { ...alert, ...updates };
      this.alerts.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async deleteAlert(id: string): Promise<boolean> {
    return this.alerts.delete(id);
  }

  // Market Data methods
  async getLatestMarketData(symbol: string): Promise<MarketData | undefined> {
    return Array.from(this.marketData.values())
      .filter(data => data.symbol === symbol)
      .sort((a, b) => new Date(b.timestamp!).getTime() - new Date(a.timestamp!).getTime())[0];
  }

  async saveMarketData(data: Omit<MarketData, 'id'>): Promise<void> {
    const id = randomUUID();
    const marketDataEntry: MarketData = {
      ...data,
      id,
    };
    this.marketData.set(id, marketDataEntry);
  }
}

export const storage = new MemStorage();
