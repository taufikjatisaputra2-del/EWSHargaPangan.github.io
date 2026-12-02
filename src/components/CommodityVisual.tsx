import React from 'react';
import { CommodityIconKey } from '../types/ews';

interface CommodityVisualProps {
  iconKey: CommodityIconKey;
  name: string;
  customImageUrl?: string;
  className?: string;
  variant?: 'card' | 'thumb';
}

const VISUAL_BG: Record<CommodityIconKey, string> = {
  beras: 'from-slate-100 via-stone-50 to-slate-200',
  jagung: 'from-amber-100 via-yellow-50 to-orange-100',
  kedelai: 'from-amber-50 via-stone-100 to-yellow-100',
  minyak: 'from-yellow-100 via-amber-50 to-amber-200',
  gula: 'from-stone-100 via-amber-50 to-stone-200',
  bawang_merah: 'from-rose-100 via-fuchsia-50 to-purple-100',
  bawang_putih: 'from-stone-100 via-neutral-50 to-amber-50',
  telur: 'from-orange-100 via-amber-50 to-orange-200',
  daging_ayam: 'from-rose-50 via-orange-50 to-amber-100',
  daging_sapi: 'from-red-100 via-rose-50 to-red-200',
  cabai_keriting: 'from-red-100 via-rose-50 to-emerald-50',
  cabai_besar: 'from-red-100 via-orange-50 to-red-200',
  cabai_rawit: 'from-orange-100 via-red-50 to-amber-100',
  tepung: 'from-slate-50 via-stone-100 to-slate-200',
  lainnya: 'from-sky-50 via-slate-50 to-sky-100',
};

