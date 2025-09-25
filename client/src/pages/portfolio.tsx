import { DesktopSidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { TopMarketBar } from '@/components/layout/TopMarketBar';
import { PortfolioSummary } from '@/components/portfolio/PortfolioSummary';
import { AssetsList } from '@/components/portfolio/AssetsList';
import { PositionsList } from '@/components/portfolio/PositionsList';

export default function PortfolioPage() {
  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <DesktopSidebar />
      <MobileSidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Market Bar */}
        <TopMarketBar />

        {/* Portfolio Content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Portfolio</h1>
            <p className="text-muted-foreground">
              Track your assets, positions, and trading performance
            </p>
          </div>

          {/* Portfolio Summary */}
          <PortfolioSummary />

          {/* Assets and Positions */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <AssetsList />
            <PositionsList />
          </div>
        </div>
      </main>
    </div>
  );
}
