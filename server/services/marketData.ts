import WebSocket from 'ws';
import { storage } from '../storage';

export interface CandlestickData {
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: number;
}

export interface TickerData {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
}

export class MarketDataService {
  private cryptoWs: WebSocket | null = null;
  private subscribers: Set<WebSocket> = new Set();
  private reconnectInterval: number = 5000;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private dataUpdateTimer: NodeJS.Timeout | null = null;
  private priceSimulator: NodeJS.Timeout | null = null;

  constructor() {
    this.connectToCryptoAPI();
    this.startPriceSimulation();
    this.fetchInitialData();
  }

  private connectToCryptoAPI() {
    try {
      // Using Coinbase Pro WebSocket (more reliable and open)
      const wsUrl = 'wss://ws-feed.exchange.coinbase.com';
      this.cryptoWs = new WebSocket(wsUrl);

      this.cryptoWs.on('open', () => {
        console.log('Connected to Coinbase WebSocket');
        
        // Subscribe to ticker data for major pairs
        const subscribeMessage = {
          type: 'subscribe',
          product_ids: ['BTC-USD', 'ETH-USD', 'BNB-USD', 'ADA-USD', 'SOL-USD'],
          channels: ['ticker']
        };
        
        this.cryptoWs?.send(JSON.stringify(subscribeMessage));
        
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      });

      this.cryptoWs.on('message', (data: Buffer) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleCoinbaseMessage(message);
        } catch (error) {
          console.error('Error parsing Coinbase message:', error);
        }
      });

      this.cryptoWs.on('close', () => {
        console.log('Coinbase WebSocket connection closed');
        this.scheduleReconnect();
      });

