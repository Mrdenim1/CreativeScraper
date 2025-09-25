import { useQuery } from '@tanstack/react-query';
import { useMultipleMarketData } from '@/hooks/useMarketData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice, formatPercentage, calculatePnL, getPnLColor } from '@/lib/tradingUtils';
import { TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PortfolioSummary() {
  const { data: portfolio = [] } = useQuery({
    queryKey: ['/api/portfolio'],
  });

  const { data: positions = [] } = useQuery({
    queryKey: ['/api/positions'],
  });

  const symbols = positions.map((p: any) => p.symbol);
  const { prices } = useMultipleMarketData(symbols);

  // Calculate total portfolio value
  const totalValue = portfolio.reduce((sum: number, asset: any) => {
    if (asset.asset === 'USDT') {
      return sum + parseFloat(asset.totalAmount);
    }
    
    const symbol = `${asset.asset}USDT`;
    const price = prices.get(symbol);
    if (price) {
      return sum + (parseFloat(asset.totalAmount) * price.price);
    }
    return sum;
  }, 0);

  // Calculate total P&L from positions
  const totalPnL = positions.reduce((sum: number, position: any) => {
    return sum + parseFloat(position.unrealizedPnl || '0') + parseFloat(position.realizedPnl || '0');
  }, 0);

  const totalPnLPercentage = totalValue > 0 ? (totalPnL / (totalValue - totalPnL)) * 100 : 0;

  // Calculate daily change (mock calculation for demo)
  const dailyChange = totalValue * (Math.random() * 0.1 - 0.05); // Random between -5% and +5%
  const dailyChangePercentage = totalValue > 0 ? (dailyChange / totalValue) * 100 : 0;

  const stats = [
    {
      title: 'Total Balance',
      value: `$${formatPrice(totalValue)}`,
      change: dailyChange,
      changePercentage: dailyChangePercentage,
      icon: DollarSign,
    },
    {
      title: 'Unrealized P&L',
      value: `$${formatPrice(Math.abs(totalPnL))}`,
      change: totalPnL,
      changePercentage: totalPnLPercentage,
      icon: totalPnL >= 0 ? TrendingUp : TrendingDown,
    },
    {
      title: 'Active Positions',
      value: positions.filter((p: any) => p.status === 'OPEN').length.toString(),
      icon: Target,
    },
    {
      title: 'Available Balance',
      value: `$${formatPrice(parseFloat(portfolio.find((p: any) => p.asset === 'USDT')?.availableAmount || '0'))}`,
      icon: DollarSign,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const hasChange = stat.change !== undefined;
        const isPositive = hasChange && stat.change >= 0;
        
        return (
          <Card key={index} data-testid={`portfolio-stat-${index}`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <Icon className={cn(
                "h-4 w-4",
                hasChange 
                  ? isPositive 
                    ? "text-accent" 
                    : "text-destructive"
                  : "text-muted-foreground"
              )} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid={`stat-value-${index}`}>
                {stat.value}
              </div>
              {hasChange && (
                <div className={cn(
                  "text-xs flex items-center mt-1",
                  getPnLColor(stat.change)
                )} data-testid={`stat-change-${index}`}>
                  {isPositive ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <TrendingDown className="h-3 w-3 mr-1" />
                  )}
                  {formatPercentage(stat.changePercentage)} ({formatPrice(Math.abs(stat.change))})
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
