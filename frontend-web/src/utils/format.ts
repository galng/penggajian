export function formatRupiah(number: number | string | null | undefined): string {
  if (number === null || number === undefined || isNaN(Number(number))) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(Number(number));
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function getPeriodeLabel(periode: string | null | undefined): string {
  if (!periode) return '';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const parts = periode.split('-');
  if (parts.length === 2) {
    const monthIndex = parseInt(parts[1], 10) - 1;
    return `${months[monthIndex] || ''} ${parts[0]}`;
  }
  return periode;
}

export function getMonthOptions(): { label: string; value: string }[] {
  return [
    { label: 'Januari', value: '01' }, { label: 'Februari', value: '02' },
    { label: 'Maret', value: '03' }, { label: 'April', value: '04' },
    { label: 'Mei', value: '05' }, { label: 'Juni', value: '06' },
    { label: 'Juli', value: '07' }, { label: 'Agustus', value: '08' },
    { label: 'September', value: '09' }, { label: 'Oktober', value: '10' },
    { label: 'November', value: '11' }, { label: 'Desember', value: '12' },
  ];
}

export function calculatePPhProgressive(pkp: number): number {
  const layers = [
    { limit: 60000000, rate: 0.05 },
    { limit: 250000000, rate: 0.15 },
    { limit: 500000000, rate: 0.25 },
    { limit: Infinity, rate: 0.30 },
  ];
  let remaining = pkp;
  let total = 0;
  for (const layer of layers) {
    if (remaining <= 0) break;
    const taxable = Math.min(remaining, layer.limit);
    total += taxable * layer.rate;
    remaining -= taxable;
  }
  return total;
}
