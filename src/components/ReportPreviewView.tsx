import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  LayoutTemplate,
  Loader2,
  Printer,
} from 'lucide-react';
import { Commodity, ReportConfig } from '../types/ews';
import { computeCommodityMetrics, getStatusLabel } from '../utils/ewsCalculations';
import {
  CommoditySlide,
  CoverSlide,
  IndicatorSlide,
  LegalSlide,
  ScaledSlideFrame,
} from './slides/ReportSlides';

interface ReportPreviewViewProps {
  config: ReportConfig;
  commodities: Commodity[];
  selectedSlideKey: string;
  onSelectSlideKey: (key: string) => void;
  onPrintReport: () => void;
}

export interface SlideEntry {
  key: string;
  title: string;
  subtitle?: string;
  statusTag?: 'aman' | 'waspada' | 'intervensi' | 'no_hap';
  render: () => React.ReactNode;
}

export function buildSlideDeck(config: ReportConfig, commodities: Commodity[]): SlideEntry[] {
  const slides: SlideEntry[] = [];

  if (config.includeCoverSlide) {
    slides.push({
      key: 'cover',
      title: 'Sampul Laporan',
      subtitle: config.periodLabel,
      render: () => <CoverSlide config={config} commodities={commodities} />,
    });
  }

  if (config.includeLegalSlide) {
    slides.push({
      key: 'legal',
      title: 'Dasar Hukum',
      subtitle: 'UU 18/2012 & PP 17/2015',
      render: () => <LegalSlide />,
    });
  }

  if (config.includeIndicatorSlide) {
    slides.push({
      key: 'indicator',
      title: 'Indikator Stabilitas Harga',
      subtitle: 'Tabel Bapanas & Jenis Pangan',
      render: () => <IndicatorSlide />,
    });
  }

  for (const c of commodities) {
    if (!c.enabled) continue;
    const m = computeCommodityMetrics(c);
    slides.push({
      key: `commodity:${c.id}`,
      title: c.name,
      subtitle: getStatusLabel(m.status),
      statusTag: m.status,
      render: () => <CommoditySlide commodity={c} />,
    });
  }

  return slides;
}

