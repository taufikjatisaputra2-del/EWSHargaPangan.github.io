import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { QuickInputView } from './components/QuickInputView';
import { buildSlideDeck, ReportPreviewView } from './components/ReportPreviewView';
import { SettingsView } from './components/SettingsView';
import { SummaryView } from './components/SummaryView';
import { DEFAULT_COMMODITIES, DEFAULT_REPORT_CONFIG } from './data/defaultData';
import { Commodity, ReportConfig } from './types/ews';
import { formatDateLongIndo } from './utils/ewsCalculations';

type ActiveTab = 'input' | 'preview' | 'summary' | 'settings';

const STORAGE_KEY_V1 = 'ews_harga_pangan_state_v1';

interface PersistedState {
  config: ReportConfig;
  commodities: Commodity[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_V1);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.config && Array.isArray(parsed?.commodities) && parsed.commodities.length > 0) {
        return {
          config: { ...DEFAULT_REPORT_CONFIG, ...parsed.config },
          commodities: parsed.commodities,
        };
      }
    }
  } catch {
    // Fall back to default dataset
  }
  return {
    config: DEFAULT_REPORT_CONFIG,
    commodities: DEFAULT_COMMODITIES,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [config, setConfig] = useState<ReportConfig>(initial.config);
  const [commodities, setCommodities] = useState<Commodity[]>(initial.commodities);
  const [activeTab, setActiveTab] = useState<ActiveTab>('input');
  const [selectedSlideKey, setSelectedSlideKey] = useState<string>('cover');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_V1, JSON.stringify({ config, commodities }));
    } catch {
      // Ignore storage quota errors
    }
  }, [config, commodities]);

  const handleUpdateCommodity = (id: string, patch: Partial<Commodity>) => {
    setCommodities((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleAddCommodity = (newCommodity: Commodity) => {
    setCommodities((prev) => [...prev, newCommodity]);
  };

  const handleDeleteCommodity = (id: string) => {
    setCommodities((prev) => prev.filter((c) => c.id !== id));
  };

  const handleBatchUpdateLatestDate = (
    date: string,
    pricesById: Record<string, number>,
    updateBannerDate: boolean
  ) => {
    setCommodities((prev) =>
      prev.map((c) => {
        const newPrice = pricesById[c.id];
        if (!newPrice || !Number.isFinite(newPrice) || newPrice <= 0) return c;
        const map = new Map<string, number>();
        for (const pt of c.prices) map.set(pt.date, pt.price);
        map.set(date, newPrice);
        const merged = Array.from(map.entries())
          .map(([d, price]) => ({ date: d, price }))
          .sort((a, b) => a.date.localeCompare(b.date));
        return { ...c, prices: merged };
      })
    );
    if (updateBannerDate) {
      setConfig((prev) => ({
        ...prev,
        updateDateLabel: `Update data : ${formatDateLongIndo(date)}`,
      }));
    }
  };

  const handleJumpToSlide = (commodityId: string) => {
    setCommodities((prev) =>
      prev.map((c) => (c.id === commodityId ? { ...c, enabled: true } : c))
    );
    setSelectedSlideKey(`commodity:${commodityId}`);
    setActiveTab('preview');
  };

  const handleUpdateConfig = (patch: Partial<ReportConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_REPORT_CONFIG);
    setCommodities(DEFAULT_COMMODITIES);
    setSelectedSlideKey('cover');
  };

  const handleImportBackup = (data: { config: ReportConfig; commodities: Commodity[] }) => {
    setConfig({ ...DEFAULT_REPORT_CONFIG, ...data.config });
    setCommodities(data.commodities);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const printSlides = useMemo(() => buildSlideDeck(config, commodities), [config, commodities]);

  const navItems: Array<{ key: ActiveTab; label: string }> = [
    { key: 'input', label: 'Input Harga & HET' },
    { key: 'preview', label: 'Pratinjau Laporan' },
    { key: 'summary', label: 'Ringkasan Status' },
    { key: 'settings', label: 'Pengaturan' },
  ];

  return (
    <>
      {/* Interactive Application Shell (hidden when printing PDF) */}
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col no-print">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => setActiveTab('input')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
            >
              EWS Harga Pangan
            </button>

            {/* Zone 2: 4 single-line text navigation links */}
            <nav
              aria-label="Navigasi utama"
              className="flex items-center gap-6 overflow-x-auto"
            >
              {navItems.map((item) => {
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-sky-600 text-sky-700 font-semibold'
                        : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: 1 Primary CTA Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handlePrintReport}
                className="h-9 px-4 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1">
          {activeTab === 'input' && (
            <QuickInputView
              commodities={commodities}
              onUpdateCommodity={handleUpdateCommodity}
              onAddCommodity={handleAddCommodity}
              onDeleteCommodity={handleDeleteCommodity}
              onBatchUpdateLatestDate={handleBatchUpdateLatestDate}
              onJumpToSlide={handleJumpToSlide}
            />
          )}

          {activeTab === 'preview' && (
            <ReportPreviewView
              config={config}
              commodities={commodities}
              selectedSlideKey={selectedSlideKey}
              onSelectSlideKey={setSelectedSlideKey}
              onPrintReport={handlePrintReport}
            />
          )}

          {activeTab === 'summary' && (
            <SummaryView commodities={commodities} onJumpToSlide={handleJumpToSlide} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              config={config}
              commodities={commodities}
              onUpdateConfig={handleUpdateConfig}
              onUpdateCommodity={handleUpdateCommodity}
              onResetDefaults={handleResetDefaults}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>
      </div>

      {/* Print-Only 16:9 Presentation Deck (1 slide per landscape PDF page) */}
      <div className="hidden print-only-deck">
        {printSlides.map((s) => (
          <div key={s.key} className="print-slide-page">
            {s.render()}
          </div>
        ))}
      </div>
    </>
  );
}
