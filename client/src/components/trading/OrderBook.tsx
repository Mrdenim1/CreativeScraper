import { useQuery } from '@tanstack/react-query';
import { useMarketData } from '@/hooks/useMarketData';
import { formatPrice } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';

interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
}

// Mock order book data generator
function generateOrderBook(currentPrice: number): { bids: OrderBookEntry[], asks: OrderBookEntry[] } {
  const bids: OrderBookEntry[] = [];
  const asks: OrderBookEntry[] = [];
  
  // Generate bids (buy orders) - below current price
  let total = 0;
  for (let i = 0; i < 10; i++) {
    const price = currentPrice - (i + 1) * (Math.random() * 50 + 10);
    const amount = Math.random() * 2 + 0.1;
    total += amount;
    bids.push({ price, amount, total });
  }
  
  // Generate asks (sell orders) - above current price  
  total = 0;
  for (let i = 0; i < 10; i++) {
    const price = currentPrice + (i + 1) * (Math.random() * 50 + 10);
    const amount = Math.random() * 2 + 0.1;
    total += amount;
    asks.unshift({ price, amount, total });
  }
  
  return { bids, asks };
}

export function OrderBook({ symbol = 'BTCUSDT' }: { symbol?: string }) {
  const { currentPrice } = useMarketData(symbol);
  
  const orderBookData = currentPrice ? generateOrderBook(currentPrice.price) : { bids: [], asks: [] };
  const maxTotal = Math.max(
    ...orderBookData.bids.map(b => b.total),
    ...orderBookData.asks.map(a => a.total)
  );

  return (
    <div className="h-full bg-card">
      <div className="p-3 border-b border-border">
        <h3 className="font-medium text-sm">Order Book</h3>
      </div>
      
      <div className="flex text-xs text-muted-foreground px-3 py-2 border-b border-border">
        <div className="flex-1">Price (USDT)</div>
        <div className="w-20 text-right">Amount (BTC)</div>
        <div className="w-20 text-right">Total</div>
      </div>

      <div className="overflow-hidden">
        {/* Asks (Sell Orders) */}
        <div className="space-y-px">
          {orderBookData.asks.map((ask, index) => (
            <div
              key={`ask-${index}`}
              className="relative flex items-center px-3 py-1 text-xs hover:bg-muted/50 cursor-pointer"
              data-testid={`ask-${index}`}
            >
              {/* Background bar */}
              <div 
                className="absolute right-0 top-0 bottom-0 bg-destructive/10"
                style={{ width: `${(ask.total / maxTotal) * 100}%` }}
              />
              
              <div className="flex-1 text-destructive font-mono relative z-10">
                {formatPrice(ask.price)}
              </div>
              <div className="w-20 text-right relative z-10">
                {ask.amount.toFixed(4)}
              </div>
              <div className="w-20 text-right text-muted-foreground relative z-10">
                {ask.total.toFixed(4)}
              </div>
            </div>
          ))}
        </div>

        {/* Current Price */}
        {currentPrice && (
          <div className="px-3 py-2 bg-muted/30 border-y border-border">
            <div className="flex items-center justify-center space-x-2">
              <span className="text-lg font-mono font-bold text-accent" data-testid="current-price">
                {formatPrice(currentPrice.price)}
              </span>
              <span className={cn(
                "text-xs",
                currentPrice.change24h >= 0 ? "text-accent" : "text-destructive"
              )}>
                {currentPrice.change24h >= 0 ? '+' : ''}{currentPrice.change24h.toFixed(2)}%
              </span>
            </div>
          </div>
        )}

        {/* Bids (Buy Orders) */}
        <div className="space-y-px">
          {orderBookData.bids.map((bid, index) => (
            <div
              key={`bid-${index}`}
              className="relative flex items-center px-3 py-1 text-xs hover:bg-muted/50 cursor-pointer"
              data-testid={`bid-${index}`}
            >
              {/* Background bar */}
              <div 
                className="absolute right-0 top-0 bottom-0 bg-accent/10"
                style={{ width: `${(bid.total / maxTotal) * 100}%` }}
              />
              
              <div className="flex-1 text-accent font-mono relative z-10">
                {formatPrice(bid.price)}
              </div>
              <div className="w-20 text-right relative z-10">
                {bid.amount.toFixed(4)}
              </div>
              <div className="w-20 text-right text-muted-foreground relative z-10">
                {bid.total.toFixed(4)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
