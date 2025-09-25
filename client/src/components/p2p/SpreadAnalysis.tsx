import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatPrice, formatPercentage } from '@/lib/tradingUtils';
import { TrendingUp, TrendingDown, ArrowLeftRight, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mock spread analysis data
const generateSpreadData = () => {
  const pairs = [
    { crypto: 'USDT', fiat: 'USD', marketPrice: 1.00 },
    { crypto: 'BTC', fiat: 'USD', marketPrice: 67234.50 },
    { crypto: 'ETH', fiat: 'USD', marketPrice: 2456.78 },
    { crypto: 'USDT', fiat: 'EUR', marketPrice: 0.92 },
    { crypto: 'BTC', fiat: 'EUR', marketPrice: 61876.35 },
  ];

  return pairs.map(pair => {
    const buySpread = (Math.random() * 4 + 1); // 1-5%
    const sellSpread = (Math.random() * 4 + 1); // 1-5%
    
    const bestBuyPrice = pair.marketPrice * (1 - buySpread / 100);
    const bestSellPrice = pair.marketPrice * (1 + sellSpread / 100);
    const avgBuyPrice = pair.marketPrice * (1 - (buySpread + 1) / 100);
    const avgSellPrice = pair.marketPrice * (1 + (sellSpread + 1) / 100);

    return {
      ...pair,
      bestBuyPrice,
      bestSellPrice,
      avgBuyPrice,
      avgSellPrice,
      buySpread: -buySpread,
      sellSpread: sellSpread,
      arbitrageOpportunity: (bestSellPrice - bestBuyPrice) / bestBuyPrice * 100,
      volume24h: Math.random() * 1000000 + 100000,
    };
  });
};

export function SpreadAnalysis() {
  const spreadData = useMemo(() => generateSpreadData(), []);

  const topArbitrageOpportunity = spreadData.reduce((prev, current) => 
    current.arbitrageOpportunity > prev.arbitrageOpportunity ? current : prev
  );

  const stats = [
    {
      title: 'Best Arbitrage',
      value: `${topArbitrageOpportunity.crypto}/${topArbitrageOpportunity.fiat}`,
      subtitle: formatPercentage(topArbitrageOpportunity.arbitrageOpportunity),
      icon: TrendingUp,
      color: 'text-accent',
    },
    {
      title: 'Avg Spread',
      value: formatPercentage(spreadData.reduce((sum, item) => sum + Math.abs(item.buySpread) + item.sellSpread, 0) / (spreadData.length * 2)),
      icon: ArrowLeftRight,
      color: 'text-muted-foreground',
    },
    {
      title: 'Total Volume',
      value: `$${formatPrice(spreadData.reduce((sum, item) => sum + item.volume24h, 0))}`,
      subtitle: '24h P2P Volume',
      icon: DollarSign,
      color: 'text-muted-foreground',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className={cn("text-xl font-bold", stat.color)} data-testid={`stat-${index}`}>
                      {stat.value}
                    </p>
                    {stat.subtitle && (
                      <p className="text-xs text-muted-foreground">{stat.subtitle}</p>
                    )}
                  </div>
                  <Icon className={cn("h-8 w-8", stat.color)} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Spread Analysis Table */}
      <Card>
        <CardHeader>
          <CardTitle>Spread Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {spreadData.map((item, index) => (
              <div 
                key={`${item.crypto}-${item.fiat}`}
                className="p-4 border border-border rounded-lg hover:bg-muted/30 transition-colors"
                data-testid={`spread-${index}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="font-bold text-lg">
                      {item.crypto}/{item.fiat}
                    </div>
                    <Badge variant="outline">
                      Market: {formatPrice(item.marketPrice)} {item.fiat}
                    </Badge>
                  </div>
                  <Badge 
                    className={cn(
                      item.arbitrageOpportunity > 2 
                        ? 'bg-accent/10 text-accent border-accent' 
                        : 'bg-muted'
                    )}
                  >
                    {formatPercentage(item.arbitrageOpportunity)} opportunity
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Buy Side */}
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-accent">Buy Orders (You Sell)</div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Best Price:</span>
                        <span className="font-mono">{formatPrice(item.bestBuyPrice)} {item.fiat}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Avg Price:</span>
                        <span className="font-mono">{formatPrice(item.avgBuyPrice)} {item.fiat}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Spread:</span>
                        <span className={cn("font-mono", item.buySpread < 0 ? 'text-destructive' : 'text-accent')}>
                          {formatPercentage(item.buySpread)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sell Side */}
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-destructive">Sell Orders (You Buy)</div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Best Price:</span>
                        <span className="font-mono">{formatPrice(item.bestSellPrice)} {item.fiat}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Avg Price:</span>
                        <span className="font-mono">{formatPrice(item.avgSellPrice)} {item.fiat}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Spread:</span>
                        <span className={cn("font-mono", item.sellSpread > 0 ? 'text-destructive' : 'text-accent')}>
                          +{formatPercentage(item.sellSpread)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-border">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>24h Volume: ${formatPrice(item.volume24h)}</span>
                    <span>
                      Potential Profit: {formatPrice((item.bestSellPrice - item.bestBuyPrice))} {item.fiat}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
