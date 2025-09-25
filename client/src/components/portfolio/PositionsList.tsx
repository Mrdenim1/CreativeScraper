import { useQuery } from '@tanstack/react-query';
import { useMultipleMarketData } from '@/hooks/useMarketData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatPrice, formatPercentage, calculatePnL, calculatePnLPercentage, getPnLColor } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, X } from 'lucide-react';

export function PositionsList() {
  const { data: positions = [], isLoading } = useQuery({
    queryKey: ['/api/positions'],
  });

  const openPositions = positions.filter((p: any) => p.status === 'OPEN');
  const symbols = openPositions.map((p: any) => p.symbol);
  const { prices } = useMultipleMarketData(symbols);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Active Positions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading positions...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const enrichedPositions = openPositions.map((position: any) => {
    const ticker = prices.get(position.symbol);
    const currentPrice = ticker?.price || parseFloat(position.entryPrice);
    const entryPrice = parseFloat(position.entryPrice);
    const size = parseFloat(position.size);
    const leverage = position.leverage;
    
    const unrealizedPnL = calculatePnL(
      entryPrice,
      currentPrice,
      size,
      position.side,
      leverage
    );
    
    const pnlPercentage = calculatePnLPercentage(
      entryPrice,
      currentPrice,
      position.side,
      leverage
    );

    const notionalValue = size * currentPrice;
    const margin = parseFloat(position.margin);

    return {
      ...position,
      currentPrice,
      unrealizedPnL,
      pnlPercentage,
      notionalValue,
      margin,
    };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Active Positions
          <Badge variant="outline">{openPositions.length} open</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {enrichedPositions.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No active positions</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Symbol</TableHead>
                <TableHead>Side</TableHead>
                <TableHead className="text-right">Size</TableHead>
                <TableHead className="text-right">Entry Price</TableHead>
                <TableHead className="text-right">Mark Price</TableHead>
                <TableHead className="text-right">PnL</TableHead>
                <TableHead className="text-right">Margin</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrichedPositions.map((position: any) => (
                <TableRow 
                  key={position.id}
                  className="hover:bg-muted/50"
                  data-testid={`position-${position.id}`}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center space-x-2">
                      <span>{position.symbol.replace(/([A-Z]+)([A-Z]+)/, '$1/$2')}</span>
                      <Badge variant="outline" className="text-xs">
                        {position.leverage}x
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant="outline"
                      className={cn(
                        position.side === 'LONG' ? 'text-accent border-accent' : 'text-destructive border-destructive'
                      )}
                    >
                      {position.side}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {parseFloat(position.size).toFixed(6)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${formatPrice(parseFloat(position.entryPrice))}
                  </TableCell>
                  <TableCell className="text-right font-mono" data-testid={`mark-price-${position.id}`}>
                    ${formatPrice(position.currentPrice)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="space-y-1">
                      <div className={cn(
                        "font-mono font-medium",
                        getPnLColor(position.unrealizedPnL)
                      )} data-testid={`pnl-${position.id}`}>
                        {position.unrealizedPnL >= 0 ? '+' : ''}${formatPrice(Math.abs(position.unrealizedPnL))}
                      </div>
                      <div className={cn(
                        "text-xs",
                        getPnLColor(position.unrealizedPnL)
                      )}>
                        {formatPercentage(position.pnlPercentage)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    ${formatPrice(position.margin)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-destructive hover:bg-destructive/10"
                      data-testid={`close-position-${position.id}`}
                    >
                      Close
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
