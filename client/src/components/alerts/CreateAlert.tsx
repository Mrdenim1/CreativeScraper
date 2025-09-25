import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useMarketData } from '@/hooks/useMarketData';
import { formatPrice } from '@/lib/tradingUtils';
import { Plus, TrendingUp, TrendingDown, Percent } from 'lucide-react';

const alertSchema = z.object({
  symbol: z.string().min(1, 'Symbol is required'),
  condition: z.enum(['ABOVE', 'BELOW', 'CHANGE_PERCENT']),
  targetValue: z.string().min(1, 'Target value is required'),
  message: z.string().optional(),
});

type AlertFormData = z.infer<typeof alertSchema>;

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'SOLUSDT'];
const CONDITIONS = [
  { value: 'ABOVE', label: 'Price Above', icon: TrendingUp },
  { value: 'BELOW', label: 'Price Below', icon: TrendingDown },
  { value: 'CHANGE_PERCENT', label: 'Percentage Change', icon: Percent },
];

export function CreateAlert() {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<AlertFormData>({
    resolver: zodResolver(alertSchema),
    defaultValues: {
      symbol: 'BTCUSDT',
      condition: 'ABOVE',
      targetValue: '',
      message: '',
    },
  });

  const { watch } = form;
  const selectedSymbol = watch('symbol');
  const selectedCondition = watch('condition');

  const { currentPrice } = useMarketData(selectedSymbol);

  const createAlertMutation = useMutation({
    mutationFn: async (alertData: AlertFormData) => {
      const response = await apiRequest('POST', '/api/alerts', {
        ...alertData,
        targetValue: parseFloat(alertData.targetValue),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Alert Created",
        description: "Your price alert has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      form.reset();
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Create Alert",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AlertFormData) => {
    createAlertMutation.mutate(data);
  };

  if (!isOpen) {
    return (
      <Card>
        <CardContent className="p-6">
          <Button 
            onClick={() => setIsOpen(true)} 
            className="w-full"
            data-testid="create-alert-button"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create New Alert
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Create Price Alert
          <Button variant="ghost" size="sm" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Symbol Selection */}
          <div className="space-y-2">
            <Label htmlFor="symbol">Symbol</Label>
            <Select
              value={selectedSymbol}
              onValueChange={(value) => form.setValue('symbol', value)}
            >
              <SelectTrigger data-testid="select-symbol">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SYMBOLS.map((symbol) => (
                  <SelectItem key={symbol} value={symbol}>
                    {symbol.replace('USDT', '/USDT')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {currentPrice && (
              <div className="text-sm text-muted-foreground">
                Current Price: ${formatPrice(currentPrice.price)}
              </div>
            )}
          </div>

          {/* Condition Selection */}
          <div className="space-y-2">
            <Label>Alert Condition</Label>
            <div className="grid grid-cols-1 gap-2">
              {CONDITIONS.map((condition) => {
                const Icon = condition.icon;
                const isSelected = selectedCondition === condition.value;
                
                return (
                  <Button
                    key={condition.value}
                    type="button"
                    variant={isSelected ? "default" : "outline"}
                    className="justify-start"
                    onClick={() => form.setValue('condition', condition.value as any)}
                    data-testid={`condition-${condition.value.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {condition.label}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Target Value */}
          <div className="space-y-2">
            <Label htmlFor="targetValue">
              {selectedCondition === 'CHANGE_PERCENT' ? 'Percentage (%)' : 'Price (USD)'}
            </Label>
            <Input
              id="targetValue"
              type="number"
              step={selectedCondition === 'CHANGE_PERCENT' ? '0.1' : '0.01'}
              placeholder={selectedCondition === 'CHANGE_PERCENT' ? '5.0' : '0.00'}
              {...form.register('targetValue')}
              data-testid="input-target-value"
            />
            {form.formState.errors.targetValue && (
              <p className="text-sm text-destructive">
                {form.formState.errors.targetValue.message}
              </p>
            )}
            
            {/* Quick Price Buttons for price conditions */}
            {selectedCondition !== 'CHANGE_PERCENT' && currentPrice && (
              <div className="flex flex-wrap gap-2">
                {[0.95, 1.05, 1.10, 1.20].map((multiplier) => {
                  const price = currentPrice.price * multiplier;
                  const isAbove = multiplier > 1;
                  
                  return (
                    <Button
                      key={multiplier}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      onClick={() => form.setValue('targetValue', price.toFixed(2))}
                      data-testid={`quick-price-${multiplier}`}
                    >
                      {isAbove ? '+' : ''}{((multiplier - 1) * 100).toFixed(0)}%
                      <span className="ml-1 font-mono">
                        (${formatPrice(price)})
                      </span>
                    </Button>
                  );
                })}
              </div>
            )}

            {/* Quick Percentage Buttons for percentage condition */}
            {selectedCondition === 'CHANGE_PERCENT' && (
              <div className="flex flex-wrap gap-2">
                {[-10, -5, -2, 2, 5, 10].map((percentage) => (
                  <Button
                    key={percentage}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => form.setValue('targetValue', percentage.toString())}
                    data-testid={`quick-percentage-${percentage}`}
                  >
                    {percentage > 0 ? '+' : ''}{percentage}%
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <Label htmlFor="message">Custom Message (Optional)</Label>
            <Textarea
              id="message"
              placeholder="Enter a custom message for this alert..."
              rows={3}
              {...form.register('message')}
              data-testid="input-message"
            />
          </div>

          {/* Submit Button */}
          <Button 
            type="submit" 
            className="w-full" 
            disabled={createAlertMutation.isPending}
            data-testid="submit-alert"
          >
            {createAlertMutation.isPending ? 'Creating Alert...' : 'Create Alert'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