export const ReportPreviewView: React.FC<ReportPreviewViewProps> = ({
  config,
  commodities,
  selectedSlideKey,
  onSelectSlideKey,
  onPrintReport,
}) => {
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [exportError, setExportError] = useState<string | null>(null);
  const exportContainerRef = useRef<HTMLDivElement>(null);

  const slides = useMemo(() => buildSlideDeck(config, commodities), [config, commodities]);

  const currentIdx = useMemo(() => {
    const idx = slides.findIndex((s) => s.key === selectedSlideKey);
    return idx >= 0 ? idx : 0;
  }, [slides, selectedSlideKey]);

  const activeSlide = slides[currentIdx] ?? slides[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== 'single') return;
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'ArrowRight' && currentIdx < slides.length - 1) {
        onSelectSlideKey(slides[currentIdx + 1].key);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        onSelectSlideKey(slides[currentIdx - 1].key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, currentIdx, slides, onSelectSlideKey]);

  const handleDownloadPdf = async () => {
    if (slides.length === 0 || isExportingPdf) return;
    setExportError(null);
    setIsExportingPdf(true);
    setExportProgress({ current: 0, total: slides.length });

    try {
      // Wait for offscreen 1280x720 slides to mount & paint
      await new Promise((resolve) => setTimeout(resolve, 180));

      const container = exportContainerRef.current;
      if (!container) throw new Error('Kontainer ekspor tidak ditemukan.');
      const slideNodes = Array.from(
        container.querySelectorAll<HTMLElement>('[data-pdf-slide="true"]')
      );
      if (slideNodes.length === 0) throw new Error('Tidak ada slide untuk diekspor.');

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1280, 720],
        hotfixes: ['px_scaling'],
      });

      for (let i = 0; i < slideNodes.length; i++) {
        setExportProgress({ current: i + 1, total: slideNodes.length });
        const node = slideNodes[i];

        let imgData: string;
        try {
          imgData = await toJpeg(node, {
            width: 1280,
            height: 720,
            pixelRatio: 1.5,
            quality: 0.94,
            backgroundColor: '#009FE3',
          });
        } catch {
          // Retry with skipFonts if external stylesheet font reading is blocked
          imgData = await toJpeg(node, {
            width: 1280,
            height: 720,
            pixelRatio: 1.5,
            quality: 0.94,
            backgroundColor: '#009FE3',
            skipFonts: true,
          });
        }

        if (i > 0) {
          pdf.addPage([1280, 720], 'landscape');
        }
        pdf.addImage(imgData, 'JPEG', 0, 0, 1280, 720);
      }

      const safePeriod = (config.periodLabel || 'Laporan')
        .trim()
        .replace(/[^a-zA-Z0-9\s-_]/g, '')
        .replace(/\s+/g, '-');
      pdf.save(`EWS-Harga-Pangan-${safePeriod}.pdf`);
    } catch {
      setExportError(
        'Gagal mengunduh PDF secara langsung. Silakan gunakan tombol Cetak lalu pilih Save as PDF.'
      );
    } finally {
      setIsExportingPdf(false);
      setExportProgress(null);
    }
  };

  const statusTextClass = (tag?: SlideEntry['statusTag']) => {
    switch (tag) {
      case 'aman':
        return 'text-emerald-700';
      case 'waspada':
        return 'text-amber-700';
      case 'intervensi':
        return 'text-red-700';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 flex flex-col lg:flex-row gap-6">
      {/* Left Slide Navigator Sidebar */}
      <aside className="w-full lg:w-[270px] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[calc(100vh-140px)]">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Daftar Slide ({slides.length})
          </span>
          <span className="text-[11px] text-slate-500">16:9 Lanskap</span>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
          {slides.map((s, idx) => {
            const isSelected = viewMode === 'single' && s.key === activeSlide?.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  onSelectSlideKey(s.key);
                  setViewMode('single');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-start gap-2.5 ${
                  isSelected
                    ? 'bg-sky-50 text-sky-900 border border-sky-200'
                    : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                }`}
              >
                <span className="font-mono-num text-[11px] font-semibold text-slate-400 pt-0.5 w-5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{s.title}</div>
                  {s.subtitle && (
                    <div className={`text-[11px] truncate ${statusTextClass(s.statusTag)}`}>
                      {s.subtitle}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Slide Canvas Stage */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Stage Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'single'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                Satu Slide
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 transition-colors ${
                  viewMode === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Semua Slide ({slides.length})
              </button>
            </div>

            {viewMode === 'single' && activeSlide && (
              <span className="text-xs text-slate-500 font-mono-num">
                Halaman {currentIdx + 1} / {slides.length}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'single' && (
              <>
                <button
                  type="button"
                  disabled={currentIdx <= 0}
                  onClick={() => onSelectSlideKey(slides[currentIdx - 1].key)}
                  className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={currentIdx >= slides.length - 1}
                  onClick={() => onSelectSlideKey(slides[currentIdx + 1].key)}
                  className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  Berikutnya
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              disabled={slides.length === 0 || isExportingPdf}
              onClick={handleDownloadPdf}
              className="h-9 px-4 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {exportProgress
                    ? `Membuat PDF (${exportProgress.current}/${exportProgress.total})...`
                    : 'Membuat PDF...'}
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Unduh PDF (Semua Slide)
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPrintReport}
              className="h-9 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak
            </button>
          </div>
        </div>

        {exportError && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg px-4 py-2.5">
            {exportError}
          </div>
        )}

        {/* Slide Renderer */}
        {slides.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-600">
            Tidak ada slide aktif. Aktifkan minimal satu komoditas atau slide pembuka di Pengaturan.
          </div>
        ) : viewMode === 'single' && activeSlide ? (
          <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm bg-[#009FE3]">
            <ScaledSlideFrame>{activeSlide.render()}</ScaledSlideFrame>
          </div>
        ) : (
          <div className="space-y-6">
            {slides.map((s, idx) => (
              <div
                key={s.key}
                className="border border-slate-300 rounded-xl overflow-hidden shadow-sm bg-white"
              >
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Slide {idx + 1} · {s.title}
                  </span>
                  {s.subtitle && <span>{s.subtitle}</span>}
                </div>
                <ScaledSlideFrame>{s.render()}</ScaledSlideFrame>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Offscreen 1280x720 deck mounted only during direct PDF export */}
      {isExportingPdf && (
        <div
          ref={exportContainerRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-100000px',
            top: 0,
            width: 1280,
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          {slides.map((s) => (
            <div key={s.key} data-pdf-slide="true" className="w-[1280px] h-[720px] overflow-hidden">
              {s.render()}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
