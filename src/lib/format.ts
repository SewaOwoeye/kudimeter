export function formatCurrency(kobo: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(kobo / 100)
}

export function parseCurrency(value: string): number {
  const numeric = value.replace(/[^0-9.-]+/g, "")
  return Math.round(parseFloat(numeric) * 100)
}