function CommoditySvgArtwork({ iconKey }: { iconKey: CommodityIconKey }) {
  switch (iconKey) {
    case 'beras':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <defs>
            <radialGradient id="riceBg" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </radialGradient>
          </defs>
          <rect width="180" height="120" fill="url(#riceBg)" />
          {[
            [24, 22, 18], [46, 18, -24], [72, 24, 40], [98, 20, -12], [125, 25, 32], [150, 20, -30],
            [18, 46, 55], [42, 44, -15], [66, 48, 12], [90, 42, 45], [116, 47, -20], [142, 44, 25], [162, 50, -40],
            [28, 70, -28], [52, 68, 35], [78, 72, -10], [104, 68, 22], [130, 74, -35], [154, 70, 15],
            [20, 95, 14], [46, 94, -32], [74, 98, 28], [98, 92, -18], [124, 96, 42], [148, 95, -14],
            [35, 32, 70], [60, 34, -50], [84, 30, 10], [110, 34, 65], [136, 32, -45],
            [32, 58, -55], [58, 56, 20], [86, 58, -25], [112, 58, 50], [138, 60, -15],
            [38, 84, 30], [64, 82, -40], [90, 84, 15], [116, 82, -25], [140, 86, 35],
          ].map(([x, y, rot], idx) => (
            <ellipse
              key={idx}
              cx={x}
              cy={y}
              rx={9.5}
              ry={3.8}
              transform={`rotate(${rot} ${x} ${y})`}
              fill={idx % 3 === 0 ? '#fcfcfc' : idx % 3 === 1 ? '#f1f5f9' : '#f8fafc'}
              stroke="#cbd5e1"
              strokeWidth="0.7"
            />
          ))}
        </svg>
      );

    case 'jagung':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fef3c7" />
          {[0, 1, 2, 3, 4].map((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((col) => {
              const cx = 18 + col * 24 + (row % 2) * 10;
              const cy = 16 + row * 22;
              return (
                <g key={`${row}-${col}`}>
                  <ellipse cx={cx} cy={cy} rx="11" ry="9.5" fill="#f59e0b" />
                  <ellipse cx={cx - 1.5} cy={cy - 1.5} rx="8" ry="6.8" fill="#fbbf24" />
                  <ellipse cx={cx - 3} cy={cy - 3} rx="3.2" ry="2.2" fill="#fef08a" opacity="0.85" />
                </g>
              );
            })
          )}
        </svg>
      );

    case 'kedelai':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#f5e9c8" />
          {[
            [24, 20], [50, 18], [76, 22], [102, 18], [130, 22], [156, 20],
            [16, 44], [42, 42], [68, 46], [94, 42], [120, 46], [146, 44], [166, 48],
            [28, 68], [56, 66], [82, 70], [108, 66], [136, 70], [160, 68],
            [20, 94], [46, 92], [72, 96], [98, 92], [126, 96], [152, 94],
            [36, 32], [62, 30], [88, 34], [114, 30], [140, 34],
            [30, 56], [56, 56], [84, 58], [110, 56], [138, 56],
            [36, 82], [64, 82], [90, 82], [118, 82], [144, 82],
          ].map(([x, y], i) => (
            <g key={i} transform={`rotate(${(i * 37) % 180} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="11.5" ry="9" fill="#d9b36c" stroke="#b68a3e" strokeWidth="0.9" />
              <ellipse cx={x - 2} cy={y - 2} rx="6" ry="4" fill="#ecd29a" opacity="0.7" />
              <ellipse cx={x + 4} cy={y + 1} rx="2.5" ry="1.1" fill="#7c5b24" opacity="0.5" />
            </g>
          ))}
        </svg>
      );

    case 'minyak':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fef9c3" />
          {[36, 90, 144].map((x, idx) => (
            <g key={idx}>
              <path
                d={`M${x - 20},42 Q${x - 24},85 ${x - 16},108 L${x + 16},108 Q${x + 24},85 ${x + 20},42 Q${x + 10},32 ${x + 6},24 L${x - 6},24 Q${x - 10},32 ${x - 20},42 Z`}
                fill="#f59e0b"
                opacity="0.88"
                stroke="#d97706"
                strokeWidth="1.2"
              />
              <path
                d={`M${x - 13},48 Q${x - 16},82 ${x - 10},100`}
                stroke="#fef08a"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
                opacity="0.75"
              />
              <rect x={x - 6} y={16} width={12} height={9} rx={2} fill="#ef4444" />
            </g>
          ))}
        </svg>
      );

    case 'gula':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#f5f5f4" />
          {[28, 72, 116].map((x, idx) => (
            <g key={idx}>
              <rect x={x} y={16 + (idx % 2) * 8} width="42" height="82" rx="9" fill="#f3ebd9" stroke="#d6ccb8" strokeWidth="1.4" />
              <rect x={x + 6} y={24 + (idx % 2) * 8} width="30" height="66" rx="5" fill="#faf6ed" />
              <line x1={x + 4} y1={24 + (idx % 2) * 8} x2={x + 38} y2={24 + (idx % 2) * 8} stroke="#d6ccb8" strokeWidth="1.2" strokeDasharray="3 2" />
            </g>
          ))}
        </svg>
      );

    case 'bawang_merah':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fdf2f8" />
          {[
            [42, 68, 28, '#9d174d', '#be185d'],
            [95, 58, 30, '#831843', '#db2777'],
            [138, 72, 26, '#9d174d', '#be185d'],
            [68, 82, 24, '#701a75', '#a21caf'],
          ].map(([cx, cy, r, dark, light], idx) => (
            <g key={idx}>
              <path
                d={`M${Number(cx)},${Number(cy) - Number(r) - 10} Q${Number(cx) + Number(r)},${Number(cy) - 4} ${Number(cx)},${Number(cy) + Number(r)} Q${Number(cx) - Number(r)},${Number(cy) - 4} ${Number(cx)},${Number(cy) - Number(r) - 10} Z`}
                fill={String(dark)}
              />
              <ellipse cx={Number(cx) - 4} cy={Number(cy) + 2} rx={Number(r) * 0.55} ry={Number(r) * 0.72} fill={String(light)} opacity="0.65" />
              <path d={`M${Number(cx) - 3},${Number(cy) - Number(r) - 9} L${Number(cx) + 3},${Number(cy) - Number(r) - 9} L${Number(cx)},${Number(cy) - Number(r) - 16} Z`} fill="#a16207" />
            </g>
          ))}
        </svg>
      );

    case 'bawang_putih':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#f5f5f4" />
          {[
            [45, 70, 26],
            [95, 56, 30],
            [140, 72, 25],
          ].map(([cx, cy, r], idx) => (
            <g key={idx}>
              <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.85} fill="#fafaf9" stroke="#d6d3d1" strokeWidth="1.3" />
              <ellipse cx={cx - r * 0.35} cy={cy} rx={r * 0.45} ry={r * 0.8} fill="#f5f5f4" stroke="#e7e5e4" strokeWidth="1" />
              <ellipse cx={cx + r * 0.35} cy={cy} rx={r * 0.45} ry={r * 0.8} fill="#f5f5f4" stroke="#e7e5e4" strokeWidth="1" />
              <path d={`M${cx - 4},${cy - r * 0.82} L${cx + 4},${cy - r * 0.82} L${cx},${cy - r * 1.18} Z`} fill="#d6d3d1" />
            </g>
          ))}
        </svg>
      );

    case 'telur':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#ffedd5" />
          {[
            [34, 34, -18], [72, 30, 12], [110, 32, -8], [148, 36, 20],
            [24, 72, 15], [60, 68, -22], [96, 70, 8], [132, 72, -14], [160, 74, 24],
            [44, 102, -10], [84, 100, 18], [124, 102, -16],
          ].map(([cx, cy, rot], idx) => (
            <g key={idx} transform={`rotate(${rot} ${cx} ${cy})`}>
              <ellipse cx={cx} cy={cy} rx="18" ry="23" fill={idx % 2 === 0 ? '#d98a4e' : '#c9783c'} stroke="#a85d28" strokeWidth="0.9" />
              <ellipse cx={cx - 5} cy={cy - 7} rx="6" ry="9" fill="#f3b787" opacity="0.55" />
            </g>
          ))}
        </svg>
      );

    case 'daging_ayam':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fff1f2" />
          {[
            [52, 62, -15],
            [115, 58, 12],
          ].map(([cx, cy, rot], idx) => (
            <g key={idx} transform={`rotate(${rot} ${cx} ${cy})`}>
              <ellipse cx={cx} cy={cy} rx="34" ry="25" fill="#fde4d8" stroke="#f5bfa8" strokeWidth="1.4" />
              <ellipse cx={cx - 10} cy={cy - 6} rx="18" ry="11" fill="#fff5f0" opacity="0.7" />
              <rect x={cx + 26} y={cy - 6} width="18" height="10" rx="5" fill="#fef3c7" stroke="#e7d3a8" strokeWidth="1" />
            </g>
          ))}
        </svg>
      );

    case 'daging_sapi':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fee2e2" />
          <path d="M22,42 Q40,16 96,20 Q154,24 158,64 Q162,98 106,102 Q42,106 24,78 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.5" />
          <path d="M34,48 Q52,28 96,30 Q140,34 142,64 Q142,88 102,90 Q52,92 36,72 Z" fill="#dc2626" />
          <path d="M44,54 Q76,42 112,56 Q128,64 118,78" stroke="#fecaca" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.85" />
          <path d="M58,72 Q88,68 104,80" stroke="#fee2e2" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
        </svg>
      );

    case 'cabai_keriting':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fef2f2" />
          {[
            [24, 22, 15], [56, 20, -12], [96, 18, 22], [134, 24, -18],
            [20, 56, 28], [62, 54, -20], [102, 58, 10], [138, 56, -24],
            [32, 86, -15], [76, 84, 18], [118, 88, -10],
          ].map(([x, y, r], i) => (
            <g key={i} transform={`rotate(${r} ${x} ${y})`}>
              <path d={`M${x},${y} Q${x + 12},${y + 10} ${x + 24},${y + 4} Q${x + 36},${y - 2} ${x + 48},${y + 10}`} stroke="#dc2626" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d={`M${x - 6},${y - 2} L${x},${y}`} stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      );

    case 'cabai_besar':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fff1f2" />
          {[
            [28, 30, 12], [68, 24, -14], [116, 28, 18],
            [24, 72, -8], [76, 68, 16], [122, 72, -16],
          ].map(([x, y, r], i) => (
            <g key={i} transform={`rotate(${r} ${x} ${y})`}>
              <path d={`M${x},${y} Q${x + 24},${y - 8} ${x + 48},${y + 10} Q${x + 22},${y + 14} ${x},${y + 8} Z`} fill="#ef4444" stroke="#b91c1c" strokeWidth="1" />
              <path d={`M${x - 8},${y + 3} Q${x - 3},${y + 2} ${x},${y + 4}`} stroke="#15803d" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>
          ))}
        </svg>
      );

    case 'cabai_rawit':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#fff7ed" />
          {[
            [24, 24, 20, '#ef4444'], [58, 22, -25, '#f97316'], [94, 24, 15, '#dc2626'], [132, 22, -15, '#ea580c'],
            [30, 56, -20, '#f97316'], [68, 54, 28, '#dc2626'], [104, 58, -18, '#ef4444'], [142, 54, 22, '#f97316'],
            [22, 90, 18, '#dc2626'], [62, 88, -14, '#ea580c'], [102, 90, 20, '#ef4444'], [140, 88, -22, '#dc2626'],
          ].map(([x, y, r, color], i) => (
            <g key={i} transform={`rotate(${r} ${x} ${y})`}>
              <path d={`M${Number(x)},${Number(y)} Q${Number(x) + 14},${Number(y) - 4} ${Number(x) + 28},${Number(y) + 4} Q${Number(x) + 14},${Number(y) + 8} ${Number(x)},${Number(y) + 5} Z`} fill={String(color)} />
              <line x1={Number(x) - 5} y1={Number(y) + 2} x2={Number(x)} y2={Number(y) + 2} stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      );

    case 'tepung':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#e2e8f0" />
          {[22, 68, 114].map((x, idx) => (
            <g key={idx}>
              <rect x={x} y={18} width="44" height="84" rx="11" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
              <ellipse cx={x + 22} cy={46} rx="14" ry="18" fill="#ffffff" />
              <line x1={x + 8} y1={28} x2={x + 36} y2={28} stroke="#cbd5e1" strokeWidth="1.5" />
            </g>
          ))}
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full">
          <rect width="180" height="120" fill="#e0f2fe" />
          <circle cx="90" cy="60" r="34" fill="#0284c7" opacity="0.2" />
          <circle cx="90" cy="60" r="22" fill="#0284c7" opacity="0.35" />
          <path d="M74,60 L86,72 L108,48" stroke="#0369a1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
  }
}

export const CommodityVisual: React.FC<CommodityVisualProps> = ({
  iconKey,
  name,
  customImageUrl,
  className = '',
  variant = 'card',
}) => {
  if (customImageUrl) {
    return (
      <div className={`overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={customImageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden bg-gradient-to-br ${VISUAL_BG[iconKey] || VISUAL_BG.lainnya} ${
        variant === 'thumb' ? 'rounded-full' : ''
      } ${className}`}
      aria-label={name}
    >
      <CommoditySvgArtwork iconKey={iconKey} />
    </div>
  );
};

export const AgencyEmblemSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-label="Lambang Instansi">
    <path
      d="M32 4 L54 12 V32 C54 46 44 56 32 60 C20 56 10 46 10 32 V12 Z"
      fill="#1e3a2f"
      stroke="#eab308"
      strokeWidth="2.5"
    />
    <path
      d="M32 10 L48 16 V32 C48 42 40 50 32 54 C24 50 16 42 16 32 V16 Z"
      fill="#15803d"
      stroke="#fde047"
      strokeWidth="1.2"
    />
    <polygon points="32,14 34,20 40,20 35,24 37,30 32,26 27,30 29,24 24,20 30,20" fill="#fde047" />
    <path d="M22 36 Q32 28 42 36 L40 44 Q32 48 24 44 Z" fill="#fef08a" opacity="0.9" />
    <rect x="28" y="34" width="8" height="12" rx="1.5" fill="#166534" />
  </svg>
);
