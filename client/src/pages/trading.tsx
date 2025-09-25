import { useState } from 'react';
import { DesktopSidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { TopMarketBar } from '@/components/layout/TopMarketBar';
import { TradingChart } from '@/components/trading/TradingChart';
import { TradingPanel } from '@/components/trading/TradingPanel';
import { OrderBook } from '@/components/trading/OrderBook';
import { OpenOrders } from '@/components/trading/OpenOrders';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

export default function TradingPage() {
  const [bottomTab, setBottomTab] = useState('orders');
  const isMobile = useIsMobile();

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <DesktopSidebar />
      <MobileSidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Market Bar */}
        <TopMarketBar />

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Chart and Trading Panel */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0">
            <TradingChart />
            <TradingPanel />
          </div>

          {/* Order Book - Desktop Only */}
          {!isMobile && (
            <div className="w-80 border-l border-border">
              <OrderBook />
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div className="bg-card border-t border-border">
          <Tabs value={bottomTab} onValueChange={setBottomTab} className="w-full">
            <TabsList className="w-full justify-start rounded-none bg-transparent border-b border-border p-0">
              <TabsTrigger 
                value="orders" 
                className={cn(
                  "rounded-none border-b-2 border-transparent",
                  "data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                )}
                data-testid="tab-orders"
              >
                Órdenes Abiertas
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className={cn(
                  "rounded-none border-b-2 border-transparent",
                  "data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                )}
                data-testid="tab-history"
              >
                Historial
              </TabsTrigger>
              {isMobile && (
                <TabsTrigger 
                  value="orderbook" 
                  className={cn(
                    "rounded-none border-b-2 border-transparent",
                    "data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                  )}
                  data-testid="tab-orderbook"
                >
                  Order Book
                </TabsTrigger>
              )}
              <TabsTrigger 
                value="trades" 
                className={cn(
                  "rounded-none border-b-2 border-transparent",
                  "data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                )}
                data-testid="tab-trades"
              >
                Trades
              </TabsTrigger>
            </TabsList>

            <TabsContent value="orders" className="mt-0">
              <OpenOrders />
            </TabsContent>

            <TabsContent value="history" className="mt-0">
              <div className="p-4">
                <div className="text-center text-muted-foreground py-8">
                  <p className="text-sm">Order history will be shown here</p>
                </div>
              </div>
            </TabsContent>

            {isMobile && (
              <TabsContent value="orderbook" className="mt-0">
                <div className="h-96">
                  <OrderBook />
                </div>
              </TabsContent>
            )}

            <TabsContent value="trades" className="mt-0">
              <div className="p-4">
                <div className="text-center text-muted-foreground py-8">
                  <p className="text-sm">Recent trades will be shown here</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
