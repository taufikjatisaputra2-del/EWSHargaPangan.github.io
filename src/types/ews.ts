export type StabilityStatus = 'aman' | 'waspada' | 'intervensi' | 'no_hap';

export type CommodityUnit = 'KG' | 'LITER';

export type CommodityIconKey =
  | 'beras'
  | 'jagung'
  | 'kedelai'
  | 'minyak'
  | 'gula'
  | 'bawang_merah'
  | 'bawang_putih'
  | 'telur'
  | 'daging_ayam'
  | 'daging_sapi'
  | 'cabai_keriting'
  | 'cabai_besar'
  | 'cabai_rawit'
  | 'tepung'
  | 'lainnya';

export interface PricePoint {
  date: string; // ISO YYYY-MM-DD
  price: number;
}

export interface Commodity {
  id: string;
  name: string;
  unit: CommodityUnit;
  hasHap: boolean;
  hapLabel: 'HAP' | 'HET';
  hapMin: number; // Same as hapMax when single value
  hapMax: number; // Upper reference bound used for threshold calculation
  /**
   * Percentage above hapMax where "Waspada" starts.
   * 0 = Waspada starts immediately above HAP (e.g. Beras Medium: Aman <= HAP, Waspada > HAP s/d +5%).
   * >0 = Aman extends up to HAP + waspadaPct% (e.g. Jagung: Aman <= +10%, Waspada +10%..+20%).
   */
  waspadaPct: number;
  /**
   * Percentage above hapMax where "Segera Diintervensi" starts.
   */
  intervensiPct: number;
  regulation: string;
  yAxisAuto: boolean;
  yMin?: number;
  yMax?: number;
  yStep?: number;
  iconKey: CommodityIconKey;
  customImageUrl?: string;
  enabled: boolean;
  prices: PricePoint[];
}

export interface ReportConfig {
  reportTitle: string;
  periodLabel: string;
  updateDateLabel: string;
  agencyName: string;
  agencyAddress: string;
  agencyPhone: string;
  agencyEmail: string;
  agencyWebsite: string;
  agencyLogoUrl?: string;
  includeCoverSlide: boolean;
  includeLegalSlide: boolean;
  includeIndicatorSlide: boolean;
}

export interface CommodityMetrics {
  latestPrice: number | null;
  latestDate: string | null;
  previousPrice: number | null;
  priceDelta: number | null;
  averagePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  waspadaThreshold: number | null;
  intervensiThreshold: number | null;
  status: StabilityStatus;
  deviationFromHapPct: number | null;
}
