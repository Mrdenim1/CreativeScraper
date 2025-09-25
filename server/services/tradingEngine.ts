import { storage } from '../storage';
import { marketDataService } from './marketData';
import { Order, Position, Trade, Portfolio } from '@shared/schema';

export class TradingEngine {
  
  public async processOrder(order: Order): Promise<{ success: boolean; message: string; trades?: Trade[] }> {
    try {
      const user = await storage.getUser(order.userId!);
      if (!user) {
        return { success: false, message: 'User not found' };
      }

      // Get current market price
      const marketData = await storage.getLatestMarketData(order.symbol);
      if (!marketData && order.type === 'MARKET') {
        return { success: false, message: 'Market data not available' };
      }

      const currentPrice = marketData ? parseFloat(marketData.price) : parseFloat(order.price || '0');
      const executionPrice = order.type === 'MARKET' ? currentPrice : parseFloat(order.price || '0');

      // Validate order
      const validation = await this.validateOrder(order, executionPrice);
      if (!validation.valid) {
        return { success: false, message: validation.message };
      }

      // Calculate trade details
      const amount = parseFloat(order.amount);
      const totalValue = amount * executionPrice;
      const fee = totalValue * 0.001; // 0.1% fee

      // Execute the order
      const trades: Trade[] = [];
      
      if (order.type === 'MARKET' || this.shouldExecuteLimitOrder(order, currentPrice)) {
        const trade = await storage.createTrade({
          orderId: order.id,
          userId: order.userId!,
          symbol: order.symbol,
          side: order.side,
          amount: order.amount,
          price: executionPrice.toString(),
          fee: fee.toString(),
        });

        trades.push(trade);

        // Update order status
        await storage.updateOrder(order.id, {
          status: 'FILLED',
          filledAmount: order.amount,
          avgPrice: executionPrice.toString(),
          fee: fee.toString(),
        });

        // Update portfolio
        await this.updatePortfolioAfterTrade(order, trade, fee);

        // Update or create position for leveraged trades
        if (order.leverage && order.leverage > 1) {
          await this.updatePosition(order, trade);
        }

        return { success: true, message: 'Order executed successfully', trades };
      } else {
        // Order remains pending
        return { success: true, message: 'Order placed successfully' };
      }

    } catch (error) {
      console.error('Error processing order:', error);
      return { success: false, message: 'Failed to process order' };
    }
  }

  private async validateOrder(order: Order, executionPrice: number): Promise<{ valid: boolean; message: string }> {
    const [baseAsset, quoteAsset] = order.symbol.split('/');
    
    if (order.side === 'BUY') {
      // Check if user has enough quote asset (USDT)
      const quotePortfolio = await storage.getPortfolioByAsset(order.userId!, quoteAsset);
      if (!quotePortfolio) {
        return { valid: false, message: `No ${quoteAsset} portfolio found` };
      }

      const totalCost = parseFloat(order.amount) * executionPrice * (order.leverage || 1);
      const requiredMargin = order.leverage ? totalCost / order.leverage : totalCost;
      const available = parseFloat(quotePortfolio.availableAmount || '0');

      if (available < requiredMargin) {
        return { valid: false, message: `Insufficient ${quoteAsset} balance` };
      }
    } else {
      // Check if user has enough base asset (BTC, ETH, etc.)
      const basePortfolio = await storage.getPortfolioByAsset(order.userId!, baseAsset);
      if (!basePortfolio) {
        return { valid: false, message: `No ${baseAsset} portfolio found` };
      }

      const available = parseFloat(basePortfolio.availableAmount || '0');
      const required = parseFloat(order.amount);

      if (available < required) {
        return { valid: false, message: `Insufficient ${baseAsset} balance` };
      }
    }

    return { valid: true, message: 'Valid order' };
  }

  private shouldExecuteLimitOrder(order: Order, currentPrice: number): boolean {
    const limitPrice = parseFloat(order.price || '0');
    
    if (order.side === 'BUY') {
      return currentPrice <= limitPrice;
    } else {
      return currentPrice >= limitPrice;
    }
  }

  private async updatePortfolioAfterTrade(order: Order, trade: Trade, fee: number): Promise<void> {
    const [baseAsset, quoteAsset] = order.symbol.split('/');
    const amount = parseFloat(trade.amount);
    const price = parseFloat(trade.price);
    const totalValue = amount * price;

    if (order.side === 'BUY') {
      // Increase base asset, decrease quote asset
      await this.updateAssetBalance(order.userId!, baseAsset, amount, 0);
      await this.updateAssetBalance(order.userId!, quoteAsset, -(totalValue + fee), 0);
    } else {
      // Decrease base asset, increase quote asset
      await this.updateAssetBalance(order.userId!, baseAsset, -amount, 0);
      await this.updateAssetBalance(order.userId!, quoteAsset, totalValue - fee, 0);
    }
  }

