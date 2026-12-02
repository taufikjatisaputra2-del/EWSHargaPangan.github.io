import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  ClipboardPaste,
  Eye,
  FileSpreadsheet,
  ImagePlus,
  LineChart,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Commodity, CommodityIconKey, CommodityUnit, PricePoint } from '../types/ews';
import {
  computeCommodityMetrics,
  formatDateLongIndo,
  formatRupiahDot,
  getStatusLabel,
  parseFlexibleDate,
  parseNumericPrice,
  sortPricesAsc,
} from '../utils/ewsCalculations';
import { EwsChartSvg } from './EwsChartSvg';

interface QuickInputViewProps {
  commodities: Commodity[];
  onUpdateCommodity: (id: string, patch: Partial<Commodity>) => void;
  onAddCommodity: (newCommodity: Commodity) => void;
  onDeleteCommodity: (id: string) => void;
  onBatchUpdateLatestDate: (date: string, pricesById: Record<string, number>, updateBannerDate: boolean) => void;
  onJumpToSlide: (commodityId: string) => void;
}

const STATUS_STYLE = {
  aman: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  waspada: 'text-amber-800 bg-amber-50 border-amber-200',
  intervensi: 'text-red-700 bg-red-50 border-red-200',
  no_hap: 'text-slate-600 bg-slate-100 border-slate-200',
};

