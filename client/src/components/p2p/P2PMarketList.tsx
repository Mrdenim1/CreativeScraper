import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { formatPrice } from '@/lib/tradingUtils';
import { Search, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// Mock P2P data - in a real application, this would come from an API
const generateP2PData = () => {
  const currencies = ['USDT', 'BTC', 'ETH'];
  const fiats = ['USD', 'EUR', 'GBP', 'ARS', 'COP', 'MXN'];
  const paymentMethods = ['Bank Transfer', 'PayPal', 'Wise', 'Revolut', 'Cash', 'Zelle'];
  
  const data = [];
  
  for (let i = 0; i < 50; i++) {
    const crypto = currencies[Math.floor(Math.random() * currencies.length)];
    const fiat = fiats[Math.floor(Math.random() * fiats.length)];
    const basePrice = crypto === 'USDT' ? 1 : crypto === 'BTC' ? 67234 : 2456;
    const spread = (Math.random() - 0.5) * 0.1; // -5% to +5%
    const price = basePrice * (1 + spread);
    
    data.push({
      id: `p2p-${i}`,
      merchant: `Trader${String(i + 1).padStart(3, '0')}`,
      crypto,
      fiat,
      price: price,
      available: Math.random() * 10000 + 100,
      limits: {
        min: Math.random() * 500 + 50,
        max: Math.random() * 5000 + 1000,
      },
      paymentMethods: paymentMethods.slice(0, Math.floor(Math.random() * 3) + 1),
      completionRate: 95 + Math.random() * 5,
      orders: Math.floor(Math.random() * 1000) + 50,
      type: Math.random() > 0.5 ? 'BUY' : 'SELL',
    });
  }
  
  return data.sort((a, b) => a.price - b.price);
};

export function P2PMarketList() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCrypto, setSelectedCrypto] = useState('USDT');
  const [selectedFiat, setSelectedFiat] = useState('USD');
  const [orderType, setOrderType] = useState<'BUY' | 'SELL'>('BUY');
  
  const p2pData = useMemo(() => generateP2PData(), []);
  
  const filteredData = useMemo(() => {
    return p2pData.filter(item => {
      const matchesSearch = item.merchant.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCrypto = selectedCrypto === 'ALL' || item.crypto === selectedCrypto;
      const matchesFiat = selectedFiat === 'ALL' || item.fiat === selectedFiat;
      const matchesType = item.type === orderType;
      
      return matchesSearch && matchesCrypto && matchesFiat && matchesType;
    });
  }, [p2pData, searchTerm, selectedCrypto, selectedFiat, orderType]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          P2P Market
          <div className="flex items-center space-x-2">
            <Button
              variant={orderType === 'BUY' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setOrderType('BUY')}
              className={cn(orderType === 'BUY' && 'bg-accent text-accent-foreground')}
              data-testid="button-buy"
            >
              Buy
            </Button>
            <Button
              variant={orderType === 'SELL' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setOrderType('SELL')}
              className={cn(orderType === 'SELL' && 'bg-destructive text-destructive-foreground')}
              data-testid="button-sell"
            >
              Sell
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search merchants..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="search-merchants"
            />
          </div>
          
          <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
            <SelectTrigger className="w-32" data-testid="select-crypto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Crypto</SelectItem>
              <SelectItem value="USDT">USDT</SelectItem>
              <SelectItem value="BTC">BTC</SelectItem>
              <SelectItem value="ETH">ETH</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={selectedFiat} onValueChange={setSelectedFiat}>
            <SelectTrigger className="w-32" data-testid="select-fiat">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Fiat</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="GBP">GBP</SelectItem>
              <SelectItem value="ARS">ARS</SelectItem>
              <SelectItem value="COP">COP</SelectItem>
              <SelectItem value="MXN">MXN</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* P2P Table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Merchant</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Available</TableHead>
              <TableHead>Limits</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No P2P offers found
                </TableCell>
              </TableRow>
            ) : (
              filteredData.slice(0, 20).map((offer) => (
                <TableRow 
                  key={offer.id}
                  className="hover:bg-muted/50"
                  data-testid={`p2p-offer-${offer.id}`}
                >
                  <TableCell>
                    <div className="space-y-1">
                      <div className="font-medium">{offer.merchant}</div>
                      <div className="text-xs text-muted-foreground">
                        {offer.orders} orders | {offer.completionRate.toFixed(1)}% completion
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono font-medium">
                      {formatPrice(offer.price)} {offer.fiat}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      per {offer.crypto}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono">
                      {formatPrice(offer.available)} {offer.crypto}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {formatPrice(offer.limits.min)} - {formatPrice(offer.limits.max)} {offer.fiat}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {offer.paymentMethods.slice(0, 2).map((method) => (
                        <Badge key={method} variant="secondary" className="text-xs">
                          {method}
                        </Badge>
                      ))}
                      {offer.paymentMethods.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{offer.paymentMethods.length - 2}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      size="sm"
                      className={cn(
                        orderType === 'BUY' 
                          ? 'bg-accent text-accent-foreground hover:bg-accent/90'
                          : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                      )}
                      data-testid={`trade-${offer.id}`}
                    >
                      {orderType}
                    </Button>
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