  private async updateAssetBalance(userId: string, asset: string, amountChange: number, lockedChange: number = 0): Promise<void> {
    let portfolio = await storage.getPortfolioByAsset(userId, asset);
    
    if (!portfolio) {
      // Create new portfolio for this asset
      portfolio = await storage.createPortfolio({
        userId,
        asset,
        totalAmount: Math.max(0, amountChange).toString(),
        availableAmount: Math.max(0, amountChange).toString(),
        lockedAmount: Math.max(0, lockedChange).toString(),
      });
    } else {
      const newTotal = Math.max(0, parseFloat(portfolio.totalAmount || '0') + amountChange);
      const newAvailable = Math.max(0, parseFloat(portfolio.availableAmount || '0') + amountChange - lockedChange);
      const newLocked = Math.max(0, parseFloat(portfolio.lockedAmount || '0') + lockedChange);

      await storage.updatePortfolio(portfolio.id, {
        totalAmount: newTotal.toString(),
        availableAmount: newAvailable.toString(),
        lockedAmount: newLocked.toString(),
      });
    }
  }

  private async updatePosition(order: Order, trade: Trade): Promise<void> {
    const existingPosition = await storage.getPosition(order.userId!, order.symbol);
    const tradeAmount = parseFloat(trade.amount);
    const tradePrice = parseFloat(trade.price);
    const leverage = order.leverage || 1;

    if (!existingPosition) {
      // Create new position
      const margin = (tradeAmount * tradePrice) / leverage;
      
      await storage.createPosition({
        userId: order.userId!,
        symbol: order.symbol,
        side: order.side === 'BUY' ? 'LONG' : 'SHORT',
        size: trade.amount,
        entryPrice: trade.price,
        leverage,
        margin: margin.toString(),
      });
    } else {
      // Update existing position
      const currentSize = parseFloat(existingPosition.size);
      const currentEntry = parseFloat(existingPosition.entryPrice);
      
      if ((existingPosition.side === 'LONG' && order.side === 'BUY') || 
          (existingPosition.side === 'SHORT' && order.side === 'SELL')) {
        // Increase position
        const newSize = currentSize + tradeAmount;
        const newEntryPrice = ((currentSize * currentEntry) + (tradeAmount * tradePrice)) / newSize;
        
        await storage.updatePosition(existingPosition.id, {
          size: newSize.toString(),
          entryPrice: newEntryPrice.toString(),
        });
      } else {
        // Reduce or close position
        const newSize = Math.abs(currentSize - tradeAmount);
        
        if (newSize === 0) {
          // Close position
          await storage.updatePosition(existingPosition.id, {
            status: 'CLOSED',
            size: '0',
          });
        } else {
          await storage.updatePosition(existingPosition.id, {
            size: newSize.toString(),
          });
        }
      }
    }
  }

  public async calculateUnrealizedPnL(position: Position, currentPrice: number): Promise<number> {
    const size = parseFloat(position.size);
    const entryPrice = parseFloat(position.entryPrice);
    const leverage = position.leverage;

    let pnl = 0;
    if (position.side === 'LONG') {
      pnl = (currentPrice - entryPrice) * size * leverage;
    } else {
      pnl = (entryPrice - currentPrice) * size * leverage;
    }

    return pnl;
  }

  public async updatePositionsPnL(): Promise<void> {
    // This would be called periodically to update unrealized P&L
    const positions = await storage.getPositions('demo-user-id'); // In real app, iterate through all users
    
    for (const position of positions) {
      if (position.status === 'OPEN') {
        const marketData = await storage.getLatestMarketData(position.symbol);
        if (marketData) {
          const currentPrice = parseFloat(marketData.price || '0');
          const unrealizedPnl = await this.calculateUnrealizedPnL(position, currentPrice);
          
          await storage.updatePosition(position.id, {
            unrealizedPnl: unrealizedPnl.toString(),
          });
        }
      }
    }
  }

  public calculateLeverage(margin: number, notional: number): number {
    return notional / margin;
  }

  public calculateMargin(notional: number, leverage: number): number {
    return notional / leverage;
  }

  public calculateLiquidationPrice(position: Position, margin: number): number {
    const entryPrice = parseFloat(position.entryPrice || '0');
    const size = parseFloat(position.size || '0');
    const leverage = position.leverage;

    if (position.side === 'LONG') {
      return entryPrice - (margin / (size * leverage));
    } else {
      return entryPrice + (margin / (size * leverage));
    }
  }
}

export const tradingEngine = new TradingEngine();
