import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { marketDataService } from "./services/marketData";
import { tradingEngine } from "./services/tradingEngine";
import { insertOrderSchema, insertAlertSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time data
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection');
    
    // Add client to market data subscribers
    marketDataService.addSubscriber(ws);

    ws.on('message', async (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'subscribe':
            // Handle subscription requests
            break;
          case 'unsubscribe':
            // Handle unsubscription requests
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      marketDataService.removeSubscriber(ws);
    });
  });

  // REST API Routes

  // Get user portfolio
  app.get('/api/portfolio', async (req, res) => {
    try {
      const userId = 'demo-user-id'; // In real app, get from session/auth
      const portfolio = await storage.getPortfolio(userId);
      res.json(portfolio);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch portfolio' });
    }
  });

  // Get market data
  app.get('/api/market/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const marketData = await storage.getLatestMarketData(symbol.toUpperCase());
      
      if (!marketData) {
        return res.status(404).json({ error: 'Market data not found' });
      }
      
      res.json(marketData);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch market data' });
    }
  });

  // Get historical candlestick data
  app.get('/api/market/:symbol/history', async (req, res) => {
    try {
      const { symbol } = req.params;
      const { interval = '1m', limit = '100' } = req.query;
      
      const data = await marketDataService.getHistoricalData(
        symbol, 
        interval as string, 
        parseInt(limit as string)
      );
      
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch historical data' });
    }
  });

  // Create order
  app.post('/api/orders', async (req, res) => {
    try {
      const userId = 'demo-user-id'; // In real app, get from session/auth
      const orderData = insertOrderSchema.parse({ ...req.body, userId });
      
      const order = await storage.createOrder(orderData);
      const result = await tradingEngine.processOrder(order);
      
      res.json({ order, ...result });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid order data', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to create order' });
    }
  });

  // Get orders
  app.get('/api/orders', async (req, res) => {
    try {
      const userId = 'demo-user-id';
      const { status } = req.query;
      
      let orders;
      if (status === 'open') {
        orders = await storage.getOpenOrders(userId);
      } else {
        orders = await storage.getOrders(userId);
      }
      
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  // Cancel order
  app.delete('/api/orders/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.cancelOrder(id);
      
      if (success) {
        res.json({ message: 'Order cancelled successfully' });
      } else {
        res.status(404).json({ error: 'Order not found or cannot be cancelled' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to cancel order' });
    }
  });

  // Get trades
  app.get('/api/trades', async (req, res) => {
    try {
      const userId = 'demo-user-id';
      const { symbol } = req.query;
      
      let trades;
      if (symbol) {
        trades = await storage.getTradesBySymbol(userId, symbol as string);
      } else {
        trades = await storage.getTrades(userId);
      }
      
      res.json(trades);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch trades' });
    }
  });

  // Get positions
  app.get('/api/positions', async (req, res) => {
    try {
      const userId = 'demo-user-id';
      const positions = await storage.getPositions(userId);
      res.json(positions);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch positions' });
    }
  });

  // Create alert
  app.post('/api/alerts', async (req, res) => {
    try {
      const userId = 'demo-user-id';
      const alertData = insertAlertSchema.parse({ ...req.body, userId });
      
      const alert = await storage.createAlert(alertData);
      res.json(alert);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid alert data', details: error.errors });
      }
      res.status(500).json({ error: 'Failed to create alert' });
    }
  });

  // Get alerts
  app.get('/api/alerts', async (req, res) => {
    try {
      const userId = 'demo-user-id';
      const alerts = await storage.getAlerts(userId);
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch alerts' });
    }
  });

  // Delete alert
  app.delete('/api/alerts/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteAlert(id);
      
      if (success) {
        res.json({ message: 'Alert deleted successfully' });
      } else {
        res.status(404).json({ error: 'Alert not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete alert' });
    }
  });

  // Start background processes
  setInterval(() => {
    tradingEngine.updatePositionsPnL();
  }, 30000); // Update P&L every 30 seconds

  return httpServer;
}
