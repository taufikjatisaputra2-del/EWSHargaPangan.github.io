import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Eye, Minus } from 'lucide-react';
import { Commodity, StabilityStatus } from '../types/ews';
import {
  computeCommodityMetrics,
  formatHapHeaderText,
  formatRupiahDot,
  getStatusLabel,
} from '../utils/ewsCalculations';

interface SummaryViewProps {
  commodities: Commodity[];
  onJumpToSlide: (commodityId: string) => void;
}

const STATUS_BADGE: Record<StabilityStatus, string> = {
  aman: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  waspada: 'text-amber-800 bg-amber-50 border-amber-200',
  intervensi: 'text-red-700 bg-red-50 border-red-200',
  no_hap: 'text-slate-600 bg-slate-100 border-slate-200',
};

export const SummaryView: React.FC<SummaryViewProps> = ({ commodities, onJumpToSlide }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | StabilityStatus>('all');

  const rows = useMemo(() => {
    return commodities
      .filter((c) => c.enabled)
      .map((c) => ({
        commodity: c,
        metrics: computeCommodityMetrics(c),
      }));
  }, [commodities]);

  const counts = useMemo(() => {
    return {
      total: rows.length,
      aman: rows.filter((r) => r.metrics.status === 'aman').length,
      waspada: rows.filter((r) => r.metrics.status === 'waspada').length,
      intervensi: rows.filter((r) => r.metrics.status === 'intervensi').length,
    };
  }, [rows]);

  const filtered = useMemo(() => {
    const list =
      statusFilter === 'all' ? rows : rows.filter((r) => r.metrics.status === statusFilter);
    // Prioritize Segera Diintervensi -> Waspada -> Aman -> Tanpa HAP
    const priority: Record<StabilityStatus, number> = {
      intervensi: 0,
      waspada: 1,
      aman: 2,
      no_hap: 3,
    };
    return [...list].sort((a, b) => priority[a.metrics.status] - priority[b.metrics.status]);
  }, [rows, statusFilter]);

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Komoditas Dipantau</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-slate-900">
            {counts.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">Aktif dalam laporan</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-emerald-700">Status Aman</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-emerald-700">
            {counts.aman}
          </div>
          <div className="mt-1 text-xs text-slate-500">Di bawah batas Waspada</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-amber-700">Status Waspada</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-amber-700">
            {counts.waspada}
          </div>
          <div className="mt-1 text-xs text-slate-500">Pemantauan intensif</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-red-700">Segera Diintervensi</div>
          <div className="mt-2 font-mono-num text-3xl font-bold text-red-700">
            {counts.intervensi}
          </div>
          <div className="mt-1 text-xs text-slate-500">Melebihi ambang intervensi</div>
        </div>
      </div>

      {/* Filter & Triage Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Rekapitulasi Status Stabilitas Harga
            </h2>
            <p className="text-xs text-slate-500">
              Diurutkan berdasarkan prioritas intervensi berdasarkan input harga dan HAP terkini.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['all', `Semua (${counts.total})`],
                ['intervensi', `Intervensi (${counts.intervensi})`],
                ['waspada', `Waspada (${counts.waspada})`],
                ['aman', `Aman (${counts.aman})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Komoditas</th>
                <th className="py-3 px-4">Acuan HAP / HET</th>
                <th className="py-3 px-4 text-right">Harga Terbaru</th>
                <th className="py-3 px-4 text-right">Rata-rata</th>
                <th className="py-3 px-4 text-right">Deviasi vs HAP</th>
                <th className="py-3 px-4 text-right">Rentang Periode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Slide</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map(({ commodity: c, metrics: m }) => {
                const dev = m.deviationFromHapPct;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{c.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 font-mono-num">
                      {formatHapHeaderText(c)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-900">
                      Rp {formatRupiahDot(m.latestPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-sky-800 font-medium">
                      Rp {formatRupiahDot(m.averagePrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {dev === null ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-0.5 font-semibold ${
                            dev > 0 ? 'text-red-700' : dev < 0 ? 'text-emerald-700' : 'text-slate-700'
                          }`}
                        >
                          {dev > 0 ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : dev < 0 ? (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          ) : (
                            <Minus className="w-3.5 h-3.5" />
                          )}
                          {dev > 0 ? '+' : ''}
                          {dev.toFixed(1)}%
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-600">
                      {formatRupiahDot(m.minPrice)} – {formatRupiahDot(m.maxPrice)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-md border ${
                          STATUS_BADGE[m.status]
                        }`}
                      >
                        {getStatusLabel(m.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToSlide(c.id)}
                        className="h-8 px-3 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Lihat
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
