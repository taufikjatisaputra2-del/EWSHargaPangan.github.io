import React, { useEffect, useRef, useState } from 'react';
import { Globe, Mail, MapPin, Phone, Scale } from 'lucide-react';
import { BAPANAS_INDICATOR_TABLE } from '../../data/defaultData';
import { Commodity, ReportConfig } from '../../types/ews';
import { computeCommodityMetrics, formatHapHeaderText } from '../../utils/ewsCalculations';
import { AgencyEmblemSvg, CommodityVisual } from '../CommodityVisual';
import { EwsChartSvg } from '../EwsChartSvg';

interface ScaledSlideFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Renders a canonical 1280x720 (16:9) slide and smoothly scales it to fit its container width.
 */
export const ScaledSlideFrame: React.FC<ScaledSlideFrameProps> = ({ children, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / 1280);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[16/9] overflow-hidden bg-[#009FE3] ${className}`}
    >
      <div
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="absolute top-0 left-0"
      >
        {children}
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 1: COVER SLIDE
============================================================================ */
export const CoverSlide: React.FC<{
  config: ReportConfig;
  commodities: Commodity[];
}> = ({ config, commodities }) => {
  const active = commodities.filter((c) => c.enabled);
  const hexPool = active.slice(0, 11);

  // Honeycomb coordinates matching Page 1 of the attached PDF (1280x720 canvas)
  // Hexagon size: 176px wide x 154px tall
  const hexPositions: Array<{ left: number; top: number }> = [
    { left: 26, top: 185 },   // 0: row 1 left (eggs)
    { left: 26, top: 365 },   // 1: row 2 left (garlic)
    { left: 170, top: 275 },  // 2: col 2 mid (shallots)
    { left: 170, top: 455 },  // 3: col 2 bottom (beef)
    { left: 365, top: 185 },  // 4: center-left top (rice)
    { left: 365, top: 365 },  // 5: center-left mid (sugar)
    { left: 525, top: 275 },  // 6: center mid (corn)
    { left: 525, top: 455 },  // 7: center bottom (chicken)
    { left: 710, top: 365 },  // 8: center-right mid (cooking oil)
    { left: 875, top: 275 },  // 9: right-mid (soybean)
    { left: 875, top: 455 },  // 10: right-bottom (curly chili)
    { left: 1055, top: 185 }, // 11: far right top (cayenne)
    { left: 1055, top: 365 }, // 12: far right mid (red chili)
  ];

  // Reorder commodities nicely for cover honeycomb when default 14 exist
  const orderedForHex =
    hexPool.length >= 11
      ? [
          active.find((c) => c.iconKey === 'telur') ?? hexPool[0],
          active.find((c) => c.iconKey === 'bawang_putih') ?? hexPool[1],
          active.find((c) => c.iconKey === 'bawang_merah') ?? hexPool[2],
          active.find((c) => c.iconKey === 'daging_sapi') ?? hexPool[3],
          active.find((c) => c.iconKey === 'beras') ?? hexPool[4],
          active.find((c) => c.iconKey === 'gula') ?? hexPool[5],
          active.find((c) => c.iconKey === 'jagung') ?? hexPool[6],
          active.find((c) => c.iconKey === 'daging_ayam') ?? hexPool[7],
          active.find((c) => c.iconKey === 'minyak') ?? hexPool[8],
          active.find((c) => c.iconKey === 'kedelai') ?? hexPool[9],
          active.find((c) => c.iconKey === 'cabai_besar') ?? hexPool[10],
          active.find((c) => c.iconKey === 'cabai_rawit') ?? active[11] ?? hexPool[0],
          active.find((c) => c.iconKey === 'cabai_keriting') ?? active[12] ?? hexPool[1],
        ]
      : hexPositions.slice(0, Math.min(hexPool.length, 13)).map((_, i) => hexPool[i]);

  return (
    <div className="w-[1280px] h-[720px] bg-[#009FE3] text-slate-950 flex flex-col justify-between relative overflow-hidden">
      {/* Header Title Block */}
      <div className="pt-7 px-10 text-center z-10">
        <h1 className="font-display text-[56px] font-medium tracking-tight leading-none text-slate-950">
          {config.reportTitle || 'Early Detection Harga Pangan'}
        </h1>
        <p className="mt-2.5 text-[28px] font-bold text-slate-950 leading-tight">
          {config.periodLabel}
        </p>
        <p className="mt-1.5 text-[16px] font-bold text-slate-950">
          {config.updateDateLabel}
        </p>
      </div>

      {/* Honeycomb Hexagon Visual Collage */}
      <div className="absolute inset-0 pointer-events-none">
        {orderedForHex.map((c, idx) => {
          const pos = hexPositions[idx];
          if (!pos || !c) return null;
          return (
            <div
              key={`${c.id}-${idx}`}
              style={{
                left: pos.left,
                top: pos.top,
                width: 196,
                height: 170,
                clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
              }}
              className="absolute shadow-sm bg-white"
            >
              <CommodityVisual
                iconKey={c.iconKey}
                name={c.name}
                customImageUrl={c.customImageUrl}
                className="w-full h-full"
              />
            </div>
          );
        })}
      </div>

      {/* White Footer Identity Bar */}
      <div className="bg-white h-[106px] px-10 flex items-center justify-between gap-6 z-10 border-t border-sky-200">
        <div className="flex items-center gap-4 shrink-0">
          {config.agencyLogoUrl ? (
            <img
              src={config.agencyLogoUrl}
              alt={config.agencyName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 object-contain"
            />
          ) : (
            <AgencyEmblemSvg className="w-14 h-14 shrink-0" />
          )}
          <div className="text-[20px] font-medium leading-snug text-slate-900 max-w-[270px]">
            {config.agencyName}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-5 flex-1 max-w-[780px] text-center text-[11.5px] text-slate-800">
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <MapPin className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight line-clamp-3">{config.agencyAddress}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <Phone className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight whitespace-pre-line">{config.agencyPhone}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <Mail className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight break-all">{config.agencyEmail}</span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <span className="w-7 h-7 rounded-full border-2 border-slate-900 flex items-center justify-center">
              <Globe className="w-3.5 h-3.5" />
            </span>
            <span className="leading-tight">{config.agencyWebsite}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 2: DASAR HUKUM
============================================================================ */
export const LegalSlide: React.FC = () => {
  return (
    <div className="w-[1280px] h-[720px] bg-[#009FE3] text-slate-950 px-12 py-11 flex flex-col">
      <div className="flex items-center gap-5 mb-9">
        <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center text-white shrink-0">
          <Scale className="w-11 h-11" strokeWidth={1.8} />
        </div>
        <h2 className="font-display text-[36px] font-medium tracking-tight text-slate-950">
          Dasar Hukum Penyusunan Data dan Informasi Harga Pangan
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-10 flex-1">
        {/* Left Column */}
        <div className="flex flex-col items-center">
          <div className="w-full bg-white rounded-3xl px-8 py-6 text-center shadow-sm mb-8">
            <p className="text-[20px] font-bold leading-snug text-slate-950">
              UNDANG-UNDANG REPUBLIK INDONESIA
              <br />
              NOMOR 18 TAHUN 2012
              <br />
              TENTANG
              <br />
              PANGAN
            </p>
          </div>
          <div className="px-4 text-center space-y-8 text-[21px] leading-relaxed text-slate-950">
            <div>
              <p className="font-bold mb-1">Pasal 114</p>
              <p>
                Pemerintah dan Pemerintah daerah wajib membangun, menyusun dan mengembangkan{' '}
                <em className="font-bold">sistem informasi pangan yang terintegrasi</em>
              </p>
            </div>
            <div>
              <p className="font-bold mb-1">Pasal 115</p>
              <p>
                Pusat data dan informasi Pangan menyediakan data dan informasi paling sedikit
                mengenai <em className="font-bold">harga</em>.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col items-center">
          <div className="w-full bg-white rounded-3xl px-8 py-6 text-center shadow-sm mb-8">
            <p className="text-[20px] font-bold leading-snug text-slate-950">
              PERATURAN PEMERINTAH REPUBLIK INDONESIA
              <br />
              NOMOR 17 TAHUN 2015
              <br />
              TENTANG
              <br />
              KETAHANAN PANGAN DAN GIZI
            </p>
          </div>
          <div className="px-4 text-center space-y-8 text-[21px] leading-relaxed text-slate-950">
            <div>
              <p className="font-bold mb-1">Pasal 76</p>
              <p>
                Sistem Informasi Pangan dan Gizi mencakup pengumpulan, pengolahan, penganalisisan,
                penyimpanan, dan penyajian dan penyebaran{' '}
                <em className="font-bold">data dan informasi tentang Pangan dan Gizi.</em>
              </p>
            </div>
            <div>
              <p className="font-bold mb-1">Pasal 77</p>
              <p>
                Data dan informasi Pangan dan Gizi paling sedikit memuat{' '}
                <em className="font-bold">harga.</em>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDE 3: INDIKATOR STABILITAS HARGA & JENIS PANGAN
============================================================================ */
export const IndicatorSlide: React.FC = () => {
  const stapleItems = [
    { no: 1, label: 'Beras', icon: 'beras' as const },
    { no: 2, label: 'Jagung', icon: 'jagung' as const },
    { no: 3, label: 'Kedelai', icon: 'kedelai' as const },
    { no: 4, label: 'Gula Konsumsi', icon: 'gula' as const },
    { no: 5, label: 'Bawang', icon: 'bawang_merah' as const },
    { no: 6, label: 'Telur Unggas', icon: 'telur' as const },
    { no: 7, label: 'Daging Ruminansia', icon: 'daging_sapi' as const },
    { no: 8, label: 'Daging Unggas', icon: 'daging_ayam' as const },
    { no: 9, label: 'Cabai', icon: 'cabai_keriting' as const },
  ];

  const safetyItems = [
    { label: 'Ikan Segar', icon: 'lainnya' as const },
    { label: 'Minyak Goreng', icon: 'minyak' as const },
    { label: 'Garam Konsumsi', icon: 'gula' as const },
    { label: 'Tepung Terigu', icon: 'tepung' as const },
  ];

  return (
    <div className="w-[1280px] h-[720px] bg-[#009FE3] text-slate-950 px-7 py-4 flex gap-5 overflow-hidden">
      {/* Left Half: Bapanas Indicator Table */}
      <div className="w-[61%] flex flex-col min-h-0">
        <h2 className="font-display text-[25px] font-bold text-center leading-tight mb-2 text-slate-950">
          INDIKATOR STABILITAS HARGA TINGKAT KONSUMEN
        </h2>

        <div className="bg-white rounded-xl p-2.5 shadow-sm flex-1 min-h-0 flex flex-col justify-between">
          <table className="w-full border-collapse text-[9.2px] leading-[1.25]">
            <thead>
              <tr className="bg-slate-100 text-slate-900">
                <th className="border border-slate-300 px-1 py-1 text-center w-6" rowSpan={2}>
                  No
                </th>
                <th className="border border-slate-300 px-1.5 py-1 text-left w-[112px]" rowSpan={2}>
                  Komoditas
                </th>
                <th className="border border-slate-300 px-1 py-0.5 text-center" colSpan={3}>
                  Stabilitas Harga
                </th>
                <th className="border border-slate-300 px-1 py-1 text-center w-[108px]" rowSpan={2}>
                  HET/HAP (Rp/kg)
                </th>
                <th className="border border-slate-300 px-1.5 py-1 text-left" rowSpan={2}>
                  Keterangan
                </th>
              </tr>
              <tr className="text-[8.8px]">
                <th className="border border-slate-300 px-1 py-0.5 bg-[#43B02A] text-white w-[88px]">
                  Aman
                </th>
                <th className="border border-slate-300 px-1 py-0.5 bg-[#D8DF20] text-slate-950 w-[90px]">
                  Waspada
                </th>
                <th className="border border-slate-300 px-1 py-0.5 bg-[#E52421] text-white w-[90px]">
                  Segera Diintervensi
                </th>
              </tr>
            </thead>
            <tbody>
              {BAPANAS_INDICATOR_TABLE.map((row) => (
                <tr key={row.no} className="even:bg-slate-50/70">
                  <td className="border border-slate-300 px-1 py-[4px] text-center font-medium">
                    {row.no}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-[4px] font-semibold text-slate-900">
                    {row.komoditas}
                  </td>
                  <td className="border border-slate-300 px-1 py-[4px] text-slate-800">
                    {row.aman}
                  </td>
                  <td className="border border-slate-300 px-1 py-[4px] text-slate-800">
                    {row.waspada}
                  </td>
                  <td className="border border-slate-300 px-1 py-[4px] text-slate-800">
                    {row.intervensi}
                  </td>
                  <td className="border border-slate-300 px-1 py-[4px] text-center font-mono-num font-semibold">
                    {row.hetHap}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-[4px] text-slate-700">
                    {row.keterangan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-1.5 pt-1 border-t border-slate-200 flex items-center justify-between text-[8.5px] text-slate-600">
            <span>
              Keterangan: Mengacu Peraturan Bapanas No. 7/2023, No. 5/2022, No. 17/2023, No. 6/2024,
              No. 12/2024, dan Kep. Bapanas No. 299/2025.
            </span>
            <span className="font-bold text-slate-800 whitespace-nowrap ml-2">
              Sumber : Badan Pangan Nasional
            </span>
          </div>
        </div>
      </div>

      {/* Right Half: Jenis Pangan */}
      <div className="w-[39%] flex flex-col justify-between min-h-0">
        <div className="bg-white rounded-3xl px-5 py-3 text-center shadow-sm">
          <h3 className="font-display text-[23px] font-bold text-slate-950 leading-none">
            Jenis Pangan
          </h3>
          <p className="text-[14.5px] font-medium text-slate-800 mt-1">
            Untuk Ketersediaan dan Stabilisasi Harga
          </p>
        </div>

        <div className="grid grid-cols-3 gap-x-3 gap-y-3 my-2">
          {stapleItems.map((item) => (
            <div key={item.no} className="flex flex-col items-center text-center">
              <div className="relative">
                <span className="absolute -left-2.5 -top-1 w-6 h-6 rounded-full bg-[#3FA535] text-white text-[12px] font-bold flex items-center justify-center shadow z-10">
                  {item.no}
                </span>
                <CommodityVisual
                  iconKey={item.icon}
                  name={item.label}
                  variant="thumb"
                  className="w-[74px] h-[74px] border-2 border-white shadow-sm"
                />
              </div>
              <span className="mt-1 text-[13.5px] font-semibold text-slate-950 leading-tight">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2.5 bg-white/15 border border-white/70 rounded-xl px-3.5 py-2 text-slate-950">
          <span className="text-[24px] font-bold text-white leading-none">+</span>
          <p className="text-[13px] font-medium leading-snug">
            Jenis pangan untuk pengawasan mutu dan keamanan pangan segar sesuai dengan UU 18/2012
            Pasal 108
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2.5 pt-1">
          {safetyItems.map((item) => (
            <div key={item.label} className="flex flex-col items-center text-center">
              <CommodityVisual
                iconKey={item.icon}
                name={item.label}
                variant="thumb"
                className="w-14 h-14 border-2 border-white shadow-sm"
              />
              <span className="mt-1 text-[12px] font-semibold text-slate-950 leading-tight">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   SLIDES 4-17: COMMODITY EARLY DETECTION CHART SLIDE
============================================================================ */
export const CommoditySlide: React.FC<{ commodity: Commodity }> = ({ commodity }) => {
  const metrics = computeCommodityMetrics(commodity);
  const hapText = formatHapHeaderText(commodity);
  const isModelA = commodity.waspadaPct === 0;

  return (
    <div className="w-[1280px] h-[720px] bg-[#009FE3] text-slate-950 px-8 pt-4 pb-6 flex flex-col justify-between">
      {/* Top Header Band */}
      <div className="flex items-start justify-between gap-6 px-4">
        {/* Left/Center Title, HAP, Regulation & Traffic-Light Legend */}
        <div className="flex-1 flex flex-col items-center text-center pt-1">
          <h2 className="font-display text-[32px] font-bold tracking-tight text-slate-950 leading-none">
            Early Detection Harga Pangan
          </h2>

          {/* HAP / HET Display */}
          <div className="mt-3 flex items-center justify-center gap-3">
            {commodity.hasHap && <span className="w-10 h-[3px] bg-[#0F3D6E] inline-block" />}
            <span className="text-[27px] font-medium text-slate-950 leading-none font-mono-num">
              {hapText}
            </span>
          </div>

          {/* Regulation */}
          {commodity.hasHap && commodity.regulation && (
            <p className="mt-2 text-[15px] font-medium text-slate-950 max-w-[540px] leading-snug">
              {commodity.regulation}
            </p>
          )}

          {/* Traffic-Light Threshold Bar */}
          {commodity.hasHap && (
            <div className="mt-3 w-[380px]">
              <div className="grid grid-cols-3 h-[26px] border-b-2 border-slate-900 text-[13.5px] font-semibold leading-none">
                <div className="bg-[#73C947] flex items-center justify-center text-slate-950">
                  Aman
                </div>
                <div className="bg-[#D8DF20] flex items-center justify-center text-slate-950">
                  Waspada
                </div>
                <div className="bg-[#E52421] flex items-center justify-center text-slate-950">
                  Segera Diintervensi
                </div>
              </div>

              {/* Dots and threshold labels aligned cleanly below */}
              {isModelA ? (
                <div className="relative h-6 text-[13px] font-semibold text-slate-950">
                  <div className="absolute left-[33.33%] -translate-x-1/2 -top-[6px] flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                    <span className="mt-0.5">{commodity.hapLabel}</span>
                  </div>
                  <div className="absolute left-[66.66%] -translate-x-1/2 -top-[6px] flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                    <span className="mt-0.5">+{commodity.intervensiPct}%</span>
                  </div>
                </div>
              ) : (
                <div className="relative h-6 text-[13px] font-semibold text-slate-950">
                  <div className="absolute left-[16.66%] -translate-x-1/2 -top-[6px] flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                    <span className="mt-0.5">{commodity.hapLabel}</span>
                  </div>
                  <div className="absolute left-[33.33%] -translate-x-1/2 -top-[6px] flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                    <span className="mt-0.5">+{commodity.waspadaPct}%</span>
                  </div>
                  <div className="absolute left-[66.66%] -translate-x-1/2 -top-[6px] flex flex-col items-center">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-950" />
                    <span className="mt-0.5">+{commodity.intervensiPct}%</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Commodity Photo & Uppercase Title */}
        <div className="w-[300px] shrink-0 flex flex-col items-center">
          <div className="w-[290px] h-[168px] bg-white shadow-sm overflow-hidden">
            <CommodityVisual
              iconKey={commodity.iconKey}
              name={commodity.name}
              customImageUrl={commodity.customImageUrl}
              className="w-full h-full"
            />
          </div>
          <p className="mt-2 text-[22px] font-medium tracking-wide text-slate-950 uppercase text-center leading-tight">
            {commodity.name}
          </p>
        </div>
      </div>

      {/* Bottom White Chart Card */}
      <div className="bg-white w-full h-[462px] mt-2 shadow-sm overflow-hidden">
        <EwsChartSvg commodity={commodity} metrics={metrics} />
      </div>
    </div>
  );
};
