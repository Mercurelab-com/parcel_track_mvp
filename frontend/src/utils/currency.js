/**
 * Currency formatting helpers for ParcelTrack XAF billing & reconciliation views.
 */
export function formatXaf(amount, currency = 'XAF') {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(safe);
  if (currency === '') return formatted;
  return `${formatted} ${currency || 'XAF'}`;
}

export function formatSignedXaf(amount, currency = 'XAF') {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? Math.round(num) : 0;
  const absFormatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  const unit = currency || 'XAF';
  if (safe > 0) return `+${absFormatted} ${unit}`;
  if (safe < 0) return `-${absFormatted} ${unit}`;
  return `0 ${unit}`;
}

export function getPaymentMethodLabel(method) {
  switch (String(method || '').toUpperCase().trim()) {
    case 'CASH':
      return 'Cash';
    case 'MTN_MOMO':
      return 'MTN MoMo';
    case 'ORANGE_MONEY':
      return 'Orange Money';
    case 'UNPAID':
      return 'Unpaid';
    default:
      return method || 'Cash';
  }
}
