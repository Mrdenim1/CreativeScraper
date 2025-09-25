import { DesktopSidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { TopMarketBar } from '@/components/layout/TopMarketBar';
import { CreateAlert } from '@/components/alerts/CreateAlert';
import { AlertsList } from '@/components/alerts/AlertsList';

export default function AlertsPage() {
  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <DesktopSidebar />
      <MobileSidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Market Bar */}
        <TopMarketBar />

        {/* Alerts Content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2">Price Alerts</h1>
              <p className="text-muted-foreground">
                Create and manage price alerts to stay updated on market movements
              </p>
            </div>

            {/* Create Alert Form */}
            <CreateAlert />

            {/* Alerts List */}
            <AlertsList />
          </div>
        </div>
      </main>
    </div>
  );
}
