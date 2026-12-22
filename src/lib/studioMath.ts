import type { Quotation } from '@/types/studio';

export interface QuotationTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  balanceDue: number;
}

export function computeQuotationTotals(quote: Pick<Quotation, 'items' | 'discountInr' | 'taxPercent' | 'paidInr'>): QuotationTotals {
  const subtotal = quote.items.reduce(
    (sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPriceInr),
    0,
  );
  const discount = Math.min(subtotal, Math.max(0, quote.discountInr));
  const taxableAmount = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxableAmount * (Math.max(0, quote.taxPercent) / 100));
  const grandTotal = taxableAmount + taxAmount;
  const balanceDue = Math.max(0, grandTotal - Math.max(0, quote.paidInr));

  return {
    subtotal,
    discount,
    taxableAmount,
    taxAmount,
    grandTotal,
    balanceDue,
  };
}

export function computePrintMargin(costInr: number, priceInr: number): {
  profitInr: number;
  marginPercent: number;
} {
  const profitInr = priceInr - costInr;
  const marginPercent = priceInr > 0 ? Math.round((profitInr / priceInr) * 100) : 0;
  return { profitInr, marginPercent };
}

export function toggleProofingSelection(
  selectedIds: string[],
  frameId: string,
  selectionLimit: number,
): { nextSelected: string[]; limitReached: boolean } {
  const exists = selectedIds.includes(frameId);
  if (exists) {
    return {
      nextSelected: selectedIds.filter((id) => id !== frameId),
      limitReached: false,
    };
  }
  if (selectionLimit > 0 && selectedIds.length >= selectionLimit) {
    return {
      nextSelected: selectedIds,
      limitReached: true,
    };
  }
  return {
    nextSelected: [...selectedIds, frameId],
    limitReached: false,
  };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Generates a deterministic 21x21 QR-style matrix with proper 7x7 finder patterns
 * for client-side UI previews.
 */
export function buildQrMatrix(seedText: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  const drawFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[top + r][left + c] = isBorder || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Deterministic hash from seedText for data modules
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  return grid;
}