      this.cryptoWs.on('error', (error) => {
        console.error('Coinbase WebSocket error:', error);
        this.scheduleReconnect();
      });

    } catch (error) {
      console.error('Failed to connect to Coinbase:', error);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    
    this.reconnectTimer = setTimeout(() => {
      console.log('Attempting to reconnect to Coinbase...');
      this.connectToCryptoAPI();
    }, this.reconnectInterval);
  }

  private async handleCoinbaseMessage(message: any) {
    if (message.type === 'ticker' && message.product_id) {
      // Convert Coinbase symbols to our format (BTC-USD -> BTCUSDT)
      const symbol = message.product_id.replace('-USD', 'USDT').replace('-', '');
      
      const tickerData: TickerData = {
        symbol: symbol,
        price: parseFloat(message.price || message.best_bid || 0),
        change24h: parseFloat(message.open_24h) ? 
          ((parseFloat(message.price) - parseFloat(message.open_24h)) / parseFloat(message.open_24h)) * 100 : 0,
        volume24h: parseFloat(message.volume_24h || 0),
        high24h: parseFloat(message.high_24h || message.price || 0),
        low24h: parseFloat(message.low_24h || message.price || 0),
      };

      // Save to storage
      await storage.saveMarketData({
        symbol: tickerData.symbol,
        price: tickerData.price.toString(),
        volume24h: tickerData.volume24h.toString(),
        change24h: tickerData.change24h.toString(),
        high24h: tickerData.high24h.toString(),
        low24h: tickerData.low24h.toString(),
        timestamp: new Date(),
      });

      // Broadcast to clients
      this.broadcast({
        type: 'ticker',
        data: tickerData
      });
    }
  }

  // Simulate real-time price movements for better demo experience
  private startPriceSimulation() {
    const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'];
    const basePrices = { 
      BTCUSDT: 67234.50, 
      ETHUSDT: 2456.78, 
      BNBUSDT: 620.45, 
      ADAUSDT: 0.85, 
      SOLUSDT: 145.23 
    };

    this.priceSimulator = setInterval(async () => {
      for (const symbol of symbols) {
        const basePrice = basePrices[symbol as keyof typeof basePrices];
        const volatility = 0.002; // 0.2% volatility
        const change = (Math.random() - 0.5) * 2 * volatility;
        const newPrice = basePrice * (1 + change);
        
        // Update base price for next iteration (drift)
        basePrices[symbol as keyof typeof basePrices] = newPrice;
        
        const change24h = (Math.random() - 0.5) * 10; // Random 24h change
        
        const tickerData: TickerData = {
          symbol,
          price: newPrice,
          change24h,
          volume24h: Math.random() * 1000000 + 500000,
          high24h: newPrice * (1 + Math.random() * 0.05),
          low24h: newPrice * (1 - Math.random() * 0.05),
        };

        // Save to storage
        await storage.saveMarketData({
          symbol: tickerData.symbol,
          price: tickerData.price.toString(),
          volume24h: tickerData.volume24h.toString(),
          change24h: tickerData.change24h.toString(),
          high24h: tickerData.high24h.toString(),
          low24h: tickerData.low24h.toString(),
          timestamp: new Date(),
        });

        // Broadcast to clients
        this.broadcast({
          type: 'ticker',
          data: tickerData
        });

        // Generate candlestick data
        const candlestickData: CandlestickData = {
          symbol,
          open: newPrice * 0.999,
          high: newPrice * 1.001,
          low: newPrice * 0.998,
          close: newPrice,
          volume: Math.random() * 100 + 10,
          timestamp: Date.now(),
        };

        this.broadcast({
          type: 'candlestick',
          data: candlestickData
        });
      }
    }, 2000); // Update every 2 seconds for realistic feel
  }

  private async fetchInitialData() {
    // Fetch initial data from CoinGecko API as fallback
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,binancecoin,cardano,solana&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true');
      const data = await response.json();
      
      const symbolMap: { [key: string]: string } = {
        'bitcoin': 'BTCUSDT',
        'ethereum': 'ETHUSDT', 
        'binancecoin': 'BNBUSDT',
        'cardano': 'ADAUSDT',
        'solana': 'SOLUSDT'
      };

      for (const [coinId, symbol] of Object.entries(symbolMap)) {
        const coinData = data[coinId];
        if (coinData) {
          const tickerData: TickerData = {
            symbol,
            price: coinData.usd,
            change24h: coinData.usd_24h_change || 0,
            volume24h: coinData.usd_24h_vol || 0,
            high24h: coinData.usd * 1.05,
            low24h: coinData.usd * 0.95,
          };

          await storage.saveMarketData({
            symbol: tickerData.symbol,
            price: tickerData.price.toString(),
            volume24h: tickerData.volume24h.toString(),
            change24h: tickerData.change24h.toString(),
            high24h: tickerData.high24h.toString(),
            low24h: tickerData.low24h.toString(),
            timestamp: new Date(),
          });
        }
      }
      
      console.log('Initial market data fetched successfully');
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
    }
  }

  public addSubscriber(ws: WebSocket) {
    this.subscribers.add(ws);
    
    ws.on('close', () => {
      this.subscribers.delete(ws);
    });

    ws.on('error', () => {
      this.subscribers.delete(ws);
    });
  }

  public removeSubscriber(ws: WebSocket) {
    this.subscribers.delete(ws);
  }

  private broadcast(message: any) {
    const messageStr = JSON.stringify(message);
    this.subscribers.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(messageStr);
      }
    });
  }

  public async getHistoricalData(symbol: string, interval: string = '1m', limit: number = 100): Promise<CandlestickData[]> {
    try {
      // Generate realistic historical candlestick data
      const data: CandlestickData[] = [];
      const now = Date.now();
      const intervalMs = interval === '1m' ? 60000 : 3600000; // 1 min or 1 hour
      
      // Get current price as starting point
      const currentData = await storage.getLatestMarketData(symbol);
      const basePrice = currentData ? parseFloat(currentData.price) : 67234.50;
      
      for (let i = limit; i > 0; i--) {
        const timestamp = now - (i * intervalMs);
        const volatility = 0.01; // 1% volatility
        const change = (Math.random() - 0.5) * 2 * volatility;
        const price = basePrice * (1 + change * i / limit); // Slight trend
        
        const open = price * (1 + (Math.random() - 0.5) * 0.002);
        const close = price * (1 + (Math.random() - 0.5) * 0.002);
        const high = Math.max(open, close) * (1 + Math.random() * 0.01);
        const low = Math.min(open, close) * (1 - Math.random() * 0.01);
        
        data.push({
          symbol: symbol.toUpperCase(),
          open,
          high,
          low,
          close,
          volume: Math.random() * 100 + 10,
          timestamp,
        });
      }
      
      return data;
    } catch (error) {
      console.error(`Failed to generate historical data for ${symbol}:`, error);
      return [];
    }
  }

  public disconnect() {
    if (this.cryptoWs) {
      this.cryptoWs.close();
      this.cryptoWs = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.dataUpdateTimer) {
      clearTimeout(this.dataUpdateTimer);
      this.dataUpdateTimer = null;
    }
    if (this.priceSimulator) {
      clearInterval(this.priceSimulator);
      this.priceSimulator = null;
    }
  }
}

export const marketDataService = new MarketDataService();
