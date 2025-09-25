import { useQuery, useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { formatPrice, getOrderTypeColor, getSideColor } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';
import { X, FileText } from 'lucide-react';

export function OpenOrders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: openOrders = [], isLoading } = useQuery({
    queryKey: ['/api/orders', { status: 'open' }],
  });

  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest('DELETE', `/api/orders/${orderId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order Cancelled",
        description: "Order has been cancelled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio'] });
    },
    onError: (error: any) => {
      toast({
        title: "Cancel Failed",
        description: error.message || "Failed to cancel order",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">Loading orders...</div>
        </div>
      </div>
    );
  }

  if (!openOrders.length) {
    return (
      <div className="p-4">
        <div className="text-center text-muted-foreground py-8">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No tienes órdenes abiertas</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-h-96 overflow-y-auto">
      <div className="space-y-2">
        {openOrders.map((order: any) => (
          <div
            key={order.id}
            className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors"
            data-testid={`order-${order.id}`}
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <Badge 
                  variant="outline" 
                  className={cn("text-xs", getOrderTypeColor(order.type))}
                >
                  {order.type}
                </Badge>
                <span className="font-medium text-sm">
                  {order.symbol.replace(/([A-Z]+)([A-Z]+)/, '$1/$2')}
                </span>
                <Badge 
                  variant="outline"
                  className={cn("text-xs", getSideColor(order.side))}
                >
                  {order.side}
                </Badge>
              </div>
              
              <div className="text-xs text-muted-foreground space-y-1">
                <div className="flex items-center space-x-4">
                  <span>
                    Amount: {parseFloat(order.amount).toFixed(6)} BTC
                  </span>
                  {order.price && (
                    <span>
                      Price: ${formatPrice(parseFloat(order.price))}
                    </span>
                  )}
                </div>
                
                {order.leverage > 1 && (
                  <div>
                    Leverage: {order.leverage}x
                  </div>
                )}
                
                <div className="text-xs text-muted-foreground">
                  Created: {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive ml-2"
              onClick={() => cancelOrderMutation.mutate(order.id)}
              disabled={cancelOrderMutation.isPending}
              data-testid={`cancel-order-${order.id}`}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
