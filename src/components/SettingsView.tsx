import React, { useRef } from 'react';
import { Download, ImagePlus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { Commodity, CommodityIconKey, ReportConfig } from '../types/ews';
import { CommodityVisual } from './CommodityVisual';

interface SettingsViewProps {
  config: ReportConfig;
  commodities: Commodity[];
  onUpdateConfig: (patch: Partial<ReportConfig>) => void;
  onUpdateCommodity: (id: string, patch: Partial<Commodity>) => void;
  onResetDefaults: () => void;
  onImportBackup: (data: { config: ReportConfig; commodities: Commodity[] }) => void;
}

const ICON_OPTIONS: Array<{ value: CommodityIconKey; label: string }> = [
  { value: 'beras', label: 'Beras' },
  { value: 'jagung', label: 'Jagung' },
  { value: 'kedelai', label: 'Kedelai' },
  { value: 'minyak', label: 'Minyak Goreng' },
  { value: 'gula', label: 'Gula Pasir' },
  { value: 'bawang_merah', label: 'Bawang Merah' },
  { value: 'bawang_putih', label: 'Bawang Putih' },
  { value: 'telur', label: 'Telur Ayam' },
  { value: 'daging_ayam', label: 'Daging Ayam' },
  { value: 'daging_sapi', label: 'Daging Sapi' },
  { value: 'cabai_keriting', label: 'Cabai Merah Keriting' },
  { value: 'cabai_besar', label: 'Cabai Merah Besar' },
  { value: 'cabai_rawit', label: 'Cabai Rawit Merah' },
  { value: 'tepung', label: 'Tepung Terigu' },
  { value: 'lainnya', label: 'Umum / Lainnya' },
];

function readAndCompressImage(file: File, maxDim = 720): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') return;
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  commodities,
  onUpdateConfig,
  onUpdateCommodity,
  onResetDefaults,
  onImportBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 400);
      onUpdateConfig({ agencyLogoUrl: compressed });
    } catch {
      // Ignore failed read
    }
    e.target.value = '';
  };

  const handleCommodityImageUpload = async (
    commodityId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 720);
      onUpdateCommodity(commodityId, { customImageUrl: compressed });
    } catch {
      // Ignore failed read
    }
    e.target.value = '';
  };

  const handleResetAllCommodityImages = () => {
    for (const c of commodities) {
      if (c.customImageUrl) {
        onUpdateCommodity(c.id, { customImageUrl: undefined });
      }
    }
  };

  const customImageCount = commodities.filter((c) => Boolean(c.customImageUrl)).length;

  const handleExportJson = () => {
    const payload = JSON.stringify({ config, commodities }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ews-harga-pangan-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const parsed = JSON.parse(reader.result);
        if (parsed?.config && Array.isArray(parsed?.commodities)) {
          onImportBackup({ config: parsed.config, commodities: parsed.commodities });
        }
      } catch {
        // Ignore invalid JSON silently
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-6 space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Pengaturan Identitas & Periode Laporan
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Sesuaikan judul laporan, periode minggu/bulan, identitas dinas pada sampul, serta slide
            pembuka yang disertakan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Utama Laporan
            </label>
            <input
              type="text"
              value={config.reportTitle}
              onChange={(e) => onUpdateConfig({ reportTitle: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Periode Laporan (Sampul)
            </label>
            <input
              type="text"
              value={config.periodLabel}
              onChange={(e) => onUpdateConfig({ periodLabel: e.target.value })}
              placeholder="Minggu ke-4 Bulan November 2026"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Keterangan Tanggal Update
            </label>
            <input
              type="text"
              value={config.updateDateLabel}
              onChange={(e) => onUpdateConfig({ updateDateLabel: e.target.value })}
              placeholder="Update data : 23 November 2026"
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Instansi / Dinas
            </label>
            <input
              type="text"
              value={config.agencyName}
              onChange={(e) => onUpdateConfig({ agencyName: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Instansi
            </label>
            <input
              type="text"
              value={config.agencyAddress}
              onChange={(e) => onUpdateConfig({ agencyAddress: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Telepon / WhatsApp
            </label>
            <input
              type="text"
              value={config.agencyPhone}
              onChange={(e) => onUpdateConfig({ agencyPhone: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
            <input
              type="text"
              value={config.agencyEmail}
              onChange={(e) => onUpdateConfig({ agencyEmail: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Website</label>
            <input
              type="text"
              value={config.agencyWebsite}
              onChange={(e) => onUpdateConfig({ agencyWebsite: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-end justify-between gap-3 border border-slate-200 rounded-lg px-3.5 py-2.5">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800 block">Logo Instansi</span>
              Tampil di footer sampul laporan.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {config.agencyLogoUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ agencyLogoUrl: undefined })}
                  className="h-8 px-2.5 text-xs text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                >
                  Hapus
                </button>
              )}
              <label className="h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                Unggah Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Slide Inclusion Toggles */}
        <div className="pt-4 border-t border-slate-200">
          <h2 className="text-sm font-bold text-slate-900 mb-3">Struktur Slide Laporan</h2>
          <div className="flex flex-wrap gap-6 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeCoverSlide}
                onChange={(e) => onUpdateConfig({ includeCoverSlide: e.target.checked })}
                className="accent-sky-600 w-4 h-4"
              />
              <span>Sertakan Slide 1 (Sampul & Kolase Komoditas)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeLegalSlide}
                onChange={(e) => onUpdateConfig({ includeLegalSlide: e.target.checked })}
                className="accent-sky-600 w-4 h-4"
              />
              <span>Sertakan Slide 2 (Dasar Hukum UU & PP)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeIndicatorSlide}
                onChange={(e) => onUpdateConfig({ includeIndicatorSlide: e.target.checked })}
                className="accent-sky-600 w-4 h-4"
              />
              <span>Sertakan Slide 3 (Indikator Stabilitas Bapanas)</span>
            </label>
          </div>
        </div>

        {/* Backup & Reset */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="h-9 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Cadangan (.JSON)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Impor Cadangan (.JSON)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportJson}
            />
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="h-9 px-3.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset ke Data Contoh (Nov 2026)
          </button>
        </div>
      </div>

      {/* ========================================================================
          GAMBAR MASING-MASING KOMODITAS
      ======================================================================== */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Gambar Masing-Masing Komoditas
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Unggah foto komoditas sendiri atau pilih ilustrasi bawaan untuk ditampilkan pada
              sampul kolase heksagon dan pojok kanan atas setiap slide grafik.
            </p>
          </div>
          {customImageCount > 0 && (
            <button
              type="button"
              onClick={handleResetAllCommodityImages}
              className="h-9 px-3.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Kembalikan Semua ke Bawaan ({customImageCount})
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
          {commodities.map((c) => (
            <div
              key={c.id}
              className="px-4 py-3 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-4 min-w-[220px]">
                <CommodityVisual
                  iconKey={c.iconKey}
                  name={c.name}
                  customImageUrl={c.customImageUrl}
                  className="w-24 h-14 rounded-md border border-slate-200 shrink-0"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">
                    {c.customImageUrl ? 'Menggunakan foto unggahan' : 'Menggunakan ilustrasi bawaan'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-500">Ikon bawaan:</span>
                  <select
                    value={c.iconKey}
                    disabled={Boolean(c.customImageUrl)}
                    onChange={(e) =>
                      onUpdateCommodity(c.id, { iconKey: e.target.value as CommodityIconKey })
                    }
                    aria-label={`Ikon bawaan ${c.name}`}
                    className="h-8 px-2 text-xs border border-slate-300 rounded-md bg-white disabled:opacity-50"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="h-8 px-3 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <ImagePlus className="w-3.5 h-3.5" />
                  {c.customImageUrl ? 'Ganti Foto' : 'Unggah Foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleCommodityImageUpload(c.id, e)}
                  />
                </label>

                {c.customImageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateCommodity(c.id, { customImageUrl: undefined })}
                    className="h-8 px-2.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
