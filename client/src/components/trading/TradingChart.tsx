import { useState, useMemo } from 'react';
import { useMarketData } from '@/hooks/useMarketData';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Expand, Settings } from 'lucide-react';
import { 
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine
} from 'recharts';

const TIMEFRAMES = [
  { label: '1m', value: '1m' },
  { label: '5m', value: '5m' },
  { label: '15m', value: '15m' },
  { label: '1h', value: '1h' },
  { label: '4h', value: '4h' },
  { label: '1d', value: '1d' },
];

const SYMBOLS = [
  { label: 'BTC/USDT', value: 'BTCUSDT' },
  { label: 'ETH/USDT', value: 'ETHUSDT' },
  { label: 'BNB/USDT', value: 'BNBUSDT' },
];

interface CandlestickBarProps {
  payload?: any;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

function CandlestickBar({ payload, x = 0, y = 0, width = 0, height = 0 }: CandlestickBarProps) {
  if (!payload) return null;
  
  const { open, high, low, close } = payload;
  const isGreen = close >= open;
  const color = isGreen ? 'hsl(149, 60%, 45%)' : 'hsl(350, 85%, 60%)';
  
  const candleWidth = Math.max(2, width * 0.8);
  const candleX = x + (width - candleWidth) / 2;
  
  const bodyTop = Math.min(open, close);
  const bodyBottom = Math.max(open, close);
  const bodyHeight = Math.abs(close - open) || 1;
  
  return (
    <g>
      {/* Wick */}
      <line
        x1={candleX + candleWidth / 2}
        y1={high}
        x2={candleX + candleWidth / 2}
        y2={low}
        stroke={color}
        strokeWidth={1}
      />
      {/* Body */}
      <rect
        x={candleX}
        y={bodyTop}
        width={candleWidth}
        height={bodyHeight}
        fill={isGreen ? 'transparent' : color}
        stroke={color}
        strokeWidth={1}
      />
    </g>
  );
}

export function TradingChart() {
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1m');
  
  const { currentPrice, candlestickData, isLoading } = useMarketData(selectedSymbol);

  const chartData = useMemo(() => {
    if (!candlestickData.length) return [];
    
    return candlestickData.slice(-50).map((candle, index) => ({
      ...candle,
      index,
      time: new Date(candle.timestamp).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
    }));
  }, [candlestickData]);

  const currentPriceValue = currentPrice?.price || 0;

  return (
    <div className="flex-1 flex flex-col">
      {/* Chart Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-4">
            <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
              <SelectTrigger className="w-32" data-testid="symbol-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SYMBOLS.map((symbol) => (
                  <SelectItem key={symbol.value} value={symbol.value}>
                    {symbol.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="flex space-x-1">
              {TIMEFRAMES.map((timeframe) => (
                <Button
                  key={timeframe.value}
                  variant={selectedTimeframe === timeframe.value ? "default" : "ghost"}
                  size="sm"
                  className={cn(
                    "px-2 py-1 text-xs",
                    selectedTimeframe === timeframe.value && "bg-primary/10 text-primary"
                  )}
                  onClick={() => setSelectedTimeframe(timeframe.value)}
                  data-testid={`timeframe-${timeframe.value}`}
                >
                  {timeframe.label}
                </Button>
              ))}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" data-testid="button-expand">
              <Expand className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" data-testid="button-settings">
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="flex-1 bg-card p-4">
        <div className="h-full bg-background rounded-lg border border-border p-4 relative chart-container">
          {isLoading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-muted-foreground">Loading chart data...</div>
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
                margin={{ top: 20, right: 60, left: 20, bottom: 20 }}
              >
                <XAxis 
                  dataKey="time" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(215, 20%, 55%)' }}
                />
                <YAxis 
                  domain={['dataMin - 100', 'dataMax + 100']}
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(215, 20%, 55%)' }}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload[0]) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-card border border-border rounded p-3 text-sm">
                          <div className="space-y-1">
                            <div>Time: {data.time}</div>
                            <div>Open: ${data.open.toFixed(2)}</div>
                            <div>High: ${data.high.toFixed(2)}</div>
                            <div>Low: ${data.low.toFixed(2)}</div>
                            <div>Close: ${data.close.toFixed(2)}</div>
                            <div>Volume: {data.volume.toFixed(2)}</div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="close"
                  shape={(props: any) => <CandlestickBar {...props} />}
                />
                {currentPriceValue > 0 && (
                  <ReferenceLine 
                    y={currentPriceValue} 
                    stroke="hsl(149, 60%, 45%)" 
                    strokeDasharray="2 2"
                    label={{
                      value: `$${currentPriceValue.toFixed(2)}`,
                      position: 'insideTopRight',
                      fill: 'hsl(149, 60%, 45%)',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-muted-foreground">No chart data available</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
