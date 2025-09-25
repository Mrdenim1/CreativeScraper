import { useQuery, useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { formatPrice, formatPercentage } from '@/lib/tradingUtils';
import { cn } from '@/lib/utils';
import { Bell, BellOff, Trash2, TrendingUp, TrendingDown, Percent } from 'lucide-react';

export function AlertsList() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['/api/alerts'],
  });

  const deleteAlertMutation = useMutation({
    mutationFn: async (alertId: string) => {
      const response = await apiRequest('DELETE', `/api/alerts/${alertId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Alert Deleted",
        description: "Alert has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete alert",
        variant: "destructive",
      });
    },
  });

  const toggleAlertMutation = useMutation({
    mutationFn: async ({ alertId, isActive }: { alertId: string, isActive: boolean }) => {
      // This would be an API call to update the alert
      // For now, we'll simulate it
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
    },
  });

  const getConditionIcon = (condition: string) => {
    switch (condition) {
      case 'ABOVE':
        return TrendingUp;
      case 'BELOW':
        return TrendingDown;
      case 'CHANGE_PERCENT':
        return Percent;
      default:
        return Bell;
    }
  };

  const getConditionText = (condition: string, targetValue: number) => {
    switch (condition) {
      case 'ABOVE':
        return `Above $${formatPrice(targetValue)}`;
      case 'BELOW':
        return `Below $${formatPrice(targetValue)}`;
      case 'CHANGE_PERCENT':
        return `${formatPercentage(targetValue)} change`;
      default:
        return `${targetValue}`;
    }
  };

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case 'ABOVE':
        return 'text-accent border-accent';
      case 'BELOW':
        return 'text-destructive border-destructive';
      case 'CHANGE_PERCENT':
        return 'text-primary border-primary';
      default:
        return 'text-muted-foreground border-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>My Alerts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading alerts...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          My Alerts
          <Badge variant="outline">{alerts.length} total</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No alerts created yet</p>
            <p className="text-xs mt-1">Create your first price alert to get notified</p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert: any) => {
              const Icon = getConditionIcon(alert.condition);
              const isTriggered = alert.isTriggered;
              const isActive = alert.isActive;

              return (
                <div
                  key={alert.id}
                  className={cn(
                    "p-4 border rounded-lg transition-colors",
                    isTriggered 
                      ? "border-primary bg-primary/5" 
                      : isActive 
                        ? "border-border hover:bg-muted/30" 
                        : "border-muted bg-muted/20"
                  )}
                  data-testid={`alert-${alert.id}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <Icon className={cn("h-5 w-5", isActive ? getConditionColor(alert.condition).split(' ')[0] : "text-muted-foreground")} />
                      <div>
                        <div className="font-medium text-lg">
                          {alert.symbol.replace(/([A-Z]+)([A-Z]+)/, '$1/$2')}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {getConditionText(alert.condition, parseFloat(alert.targetValue))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      {isTriggered && (
                        <Badge className="bg-primary/10 text-primary border-primary">
                          Triggered
                        </Badge>
                      )}
                      
                      <Badge 
                        variant="outline"
                        className={cn(getConditionColor(alert.condition))}
                      >
                        {alert.condition.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div>
                      <span className="text-muted-foreground">Target:</span>
                      <span className="ml-2 font-mono">
                        {alert.condition === 'CHANGE_PERCENT' 
                          ? formatPercentage(parseFloat(alert.targetValue))
                          : `$${formatPrice(parseFloat(alert.targetValue))}`
                        }
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Current:</span>
                      <span className="ml-2 font-mono">
                        {alert.currentValue 
                          ? (alert.condition === 'CHANGE_PERCENT'
                            ? formatPercentage(parseFloat(alert.currentValue))
                            : `$${formatPrice(parseFloat(alert.currentValue))}`
                          )
                          : 'N/A'
                        }
                      </span>
                    </div>
                  </div>

                  {alert.message && (
                    <div className="mb-3 p-2 bg-muted/50 rounded text-sm">
                      <span className="text-muted-foreground">Message:</span>
                      <span className="ml-2">{alert.message}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <div className="text-xs text-muted-foreground">
                      Created: {new Date(alert.createdAt).toLocaleDateString()}
                      {isTriggered && alert.triggeredAt && (
                        <span className="ml-2">
                          | Triggered: {new Date(alert.triggeredAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={isActive}
                          onCheckedChange={(checked) => 
                            toggleAlertMutation.mutate({ alertId: alert.id, isActive: checked })
                          }
                          disabled={toggleAlertMutation.isPending}
                          data-testid={`toggle-alert-${alert.id}`}
                        />
                        <span className="text-xs text-muted-foreground">
                          {isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => deleteAlertMutation.mutate(alert.id)}
                        disabled={deleteAlertMutation.isPending}
                        data-testid={`delete-alert-${alert.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
