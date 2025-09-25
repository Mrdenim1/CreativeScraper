import { useState } from 'react';
import { DesktopSidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { TopMarketBar } from '@/components/layout/TopMarketBar';
import { P2PMarketList } from '@/components/p2p/P2PMarketList';
import { SpreadAnalysis } from '@/components/p2p/SpreadAnalysis';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export default function P2PMarketPage() {
  const [activeTab, setActiveTab] = useState('market');

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <DesktopSidebar />
      <MobileSidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Market Bar */}
        <TopMarketBar />

        {/* P2P Market Content */}
        <div className="flex-1 overflow-hidden">
          <div className="h-full p-4 lg:p-6">
            <div className="mb-6">
              <h1 className="text-3xl font-bold tracking-tight mb-2">P2P Market</h1>
              <p className="text-muted-foreground">
                Find the best P2P trading opportunities with real-time spread analysis
              </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
              <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
                <TabsTrigger 
                  value="market" 
                  className={cn(
                    "data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                  )}
                  data-testid="tab-market"
                >
                  P2P Market
                </TabsTrigger>
                <TabsTrigger 
                  value="analysis" 
                  className={cn(
                    "data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                  )}
                  data-testid="tab-analysis"
                >
                  Spread Analysis
                </TabsTrigger>
              </TabsList>

              <TabsContent value="market" className="flex-1 overflow-hidden">
                <div className="h-full">
                  <P2PMarketList />
                </div>
              </TabsContent>

              <TabsContent value="analysis" className="flex-1 overflow-y-auto">
                <SpreadAnalysis />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}
