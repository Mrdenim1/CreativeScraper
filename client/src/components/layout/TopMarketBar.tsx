import { useQuery } from '@tanstack/react-query';
import { useMultipleMarketData } from '@/hooks/useMarketData';
import { formatPrice, formatPercentage } from '@/lib/tradingUtils';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const POPULAR_SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT'];

export function TopMarketBar() {
  const { prices } = useMultipleMarketData(POPULAR_SYMBOLS);
  
  // Get portfolio data
  const { data: portfolio } = useQuery({
    queryKey: ['/api/portfolio'],
  });

  const usdtBalance = portfolio?.find((p: any) => p.asset === 'USDT')?.availableAmount || '0';

  return (
    <div className="bg-card border-b border-border p-2 lg:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 overflow-x-auto scrollbar-hide">
          {POPULAR_SYMBOLS.map((symbol, index) => {
            const ticker = prices.get(symbol);
            const isFirst = index === 0;
            
            return (
              <div key={symbol} className={cn("flex items-center space-x-2 min-w-0", !isFirst && "hidden lg:flex")}>
                {!isFirst && <div className="w-px h-6 bg-border" />}
                <div className="flex items-center space-x-2">
                  <span className={cn("font-medium", isFirst && "text-lg")}>
                    {symbol.replace('USDT', '/USDT')}
                  </span>
                  <span className={cn("font-bold text-accent", isFirst && "text-xl")} data-testid={`price-${symbol}`}>
                    {ticker ? `$${formatPrice(ticker.price)}` : '$--.--'}
                  </span>
                  <span className={cn(
                    "text-xs px-2 py-1 rounded",
                    ticker && ticker.change24h >= 0 
                      ? "text-accent bg-accent/10" 
                      : "text-destructive bg-destructive/10"
                  )} data-testid={`change-${symbol}`}>
                    {ticker ? formatPercentage(ticker.change24h) : '-.-%'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="hidden lg:flex items-center space-x-2 text-sm">
            <span className="text-muted-foreground">Balance:</span>
            <span className="font-medium text-accent" data-testid="balance-usdt">
              ${formatPrice(parseFloat(usdtBalance))}
            </span>
          </div>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90" size="sm" data-testid="button-deposit">
            Depositar
          </Button>
        </div>
      </div>
    </div>
  );
}