export const QuickInputView: React.FC<QuickInputViewProps> = ({
  commodities,
  onUpdateCommodity,
  onAddCommodity,
  onDeleteCommodity,
  onBatchUpdateLatestDate,
  onJumpToSlide,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Batch daily entry state
  const todayIso = new Date().toISOString().slice(0, 10);
  const [batchDate, setBatchDate] = useState(todayIso);
  const [batchPrices, setBatchPrices] = useState<Record<string, string>>({});
  const [syncUpdateLabel, setSyncUpdateLabel] = useState(true);

  // Paste CSV/Excel modal state
  const [pasteMode, setPasteMode] = useState<'single' | 'matrix'>('single');
  const [pasteTargetId, setPasteTargetId] = useState<string>(commodities[0]?.id ?? '');
  const [pasteReplaceExisting, setPasteReplaceExisting] = useState(false);
  const [pasteRaw, setPasteRaw] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  // Add commodity modal state
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState<CommodityUnit>('KG');
  const [newHasHap, setNewHasHap] = useState(true);
  const [newHapMin, setNewHapMin] = useState('15000');
  const [newHapMax, setNewHapMax] = useState('15000');
  const [newWaspadaPct, setNewWaspadaPct] = useState('10');
  const [newIntervensiPct, setNewIntervensiPct] = useState('20');
  const [newRegulation, setNewRegulation] = useState(
    'Peraturan Badan Pangan Nasional Republik Indonesia Nomor 12 tahun 2024'
  );
  const [newInitialPrice, setNewInitialPrice] = useState('15000');

  // Time-series drawer state
  const editingCommodity = useMemo(
    () => commodities.find((c) => c.id === editingId) ?? null,
    [commodities, editingId]
  );
  const [newPointDate, setNewPointDate] = useState(todayIso);
  const [newPointPrice, setNewPointPrice] = useState('');

  const filteredCommodities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return commodities;
    return commodities.filter((c) => c.name.toLowerCase().includes(q));
  }, [commodities, search]);

  const handleLatestPriceChange = (commodity: Commodity, rawVal: string) => {
    const parsed = parseNumericPrice(rawVal);
    if (parsed === null) return;
    const sorted = sortPricesAsc(commodity.prices);
    if (sorted.length === 0) {
      onUpdateCommodity(commodity.id, {
        prices: [{ date: todayIso, price: parsed }],
      });
      return;
    }
    const lastDate = sorted[sorted.length - 1].date;
    const updated = commodity.prices.map((p) =>
      p.date === lastDate ? { ...p, price: parsed } : p
    );
    onUpdateCommodity(commodity.id, { prices: updated });
  };

  const openBatchEntry = () => {
    const initial: Record<string, string> = {};
    let latestFound = todayIso;
    for (const c of commodities) {
      const m = computeCommodityMetrics(c);
      if (m.latestPrice !== null) initial[c.id] = String(m.latestPrice);
      if (m.latestDate && m.latestDate > latestFound) latestFound = m.latestDate;
    }
    // Suggest next day after latest dataset date
    const d = new Date(`${latestFound}T00:00:00Z`);
    if (!Number.isNaN(d.getTime())) {
      d.setUTCDate(d.getUTCDate() + 1);
      setBatchDate(d.toISOString().slice(0, 10));
    }
    setBatchPrices(initial);
    setShowBatchModal(true);
  };

  const submitBatchEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchDate) return;
    const numericMap: Record<string, number> = {};
    for (const [id, val] of Object.entries(batchPrices)) {
      const n = parseNumericPrice(val);
      if (n !== null) numericMap[id] = n;
    }
    onBatchUpdateLatestDate(batchDate, numericMap, syncUpdateLabel);
    setShowBatchModal(false);
  };

  const handleApplyPaste = () => {
    setPasteNotice(null);
    const lines = pasteRaw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setPasteNotice('Tempelkan minimal 1 baris data terlebih dahulu.');
      return;
    }

    if (pasteMode === 'single') {
      const target = commodities.find((c) => c.id === pasteTargetId);
      if (!target) return;
      const parsedPoints: PricePoint[] = [];
      for (const line of lines) {
        const cols = line.split(/\t|;|,(?=\s*[\dRp])/);
        if (cols.length < 2) continue;
        const d = parseFlexibleDate(cols[0]);
        const p = parseNumericPrice(cols[1]);
        if (d && p !== null) parsedPoints.push({ date: d, price: p });
      }
      if (parsedPoints.length === 0) {
        setPasteNotice(
          'Format tidak terbaca. Pastikan tiap baris berisi Tanggal lalu Harga (contoh: 24/11/2026[Tab]13.500).'
        );
        return;
      }

      const map = new Map<string, number>();
      if (!pasteReplaceExisting) {
        for (const pt of target.prices) map.set(pt.date, pt.price);
      }
      for (const pt of parsedPoints) map.set(pt.date, pt.price);

      const merged = Array.from(map.entries())
        .map(([date, price]) => ({ date, price }))
        .sort((a, b) => a.date.localeCompare(b.date));

      onUpdateCommodity(target.id, { prices: merged });
      setShowPasteModal(false);
      setPasteRaw('');
    } else {
      // Matrix mode: Header row with commodity names OR columns matching enabled commodities
      const rows = lines.map((l) => l.split(/\t|;/).map((c) => c.trim()));
      const headerRow = rows[0];
      const hasHeader = parseFlexibleDate(headerRow[0]) === null;
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const colToCommodityId: Array<string | null> = [];
      if (hasHeader) {
        for (let cIdx = 1; cIdx < headerRow.length; cIdx++) {
          const h = headerRow[cIdx].toLowerCase();
          const match = commodities.find(
            (cm) => cm.name.toLowerCase() === h || cm.name.toLowerCase().includes(h)
          );
          colToCommodityId.push(match ? match.id : null);
        }
      } else {
        for (let cIdx = 1; cIdx < rows[0].length; cIdx++) {
          colToCommodityId.push(commodities[cIdx - 1]?.id ?? null);
        }
      }

      const updatesById: Record<string, PricePoint[]> = {};
      let importedCount = 0;

      for (const row of dataRows) {
        const d = parseFlexibleDate(row[0]);
        if (!d) continue;
        for (let cIdx = 1; cIdx < row.length; cIdx++) {
          const cid = colToCommodityId[cIdx - 1];
          if (!cid) continue;
          const p = parseNumericPrice(row[cIdx]);
          if (p === null) continue;
          if (!updatesById[cid]) updatesById[cid] = [];
          updatesById[cid].push({ date: d, price: p });
          importedCount++;
        }
      }

      if (importedCount === 0) {
        setPasteNotice(
          'Tidak ada data valid yang terbaca. Kolom pertama harus berupa tanggal dan kolom berikutnya berupa harga.'
        );
        return;
      }

      for (const [cid, newPts] of Object.entries(updatesById)) {
        const existing = commodities.find((c) => c.id === cid);
        if (!existing) continue;
        const map = new Map<string, number>();
        if (!pasteReplaceExisting) {
          for (const pt of existing.prices) map.set(pt.date, pt.price);
        }
        for (const pt of newPts) map.set(pt.date, pt.price);
        const merged = Array.from(map.entries())
          .map(([date, price]) => ({ date, price }))
          .sort((a, b) => a.date.localeCompare(b.date));
        onUpdateCommodity(cid, { prices: merged });
      }

      setShowPasteModal(false);
      setPasteRaw('');
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPasteRaw(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleCreateCommodity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const minVal = parseNumericPrice(newHapMin) ?? 10000;
    const maxVal = parseNumericPrice(newHapMax) ?? minVal;
    const initPrice = parseNumericPrice(newInitialPrice) ?? maxVal;

    const id = `${newName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

    const created: Commodity = {
      id,
      name: newName.trim().toUpperCase(),
      unit: newUnit,
      hasHap: newHasHap,
      hapLabel: 'HAP',
      hapMin: newHasHap ? Math.min(minVal, maxVal) : 0,
      hapMax: newHasHap ? Math.max(minVal, maxVal) : 0,
      waspadaPct: newHasHap ? Math.max(0, Number(newWaspadaPct) || 0) : 0,
      intervensiPct: newHasHap ? Math.max(1, Number(newIntervensiPct) || 10) : 0,
      regulation: newHasHap ? newRegulation.trim() : 'Tidak memiliki HAP',
      yAxisAuto: true,
      iconKey: 'lainnya' as CommodityIconKey,
      enabled: true,
      prices: [{ date: todayIso, price: initPrice }],
    };

    onAddCommodity(created);
    setShowAddModal(false);
    setNewName('');
  };

  const handleImageUpload = (commodityId: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateCommodity(commodityId, { customImageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSinglePoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommodity || !newPointDate) return;
    const p = parseNumericPrice(newPointPrice);
    if (p === null) return;
    const map = new Map<string, number>();
    for (const pt of editingCommodity.prices) map.set(pt.date, pt.price);
    map.set(newPointDate, p);
    const merged = Array.from(map.entries())
      .map(([date, price]) => ({ date, price }))
      .sort((a, b) => a.date.localeCompare(b.date));
    onUpdateCommodity(editingCommodity.id, { prices: merged });
    setNewPointPrice('');
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-5">
      {/* Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Input Data Harga Pangan & HET/HAP
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Ubah harga terbaru, nilai HAP/HET, atau ambang batas langsung di tabel — seluruh grafik
            laporan otomatis diperbarui.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari komoditas..."
            className="h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 w-48"
          />
          <button
            type="button"
            onClick={openBatchEntry}
            className="h-10 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-4 h-4" />
            Input Harga Harian
          </button>
          <button
            type="button"
            onClick={() => setShowPasteModal(true)}
            className="h-10 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ClipboardPaste className="w-4 h-4" />
            Tempel Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="h-10 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Komoditas Baru
          </button>
        </div>
      </div>

      {/* Main High-Density Input Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3 text-center w-12">Tampil</th>
                <th className="py-3 px-3 min-w-[200px]">Komoditas & Satuan</th>
                <th className="py-3 px-3 min-w-[240px]">HAP / HET (Rp)</th>
                <th className="py-3 px-3 w-[170px]">Ambang Zona (+%)</th>
                <th className="py-3 px-3 w-[170px]">Harga Terbaru (Rp)</th>
                <th className="py-3 px-3 text-right w-[125px]">Rata-rata (Rp)</th>
                <th className="py-3 px-3 w-[165px]">Status Otomatis</th>
                <th className="py-3 px-3 text-right w-[180px]">Deret & Slide</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredCommodities.map((c) => {
                const metrics = computeCommodityMetrics(c);
                return (
                  <tr
                    key={c.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      !c.enabled ? 'opacity-55 bg-slate-50/40' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={c.enabled}
                        onChange={(e) => onUpdateCommodity(c.id, { enabled: e.target.checked })}
                        aria-label={`Tampilkan ${c.name} di laporan`}
                        className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                      />
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <select
                          value={c.unit}
                          onChange={(e) =>
                            onUpdateCommodity(c.id, { unit: e.target.value as CommodityUnit })
                          }
                          aria-label={`Satuan ${c.name}`}
                          className="bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-700"
                        >
                          <option value="KG">per KG</option>
                          <option value="LITER">per LITER</option>
                        </select>
                        <span aria-hidden="true">·</span>
                        <span>{c.prices.length} titik data</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={c.hasHap}
                            onChange={(e) =>
                              onUpdateCommodity(c.id, {
                                hasHap: e.target.checked,
                                hapMin: e.target.checked ? c.hapMin || 15000 : 0,
                                hapMax: e.target.checked ? c.hapMax || 15000 : 0,
                              })
                            }
                            className="accent-sky-600"
                          />
                          <span>{c.hapLabel}</span>
                        </label>

                        {c.hasHap ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step={100}
                              value={c.hapMin}
                              onChange={(e) => {
                                const v = Number(e.target.value) || 0;
                                onUpdateCommodity(c.id, {
                                  hapMin: v,
                                  hapMax: c.hapMax < v ? v : c.hapMax,
                                });
                              }}
                              title="HAP Minimum (atau nilai tunggal)"
                              className="w-24 h-8 px-2 text-right font-mono-num text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            />
                            <span className="text-slate-400 text-xs">–</span>
                            <input
                              type="number"
                              step={100}
                              value={c.hapMax}
                              onChange={(e) => {
                                const v = Number(e.target.value) || 0;
                                onUpdateCommodity(c.id, {
                                  hapMax: v,
                                  hapMin: c.hapMin > v ? v : c.hapMin,
                                });
                              }}
                              title="HAP Maksimum (acuan garis & ambang)"
                              className="w-24 h-8 px-2 text-right font-mono-num text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">Tidak memiliki HAP</span>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      {c.hasHap ? (
                        <div className="flex items-center gap-2 text-xs">
                          <div className="flex items-center gap-1" title="Batas bawah Waspada (+%)">
                            <span className="text-amber-700 font-medium">W</span>
                            <input
                              type="number"
                              min={0}
                              max={200}
                              value={c.waspadaPct}
                              onChange={(e) =>
                                onUpdateCommodity(c.id, {
                                  waspadaPct: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-14 h-8 px-1.5 text-right font-mono-num border border-slate-300 rounded-md"
                            />
                          </div>
                          <div
                            className="flex items-center gap-1"
                            title="Batas Segera Diintervensi (+%)"
                          >
                            <span className="text-red-700 font-medium">I</span>
                            <input
                              type="number"
                              min={1}
                              max={300}
                              value={c.intervensiPct}
                              onChange={(e) =>
                                onUpdateCommodity(c.id, {
                                  intervensiPct: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              className="w-14 h-8 px-1.5 text-right font-mono-num border border-slate-300 rounded-md"
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        step={100}
                        value={metrics.latestPrice ?? ''}
                        placeholder="0"
                        onChange={(e) => handleLatestPriceChange(c, e.target.value)}
                        aria-label={`Harga terbaru ${c.name}`}
                        className="w-32 h-9 px-2.5 text-right font-mono-num font-semibold text-slate-900 bg-white border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none"
                      />
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {metrics.latestDate ? formatDateLongIndo(metrics.latestDate) : 'Belum ada data'}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num font-medium text-sky-800">
                      {formatRupiahDot(metrics.averagePrice)}
                    </td>

                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-md border ${
                          STATUS_STYLE[metrics.status]
                        }`}
                      >
                        {getStatusLabel(metrics.status)}
                      </span>
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(c.id)}
                          className="h-8 px-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <LineChart className="w-3.5 h-3.5" />
                          Deret
                        </button>
                        <button
                          type="button"
                          onClick={() => onJumpToSlide(c.id)}
                          className="h-8 px-2.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Slide
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================
          DRAWER: TIME-SERIES & CHART CONFIG PER COMMODITY
      ======================================================================== */}
      {editingCommodity && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Editor Deret Harga & Grafik — {editingCommodity.name}
                </h2>
                <p className="text-xs text-slate-500">
                  Atur deret harian, regulasi HAP, skala sumbu Y, atau foto komoditas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                aria-label="Tutup panel"
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Mini live chart preview */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-medium text-slate-600">
                  <span>Pratinjau Grafik Langsung</span>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToSlide(editingCommodity.id);
                      setEditingId(null);
                    }}
                    className="text-sky-700 hover:underline font-semibold"
                  >
                    Buka Slide Penuh →
                  </button>
                </div>
                <div className="aspect-[1180/470] w-full">
                  <EwsChartSvg
                    commodity={editingCommodity}
                    metrics={computeCommodityMetrics(editingCommodity)}
                  />
                </div>
              </div>

              {/* Metadata & Axis Config */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Komoditas
                  </label>
                  <input
                    type="text"
                    value={editingCommodity.name}
                    onChange={(e) =>
                      onUpdateCommodity(editingCommodity.id, { name: e.target.value.toUpperCase() })
                    }
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Label Acuan (HAP / HET)
                  </label>
                  <select
                    value={editingCommodity.hapLabel}
                    onChange={(e) =>
                      onUpdateCommodity(editingCommodity.id, {
                        hapLabel: e.target.value as 'HAP' | 'HET',
                      })
                    }
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="HAP">HAP (Harga Acuan Penjualan)</option>
                    <option value="HET">HET (Harga Eceran Tertinggi)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Dasar Regulasi
                  </label>
                  <input
                    type="text"
                    value={editingCommodity.regulation}
                    onChange={(e) =>
                      onUpdateCommodity(editingCommodity.id, { regulation: e.target.value })
                    }
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Y Axis Mode */}
                <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Skala Sumbu Y Grafik</span>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCommodity.yAxisAuto}
                        onChange={(e) =>
                          onUpdateCommodity(editingCommodity.id, { yAxisAuto: e.target.checked })
                        }
                        className="accent-sky-600"
                      />
                      <span>Skala Otomatis (Menyesuaikan Data)</span>
                    </label>
                  </div>
                  {!editingCommodity.yAxisAuto && (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Min (Rp)</label>
                        <input
                          type="number"
                          step={500}
                          value={editingCommodity.yMin ?? 0}
                          onChange={(e) =>
                            onUpdateCommodity(editingCommodity.id, {
                              yMin: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-8 px-2 text-xs font-mono-num border border-slate-300 rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Maks (Rp)</label>
                        <input
                          type="number"
                          step={500}
                          value={editingCommodity.yMax ?? 20000}
                          onChange={(e) =>
                            onUpdateCommodity(editingCommodity.id, {
                              yMax: Number(e.target.value) || 1000,
                            })
                          }
                          className="w-full h-8 px-2 text-xs font-mono-num border border-slate-300 rounded bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Interval (Rp)</label>
                        <input
                          type="number"
                          step={500}
                          value={editingCommodity.yStep ?? 1000}
                          onChange={(e) =>
                            onUpdateCommodity(editingCommodity.id, {
                              yStep: Math.max(100, Number(e.target.value) || 500),
                            })
                          }
                          className="w-full h-8 px-2 text-xs font-mono-num border border-slate-300 rounded bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Custom Image Upload */}
                <div className="sm:col-span-2 flex items-center justify-between gap-3 border border-slate-200 rounded-lg p-3">
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800 block">Foto Komoditas (Opsional)</span>
                    Gunakan ilustrasi bawaan atau unggah foto pasar Anda sendiri.
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {editingCommodity.customImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCommodity(editingCommodity.id, { customImageUrl: undefined })
                        }
                        className="h-8 px-2.5 text-xs text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                      >
                        Reset Foto
                      </button>
                    )}
                    <label className="h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      Unggah Foto
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(editingCommodity.id, e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Add new date/price point */}
              <form
                onSubmit={handleAddSinglePoint}
                className="flex flex-wrap items-end gap-3 bg-sky-50/70 border border-sky-200 rounded-lg p-3.5"
              >
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Observasi
                  </label>
                  <input
                    type="date"
                    value={newPointDate}
                    onChange={(e) => setNewPointDate(e.target.value)}
                    required
                    className="w-full h-9 px-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    step={100}
                    value={newPointPrice}
                    onChange={(e) => setNewPointPrice(e.target.value)}
                    placeholder="Contoh: 13500"
                    required
                    className="w-full h-9 px-2.5 text-sm font-mono-num border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg whitespace-nowrap"
                >
                  Tambah / Perbarui
                </button>
              </form>

              {/* Time-Series Table (Most recent first for fast editing) */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="max-h-[300px] overflow-y-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-2 px-3">Tanggal</th>
                        <th className="py-2 px-3 text-right">Harga (Rp)</th>
                        <th className="py-2 px-3 text-right w-16">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {[...sortPricesAsc(editingCommodity.prices)].reverse().map((pt) => (
                        <tr key={pt.date} className="hover:bg-slate-50">
                          <td className="py-1.5 px-3 font-mono-num text-xs text-slate-700">
                            {pt.date} ({formatDateLongIndo(pt.date)})
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            <input
                              type="number"
                              step={100}
                              value={pt.price}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (!Number.isFinite(val) || val <= 0) return;
                                const updated = editingCommodity.prices.map((x) =>
                                  x.date === pt.date ? { ...x, price: val } : x
                                );
                                onUpdateCommodity(editingCommodity.id, { prices: updated });
                              }}
                              className="w-28 h-7 px-2 text-right font-mono-num text-xs border border-slate-300 rounded"
                            />
                          </td>
                          <td className="py-1.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                const filtered = editingCommodity.prices.filter(
                                  (x) => x.date !== pt.date
                                );
                                onUpdateCommodity(editingCommodity.id, { prices: filtered });
                              }}
                              aria-label={`Hapus harga ${pt.date}`}
                              className="text-slate-400 hover:text-red-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {commodities.length > 1 && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteCommodity(editingCommodity.id);
                      setEditingId(null);
                    }}
                    className="h-9 px-3 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Komoditas Ini
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODAL: INPUT HARGA HARIAN (SEMUA KOMODITAS SEKALIGUS)
      ======================================================================== */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={submitBatchEntry}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Input Harga Harian (Semua Komoditas)
                </h2>
                <p className="text-xs text-slate-500">
                  Masukkan harga survei pasar pada tanggal tertentu untuk memperbarui seluruh grafik
                  sekaligus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Data Pasar
                  </label>
                  <input
                    type="date"
                    value={batchDate}
                    onChange={(e) => setBatchDate(e.target.value)}
                    required
                    className="h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncUpdateLabel}
                    onChange={(e) => setSyncUpdateLabel(e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Perbarui label "Update data" pada Sampul Laporan</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {commodities.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 border border-slate-200 rounded-lg px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{c.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.hasHap
                          ? `${c.hapLabel}: Rp ${formatRupiahDot(c.hapMax)}`
                          : 'Tanpa HAP'}{' '}
                        / {c.unit}
                      </div>
                    </div>
                    <input
                      type="number"
                      step={100}
                      value={batchPrices[c.id] ?? ''}
                      onChange={(e) =>
                        setBatchPrices((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      className="w-28 h-8 px-2 text-right font-mono-num text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="h-9 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg"
              >
                Simpan ke Laporan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================
          MODAL: TEMPEL DARI EXCEL / CSV
      ======================================================================== */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Impor / Tempel Data dari Excel atau CSV
                </h2>
                <p className="text-xs text-slate-500">
                  Salin kolom tanggal dan harga dari Excel/Google Sheets lalu tempel di bawah.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setPasteMode('single')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    pasteMode === 'single'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Satu Komoditas (Tanggal & Harga)
                </button>
                <button
                  type="button"
                  onClick={() => setPasteMode('matrix')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    pasteMode === 'matrix'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tabel Multi-Komoditas
                </button>
              </div>

              {pasteMode === 'single' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pilih Komoditas Tujuan
                  </label>
                  <select
                    value={pasteTargetId}
                    onChange={(e) => setPasteTargetId(e.target.value)}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {commodities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pasteReplaceExisting}
                    onChange={(e) => setPasteReplaceExisting(e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Ganti seluruh deret lama (kosongkan tanggal sebelumnya)</span>
                </label>

                <label className="h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Pilih File .CSV
                  <input
                    type="file"
                    accept=".csv,.txt,.tsv"
                    className="hidden"
                    onChange={handleCsvFileUpload}
                  />
                </label>
              </div>

              <textarea
                rows={8}
                value={pasteRaw}
                onChange={(e) => setPasteRaw(e.target.value)}
                placeholder={
                  pasteMode === 'single'
                    ? 'Contoh:\n2026-11-20\t13.000\n2026-11-21\t13.200\n23/11/2026\t13.500'
                    : 'Contoh baris header & data:\nTanggal\tBERAS MEDIUM\tJAGUNG\tKEDELAI IMPOR\n2026-11-23\t13.200\t11.000\t11.700'
                }
                className="w-full p-3 text-xs font-mono-num border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />

              {pasteNotice && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {pasteNotice}
                </p>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowPasteModal(false)}
                className="h-9 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyPaste}
                className="h-9 px-5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg"
              >
                Terapkan ke Laporan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          MODAL: TAMBAH KOMODITAS BARU
      ======================================================================== */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCommodity}
            className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Tambah Komoditas Baru
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Komoditas
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: BERAS PREMIUM"
                    required
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan</label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value as CommodityUnit)}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="KG">KG</option>
                    <option value="LITER">LITER</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newHasHap}
                  onChange={(e) => setNewHasHap(e.target.checked)}
                  className="accent-sky-600"
                />
                <span>Memiliki Acuan HAP / HET</span>
              </label>

              {newHasHap && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        HAP/HET Minimum (Rp)
                      </label>
                      <input
                        type="number"
                        value={newHapMin}
                        onChange={(e) => setNewHapMin(e.target.value)}
                        className="w-full h-9 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        HAP/HET Maksimum (Rp)
                      </label>
                      <input
                        type="number"
                        value={newHapMax}
                        onChange={(e) => setNewHapMax(e.target.value)}
                        className="w-full h-9 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Mulai Waspada (+%)
                      </label>
                      <input
                        type="number"
                        value={newWaspadaPct}
                        onChange={(e) => setNewWaspadaPct(e.target.value)}
                        className="w-full h-9 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Segera Diintervensi (+%)
                      </label>
                      <input
                        type="number"
                        value={newIntervensiPct}
                        onChange={(e) => setNewIntervensiPct(e.target.value)}
                        className="w-full h-9 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Dasar Regulasi
                    </label>
                    <input
                      type="text"
                      value={newRegulation}
                      onChange={(e) => setNewRegulation(e.target.value)}
                      className="w-full h-9 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga Awal (Rp)
                </label>
                <input
                  type="number"
                  value={newInitialPrice}
                  onChange={(e) => setNewInitialPrice(e.target.value)}
                  required
                  className="w-full h-9 px-3 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="h-9 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg"
              >
                Tambahkan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
