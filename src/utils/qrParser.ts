export interface UPIData {
  vpa: string;
  payeeName: string;
  amount: string;
  note: string;
  currency: string;
}

/**
 * Parses a UPI QR code string into structured payment data.
 * Expects format: upi://pay?pa=merchant@bank&pn=Name&am=100&tn=Note&cu=INR
 */
export function parseUPIQR(rawData: string): UPIData | null {
  try {
    // Normalize
    const data = rawData.trim();

    // Must start with upi://
    if (!data.toLowerCase().startsWith('upi://')) {
      return null;
    }

    // Parse as URL
    const url = new URL(data);
    const params = url.searchParams;

    const vpa = params.get('pa') || '';
    const payeeName = params.get('pn') || '';
    const amount = params.get('am') || '';
    const note = params.get('tn') || '';
    const currency = params.get('cu') || 'INR';

    // VPA is required
    if (!vpa) {
      return null;
    }

    // Basic VPA format check: something@something
    if (!isValidVPA(vpa)) {
      return null;
    }

    return { vpa, payeeName, amount, note, currency };
  } catch {
    return null;
  }
}

/**
 * Validates UPI VPA format: xxx@xxxbank
 */
export function isValidVPA(vpa: string): boolean {
  const vpaRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
  return vpaRegex.test(vpa);
}

/**
 * Validates amount (₹1 to ₹5000, NPCI offline limit)
 */
export function isValidAmount(amount: string): boolean {
  const num = parseFloat(amount);
  return !isNaN(num) && num >= 1 && num <= 5000;
}

/**
 * Format amount with rupee symbol
 */
export function formatAmount(amount: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN')}`;
}
