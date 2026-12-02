import { Commodity, CommodityMetrics, PricePoint, StabilityStatus } from '../types/ews';

const BULAN_INDO_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agust',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const BULAN_INDO_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiahDot(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  const rounded = Math.round(value);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatDateAxis(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0].slice(-2);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parts[2].padStart(2, '0');
  const monthName = BULAN_INDO_SHORT[monthIdx] ?? parts[1];
  return `${day}-${monthName}-${year}`;
}

export function formatDateLongIndo(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  const monthName = BULAN_INDO_LONG[monthIdx] ?? parts[1];
  return `${day} ${monthName} ${year}`;
}

export function formatHapHeaderText(c: Commodity): string {
  if (!c.hasHap) return 'Tidak memiliki HAP';
  const unitText = c.unit === 'LITER' ? 'LITER' : 'KG';
  if (c.hapMin && c.hapMax && c.hapMin !== c.hapMax) {
    return `${c.hapLabel} : ${formatRupiahDot(c.hapMin)} - ${formatRupiahDot(c.hapMax)} / ${unitText}`;
  }
  return `${c.hapLabel} : ${formatRupiahDot(c.hapMax || c.hapMin)},- / ${unitText}`;
}

export function sortPricesAsc(prices: PricePoint[]): PricePoint[] {
  return [...prices]
    .filter((p) => p.date && Number.isFinite(p.price) && p.price > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function computeCommodityMetrics(c: Commodity): CommodityMetrics {
  const sorted = sortPricesAsc(c.prices);
  if (sorted.length === 0) {
    const waspadaThreshold = c.hasHap ? Math.round(c.hapMax * (1 + c.waspadaPct / 100)) : null;
    const intervensiThreshold = c.hasHap ? Math.round(c.hapMax * (1 + c.intervensiPct / 100)) : null;
    return {
      latestPrice: null,
      latestDate: null,
      previousPrice: null,
      priceDelta: null,
      averagePrice: null,
      minPrice: null,
      maxPrice: null,
      waspadaThreshold,
      intervensiThreshold,
      status: c.hasHap ? 'aman' : 'no_hap',
      deviationFromHapPct: null,
    };
  }

  const latest = sorted[sorted.length - 1];
  const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;
  const sum = sorted.reduce((acc, p) => acc + p.price, 0);
  const avg = Math.round(sum / sorted.length);
  const minPrice = Math.min(...sorted.map((p) => p.price));
  const maxPrice = Math.max(...sorted.map((p) => p.price));

  if (!c.hasHap || c.hapMax <= 0) {
    return {
      latestPrice: latest.price,
      latestDate: latest.date,
      previousPrice: prev ? prev.price : null,
      priceDelta: prev ? latest.price - prev.price : null,
      averagePrice: avg,
      minPrice,
      maxPrice,
      waspadaThreshold: null,
      intervensiThreshold: null,
      status: 'no_hap',
      deviationFromHapPct: null,
    };
  }

  const waspadaThreshold = c.hapMax * (1 + c.waspadaPct / 100);
  const intervensiThreshold = c.hapMax * (1 + c.intervensiPct / 100);

  let status: StabilityStatus = 'aman';
  if (latest.price > intervensiThreshold) {
    status = 'intervensi';
  } else if (latest.price > waspadaThreshold) {
    status = 'waspada';
  }

  const deviationFromHapPct = ((latest.price - c.hapMax) / c.hapMax) * 100;

  return {
    latestPrice: latest.price,
    latestDate: latest.date,
    previousPrice: prev ? prev.price : null,
    priceDelta: prev ? latest.price - prev.price : null,
    averagePrice: avg,
    minPrice,
    maxPrice,
    waspadaThreshold,
    intervensiThreshold,
    status,
    deviationFromHapPct,
  };
}

export function getStatusLabel(status: StabilityStatus): string {
  switch (status) {
    case 'aman':
      return 'Aman';
    case 'waspada':
      return 'Waspada';
    case 'intervensi':
      return 'Segera Diintervensi';
    case 'no_hap':
      return 'Tanpa HAP';
  }
}

export function computeYAxisBounds(c: Commodity): { min: number; max: number; step: number } {
  if (!c.yAxisAuto && c.yMin !== undefined && c.yMax !== undefined && c.yStep && c.yMax > c.yMin) {
    return { min: c.yMin, max: c.yMax, step: c.yStep };
  }

  const sorted = sortPricesAsc(c.prices);
  const values: number[] = sorted.map((p) => p.price);
  if (c.hasHap && c.hapMax > 0) {
    values.push(c.hapMax);
    values.push(c.hapMax * (1 + c.intervensiPct / 100));
  }

  if (values.length === 0) {
    return { min: 0, max: 20000, step: 2000 };
  }

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(rawMax - rawMin, 2000);

  // Pick a clean Indonesian Rupiah step (500, 1000, 2000, 5000, 10000)
  let step = 1000;
  const approxStep = span / 7;
  if (approxStep <= 600) step = 500;
  else if (approxStep <= 1300) step = 1000;
  else if (approxStep <= 2600) step = 2000;
  else if (approxStep <= 6500) step = 5000;
  else step = 10000;

  const min = Math.max(0, Math.floor((rawMin - step * 1.2) / step) * step);
  const max = Math.ceil((rawMax + step * 1.2) / step) * step;

  return { min, max: Math.max(max, min + step * 4), step };
}

/**
 * Parses Indonesian-formatted number strings like "13.500", "13,500", "Rp 13.500,-"
 */
export function parseNumericPrice(raw: string): number | null {
  const cleaned = raw
    .replace(/rp/gi, '')
    .replace(/,-/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned) return null;

  // Handle "13.500" (dot thousands) vs "13500" vs "13,500"
  let normalized = cleaned;
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  } else if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/,/g, '');
  } else {
    normalized = cleaned.replace(/[.,](?=\d{3}($|\D))/g, '').replace(',', '.');
  }

  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num);
}

/**
 * Parses dates like "2026-11-23", "23/11/2026", "23-11-2026", "23-Nov-26", "25-Agust-26"
 */
export function parseFlexibleDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const d = dmy[1].padStart(2, '0');
    const m = dmy[2].padStart(2, '0');
    let y = dmy[3];
    if (y.length === 2) y = `20${y}`;
    return `${y}-${m}-${d}`;
  }

  // DD-Mon-YY or DD Mon YYYY (Indo/English)
  const monthMap: Record<string, string> = {
    jan: '01', januari: '01', january: '01',
    feb: '02', februari: '02', february: '02',
    mar: '03', maret: '03', march: '03',
    apr: '04', april: '04',
    mei: '05', may: '05',
    jun: '06', juni: '06', june: '06',
    jul: '07', juli: '07', july: '07',
    agu: '08', agust: '08', agustus: '08', aug: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    okt: '10', oktober: '10', oct: '10', october: '10',
    nov: '11', november: '11',
    des: '12', desember: '12', dec: '12', december: '12',
  };

  const dMonY = s.match(/^(\d{1,2})[\s-]+([a-zA-Z]+)[\s-]+(\d{2,4})$/);
  if (dMonY) {
    const d = dMonY[1].padStart(2, '0');
    const m = monthMap[dMonY[2].toLowerCase()];
    let y = dMonY[3];
    if (y.length === 2) y = `20${y}`;
    if (m) return `${y}-${m}-${d}`;
  }

  return null;
}
