import { useQuery } from '@tanstack/react-query';
import { useMultipleMarketData } from '@/hooks/useMarketData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatPrice, formatPercentage } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';

export function AssetsList() {
  const { data: portfolio = [], isLoading } = useQuery({
    queryKey: ['/api/portfolio'],
  });

  // Get market data for non-USDT assets
  const cryptoAssets = portfolio.filter((asset: any) => asset.asset !== 'USDT');
  const symbols = cryptoAssets.map((asset: any) => `${asset.asset}USDT`);
  const { prices } = useMultipleMarketData(symbols);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading assets...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const enrichedAssets = portfolio.map((asset: any) => {
    if (asset.asset === 'USDT') {
      return {
        ...asset,
        price: 1,
        change24h: 0,
        value: parseFloat(asset.totalAmount),
      };
    }

    const symbol = `${asset.asset}USDT`;
    const ticker = prices.get(symbol);
    const price = ticker?.price || 0;
    const change24h = ticker?.change24h || 0;
    const value = parseFloat(asset.totalAmount) * price;

    return {
      ...asset,
      price,
      change24h,
      value,
    };
  }).sort((a, b) => b.value - a.value);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assets</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Asset</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">24h Change</TableHead>
              <TableHead className="text-right">Holdings</TableHead>
              <TableHead className="text-right">Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {enrichedAssets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  No assets found
                </TableCell>
              </TableRow>
            ) : (
              enrichedAssets.map((asset: any) => (
                <TableRow 
                  key={asset.asset} 
                  className="hover:bg-muted/50"
                  data-testid={`asset-${asset.asset}`}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold">{asset.asset.substring(0, 2)}</span>
                      </div>
                      <div>
                        <div className="font-medium">{asset.asset}</div>
                        <div className="text-xs text-muted-foreground">
                          {asset.asset === 'USDT' ? 'Tether USD' : asset.asset}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono" data-testid={`price-${asset.asset}`}>
                      ${formatPrice(asset.price, asset.asset === 'USDT' ? 2 : 2)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className={cn(
                      "font-mono text-sm",
                      asset.change24h >= 0 ? "text-accent" : "text-destructive"
                    )} data-testid={`change-${asset.asset}`}>
                      {asset.change24h === 0 ? '-' : formatPercentage(asset.change24h)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono" data-testid={`holdings-${asset.asset}`}>
                      {parseFloat(asset.totalAmount).toFixed(6)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Available: {parseFloat(asset.availableAmount).toFixed(6)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono font-medium" data-testid={`value-${asset.asset}`}>
                      ${formatPrice(asset.value)}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
