import { useQuery } from '@tanstack/react-query';
import { useWebSocket } from './useWebSocket';
import { useState, useEffect } from 'react';

export interface TickerData {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
}

export interface CandlestickData {
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: number;
}

export function useMarketData(symbol: string) {
  const [realtimePrice, setRealtimePrice] = useState<TickerData | null>(null);
  const [candlestickData, setCandlestickData] = useState<CandlestickData[]>([]);
  const { subscribe, unsubscribe, isConnected } = useWebSocket();

  // Fetch initial market data
  const { data: initialData, isLoading } = useQuery({
    queryKey: ['/api/market', symbol],
  });

  // Fetch historical candlestick data
  const { data: historicalData } = useQuery({
    queryKey: ['/api/market', symbol, 'history'],
  });

  useEffect(() => {
    if (isConnected) {
      // Subscribe to real-time ticker updates
      subscribe('ticker', (data: TickerData) => {
        if (data.symbol === symbol.toUpperCase()) {
          setRealtimePrice(data);
        }
      });

      // Subscribe to candlestick updates
      subscribe('candlestick', (data: CandlestickData) => {
        if (data.symbol === symbol.toUpperCase()) {
          setCandlestickData(prev => {
            const filtered = prev.filter(candle => candle.timestamp !== data.timestamp);
            return [...filtered, data].sort((a, b) => a.timestamp - b.timestamp);
          });
        }
      });
    }

    return () => {
      unsubscribe('ticker');
      unsubscribe('candlestick');
    };
  }, [isConnected, symbol, subscribe, unsubscribe]);

  // Initialize candlestick data from historical data
  useEffect(() => {
    if (historicalData && Array.isArray(historicalData)) {
      setCandlestickData(historicalData);
    }
  }, [historicalData]);

  // Use real-time data if available, otherwise fall back to initial data
  const currentPrice = realtimePrice || (initialData ? {
    symbol: initialData.symbol,
    price: parseFloat(initialData.price),
    change24h: parseFloat(initialData.change24h || '0'),
    volume24h: parseFloat(initialData.volume24h || '0'),
    high24h: parseFloat(initialData.high24h || '0'),
    low24h: parseFloat(initialData.low24h || '0'),
  } : null);

  return {
    currentPrice,
    candlestickData,
    isLoading,
    isConnected,
  };
}

export function useMultipleMarketData(symbols: string[]) {
  const [realtimePrices, setRealtimePrices] = useState<Map<string, TickerData>>(new Map());
  const { subscribe, unsubscribe, isConnected } = useWebSocket();

  useEffect(() => {
    if (isConnected) {
      subscribe('ticker', (data: TickerData) => {
        if (symbols.includes(data.symbol)) {
          setRealtimePrices(prev => new Map(prev.set(data.symbol, data)));
        }
      });
    }

    return () => {
      unsubscribe('ticker');
    };
  }, [isConnected, symbols, subscribe, unsubscribe]);

  return {
    prices: realtimePrices,
    isConnected,
  };
}
