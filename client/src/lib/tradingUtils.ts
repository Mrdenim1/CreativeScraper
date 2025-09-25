export function calculatePnL(
  entryPrice: number,
  currentPrice: number,
  amount: number,
  side: 'LONG' | 'SHORT',
  leverage: number = 1
): number {
  let pnl = 0;
  
  if (side === 'LONG') {
    pnl = (currentPrice - entryPrice) * amount;
  } else {
    pnl = (entryPrice - currentPrice) * amount;
  }
  
  return pnl * leverage;
}

export function calculatePnLPercentage(
  entryPrice: number,
  currentPrice: number,
  side: 'LONG' | 'SHORT',
  leverage: number = 1
): number {
  let change = 0;
  
  if (side === 'LONG') {
    change = ((currentPrice - entryPrice) / entryPrice) * 100;
  } else {
    change = ((entryPrice - currentPrice) / entryPrice) * 100;
  }
  
  return change * leverage;
}

export function calculateMargin(notional: number, leverage: number): number {
  return notional / leverage;
}

export function calculateLiquidationPrice(
  entryPrice: number,
  side: 'LONG' | 'SHORT',
  leverage: number,
  margin: number,
  positionSize: number
): number {
  const maintenanceMarginRate = 0.01; // 1%
  
  if (side === 'LONG') {
    return entryPrice * (1 - ((margin * (1 - maintenanceMarginRate)) / (positionSize * entryPrice)));
  } else {
    return entryPrice * (1 + ((margin * (1 - maintenanceMarginRate)) / (positionSize * entryPrice)));
  }
}

export function calculateFee(notional: number, feeRate: number = 0.001): number {
  return notional * feeRate;
}

export function formatPrice(price: number, decimals: number = 2): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatPercentage(value: number, decimals: number = 2): string {
  const formatted = value.toFixed(decimals);
  return `${value >= 0 ? '+' : ''}${formatted}%`;
}

export function formatVolume(volume: number): string {
  if (volume >= 1e9) {
    return `${(volume / 1e9).toFixed(2)}B`;
  } else if (volume >= 1e6) {
    return `${(volume / 1e6).toFixed(2)}M`;
  } else if (volume >= 1e3) {
    return `${(volume / 1e3).toFixed(2)}K`;
  }
  return volume.toString();
}

export function validateOrder(order: {
  type: string;
  side: string;
  amount: string;
  price?: string;
  symbol: string;
}): { valid: boolean; message: string } {
  if (!order.symbol || !order.side || !order.amount || !order.type) {
    return { valid: false, message: 'Missing required fields' };
  }

  const amount = parseFloat(order.amount);
  if (isNaN(amount) || amount <= 0) {
    return { valid: false, message: 'Invalid amount' };
  }

  if (order.type === 'LIMIT' && order.price) {
    const price = parseFloat(order.price);
    if (isNaN(price) || price <= 0) {
      return { valid: false, message: 'Invalid price' };
    }
  }

  return { valid: true, message: 'Order is valid' };
}

export function getOrderTypeColor(type: string): string {
  switch (type) {
    case 'MARKET':
      return 'text-primary';
    case 'LIMIT':
      return 'text-accent';
    case 'STOP_LOSS':
      return 'text-destructive';
    default:
      return 'text-muted-foreground';
  }
}

export function getSideColor(side: string): string {
  return side === 'BUY' ? 'text-accent' : 'text-destructive';
}

export function getPnLColor(pnl: number): string {
  return pnl >= 0 ? 'text-accent' : 'text-destructive';
}
