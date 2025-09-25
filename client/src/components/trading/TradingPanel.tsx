import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useMutation as useMutationClient, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { validateOrder } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';

const orderSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  type: z.enum(['MARKET', 'LIMIT', 'STOP_LOSS', 'TAKE_PROFIT']),
  side: z.enum(['BUY', 'SELL']),
  amount: z.string().min(1, 'Amount is required'),
  price: z.string().optional(),
  leverage: z.number().min(1).max(20).default(1),
});

type OrderFormData = z.infer<typeof orderSchema>;

const LEVERAGE_OPTIONS = [2, 5, 10, 20];
const PERCENTAGE_OPTIONS = [25, 50, 75, 100];

export function TradingPanel() {
  const [selectedLeverage, setSelectedLeverage] = useState(5);
  const [activeTab, setActiveTab] = useState('spot');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get portfolio data
  const { data: portfolio } = useQuery({
    queryKey: ['/api/portfolio'],
  });

  const usdtBalance = portfolio?.find((p: any) => p.asset === 'USDT')?.availableAmount || '0';
  const btcBalance = portfolio?.find((p: any) => p.asset === 'BTC')?.availableAmount || '0';

  // Form setup
  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      symbol: 'BTC/USDT',
      type: 'LIMIT',
      side: 'BUY',
      amount: '',
      price: '',
      leverage: selectedLeverage,
    },
  });

  const { watch, setValue, handleSubmit } = form;
  const watchedValues = watch();

  // Order submission mutation
  const createOrderMutation = useMutationClient({
    mutationFn: async (orderData: OrderFormData) => {
      const validation = validateOrder(orderData);
      if (!validation.valid) {
        throw new Error(validation.message);
      }
      
      const response = await apiRequest('POST', '/api/orders', {
        ...orderData,
        symbol: orderData.symbol.replace('/', ''),
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Order Created",
        description: `${data.order.side} order for ${data.order.amount} ${data.order.symbol} has been placed.`,
      });
      
      // Reset form
      form.reset();
      
      // Refresh related queries
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/orders', { status: 'open' }] });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio'] });
    },
    onError: (error: any) => {
      toast({
        title: "Order Failed",
        description: error.message || "Failed to create order",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: OrderFormData) => {
    createOrderMutation.mutate({ ...data, leverage: selectedLeverage });
  };

  // Calculate total value
  const calculateTotal = () => {
    const amount = parseFloat(watchedValues.amount || '0');
    const price = parseFloat(watchedValues.price || '0');
    return (amount * price).toFixed(2);
  };

  // Handle percentage buttons
  const handlePercentageClick = (percentage: number) => {
    const balance = parseFloat(usdtBalance);
    const price = parseFloat(watchedValues.price || '67234.50');
    
    if (watchedValues.side === 'BUY') {
      const availableAmount = (balance * percentage / 100) / price;
      setValue('amount', availableAmount.toFixed(6));
    } else {
      const btcAvailable = parseFloat(btcBalance);
      const sellAmount = (btcAvailable * percentage / 100);
      setValue('amount', sellAmount.toFixed(6));
    }
  };

  return (
    <div className="w-full lg:w-80 bg-card border-l border-border flex flex-col">
      {/* Trading Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 rounded-none border-b border-border bg-transparent p-0">
          <TabsTrigger 
            value="spot" 
            className={cn(
              "rounded-none border-b-2 border-transparent data-[state=active]:border-primary",
              "data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
            )}
            data-testid="tab-spot"
          >
            Spot
          </TabsTrigger>
          <TabsTrigger 
            value="margin" 
            className={cn(
              "rounded-none border-b-2 border-transparent data-[state=active]:border-primary",
              "data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
            )}
            data-testid="tab-margin"
          >
            Margin
          </TabsTrigger>
          <TabsTrigger 
            value="futures" 
            className={cn(
              "rounded-none border-b-2 border-transparent data-[state=active]:border-primary",
              "data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
            )}
            data-testid="tab-futures"
          >
            Futuros
          </TabsTrigger>
        </TabsList>

        <TabsContent value="spot" className="p-4 flex-1 overflow-y-auto space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Order Type Selector */}
            <div className="flex space-x-1 bg-muted p-1 rounded">
              {['LIMIT', 'MARKET', 'STOP'].map((type) => (
                <Button
                  key={type}
                  type="button"
                  variant={watchedValues.type === type ? "default" : "ghost"}
                  size="sm"
                  className={cn(
                    "flex-1 text-xs",
                    watchedValues.type === type && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => setValue('type', type as any)}
                  data-testid={`order-type-${type.toLowerCase()}`}
                >
                  {type === 'STOP' ? 'Stop' : type.charAt(0) + type.slice(1).toLowerCase()}
                </Button>
              ))}
            </div>

            {/* Leverage Selector (for Margin/Futures) */}
            {activeTab !== 'spot' && (
              <div>
                <Label className="text-sm font-medium">Apalancamiento</Label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {LEVERAGE_OPTIONS.map((leverage) => (
                    <Button
                      key={leverage}
                      type="button"
                      variant={selectedLeverage === leverage ? "default" : "outline"}
                      size="sm"
                      className={cn(
                        "text-xs",
                        selectedLeverage === leverage && "bg-primary/10 text-primary border-primary/20"
                      )}
                      onClick={() => setSelectedLeverage(leverage)}
                      data-testid={`leverage-${leverage}x`}
                    >
                      {leverage}x
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Buy/Sell Toggle */}
            <div className="flex space-x-1">
              <Button
                type="button"
                className={cn(
                  "flex-1",
                  watchedValues.side === 'BUY' 
                    ? "bg-accent text-accent-foreground" 
                    : "bg-transparent border border-accent text-accent hover:bg-accent/10"
                )}
                onClick={() => setValue('side', 'BUY')}
                data-testid="side-buy"
              >
                Comprar
              </Button>
              <Button
                type="button"
                className={cn(
                  "flex-1",
                  watchedValues.side === 'SELL'
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-transparent border border-destructive text-destructive hover:bg-destructive/10"
                )}
                onClick={() => setValue('side', 'SELL')}
                data-testid="side-sell"
              >
                Vender
              </Button>
            </div>

            {/* Order Form Fields */}
            <div className="space-y-4">
              {watchedValues.type !== 'MARKET' && (
                <div>
                  <Label htmlFor="price" className="text-sm font-medium">
                    Precio (USDT)
                  </Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...form.register('price')}
                    data-testid="input-price"
                  />
                </div>
              )}
              
              <div>
                <Label htmlFor="amount" className="text-sm font-medium">
                  Cantidad (BTC)
                </Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.000001"
                  placeholder="0.00"
                  {...form.register('amount')}
                  data-testid="input-amount"
                />
              </div>

              {/* Percentage Buttons */}
              <div className="flex space-x-2">
                {PERCENTAGE_OPTIONS.map((percentage) => (
                  <Button
                    key={percentage}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs flex-1"
                    onClick={() => handlePercentageClick(percentage)}
                    data-testid={`percentage-${percentage}`}
                  >
                    {percentage}%
                  </Button>
                ))}
              </div>

              <div>
                <Label htmlFor="total" className="text-sm font-medium">
                  Total (USDT)
                </Label>
                <Input
                  id="total"
                  type="number"
                  value={calculateTotal()}
                  readOnly
                  className="bg-muted"
                  data-testid="input-total"
                />
              </div>

              <Button 
                type="submit" 
                className={cn(
                  "w-full py-3 font-medium transition-colors",
                  watchedValues.side === 'BUY' 
                    ? "bg-accent text-accent-foreground hover:bg-accent/90" 
                    : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                )}
                disabled={createOrderMutation.isPending}
                data-testid={`button-${watchedValues.side.toLowerCase()}`}
              >
                {createOrderMutation.isPending 
                  ? 'Procesando...' 
                  : `${watchedValues.side === 'BUY' ? 'Comprar' : 'Vender'} BTC`
                }
              </Button>
            </div>
          </form>

          {/* Balance Info */}
          <div className="mt-6 p-3 bg-muted/50 rounded">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Disponible:</span>
              <span data-testid="balance-available">
                {watchedValues.side === 'BUY' 
                  ? `${parseFloat(usdtBalance).toFixed(2)} USDT`
                  : `${parseFloat(btcBalance).toFixed(6)} BTC`
                }
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">En órdenes:</span>
              <span data-testid="balance-in-orders">0.00 USDT</span>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="margin" className="p-4">
          <div className="text-center text-muted-foreground py-8">
            <p className="text-sm">Margin trading coming soon</p>
          </div>
        </TabsContent>

        <TabsContent value="futures" className="p-4">
          <div className="text-center text-muted-foreground py-8">
            <p className="text-sm">Futures trading coming soon</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
