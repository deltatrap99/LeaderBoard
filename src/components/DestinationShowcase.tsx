import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Plane } from 'lucide-react';

/* ------------------------------------------------------------------
 * Tranh minh hoạ các điểm đến, vẽ bằng SVG (không dùng ảnh ngoài).
 * Mỗi tranh viewBox 320x200, dùng preserveAspectRatio="xMidYMid slice".
 * ------------------------------------------------------------------ */

const SVG_PROPS = {
  viewBox: '0 0 320 200',
  preserveAspectRatio: 'xMidYMid slice',
  className: 'w-full h-full block',
  'aria-hidden': true,
} as const;

function Lantern({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1="0" y1="-22" x2="0" y2="-12" stroke="#fbbf24" strokeWidth="1.2" />
      <rect x="-4.5" y="-12" width="9" height="3" rx="1" fill="#fbbf24" />
      <ellipse cx="0" cy="0" rx="9" ry="11" fill="#dc2626" />
      <ellipse cx="0" cy="0" rx="4" ry="11" fill="#ef4444" opacity="0.55" />
      <rect x="-4.5" y="9" width="9" height="3" rx="1" fill="#fbbf24" />
      <line x1="0" y1="12" x2="0" y2="20" stroke="#fbbf24" strokeWidth="1.2" />
      <line x1="-2" y1="12" x2="-3" y2="19" stroke="#fbbf24" strokeWidth="1" />
      <line x1="2" y1="12" x2="3" y2="19" stroke="#fbbf24" strokeWidth="1" />
    </g>
  );
}

/** Trung Quốc — Vạn Lý Trường Thành lúc hoàng hôn, lồng đèn đỏ */
function ChinaArt() {
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="cn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7f1d1d" />
          <stop offset="0.5" stopColor="#ea580c" />
          <stop offset="1" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="cn-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e7b98a" />
          <stop offset="1" stopColor="#a8693f" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#cn-sky)" />
      <circle cx="238" cy="64" r="40" fill="#fde68a" opacity="0.22" />
      <circle cx="238" cy="64" r="26" fill="#fef3c7" />
      {/* núi xa */}
      <path d="M0,130 L40,96 L76,121 L122,80 L172,126 L216,90 L270,126 L320,100 L320,200 L0,200Z" fill="#9a3412" opacity="0.55" />
      <path d="M0,152 L52,120 L96,146 L150,110 L206,148 L262,118 L320,142 L320,200 L0,200Z" fill="#7c2d12" />
      {/* tường thành */}
      <path d="M-10,170 L60,152 L120,137 L170,120 L230,102 L290,94 L330,88" stroke="#6b3a1e" strokeWidth="11" fill="none" />
      <path d="M-10,168 L60,150 L120,135 L170,118 L230,100 L290,92 L330,86" stroke="url(#cn-wall)" strokeWidth="9" fill="none" />
      <path d="M-10,162 L60,144 L120,129 L170,112 L230,94 L290,86 L330,80" stroke="#b97a4b" strokeWidth="3" strokeDasharray="5 4" fill="none" />
      {/* tháp canh */}
      {[
        [109, 112],
        [219, 77],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect x="0" y="0" width="22" height="25" fill="#c58a5c" />
          <rect x="-3" y="-4" width="28" height="5" fill="#7f1d1d" />
          <path d="M-6,-4 Q11,-22 28,-4 Q11,-12 -6,-4Z" fill="#991b1b" />
          <rect x="4" y="7" width="4" height="8" fill="#3b1d0e" />
          <rect x="14" y="7" width="4" height="8" fill="#3b1d0e" />
        </g>
      ))}
      {/* đồi gần */}
      <path d="M0,200 L0,182 C60,170 120,180 180,174 S280,168 320,176 L320,200Z" fill="#431407" />
      <Lantern x={30} y={34} />
      <Lantern x={58} y={22} s={0.8} />
      <Lantern x={292} y={30} s={0.9} />
    </svg>
  );
}

/** Thái Lan — Wat Arun lúc hoàng hôn trên sông */
function ThailandArt() {
  const prang = 'M160,34 L164,52 L172,52 L168,72 L178,72 L172,98 L186,98 L178,128 L196,128 L186,150 L134,150 L124,128 L142,128 L134,98 L148,98 L142,72 L152,72 L148,52 L156,52Z';
  const side = 'M96,86 L99,98 L105,98 L102,112 L110,112 L105,130 L116,130 L110,150 L82,150 L76,130 L87,130 L82,112 L90,112 L87,98 L93,98Z';
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="th-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b0764" />
          <stop offset="0.45" stopColor="#be185d" />
          <stop offset="0.8" stopColor="#fb923c" />
          <stop offset="1" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="th-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2410c" />
          <stop offset="1" stopColor="#2e1065" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#th-sky)" />
      <circle cx="160" cy="132" r="46" fill="#fef3c7" opacity="0.28" />
      <circle cx="160" cy="132" r="30" fill="#fff7ae" opacity="0.9" />
      {/* mây */}
      <ellipse cx="60" cy="48" rx="34" ry="7" fill="#fff" opacity="0.18" />
      <ellipse cx="270" cy="60" rx="30" ry="6" fill="#fff" opacity="0.16" />
      {/* tháp */}
      <g fill="#2e1065">
        <path d={side} />
        <path d={side} transform="translate(128 0)" />
        <path d={prang} />
        <rect x="159" y="18" width="2" height="18" />
        <circle cx="160" cy="17" r="3" />
        <rect x="58" y="150" width="204" height="12" rx="2" />
        <rect x="70" y="162" width="180" height="8" rx="2" />
      </g>
      <path d="M150,72 L170,72 M144,98 L176,98 M138,128 L182,128 M88,112 L104,112 M216,112 L232,112" stroke="#fbbf24" strokeWidth="1.6" opacity="0.9" />
      {/* sông */}
      <rect x="0" y="170" width="320" height="30" fill="url(#th-water)" />
      <path d="M130,174 L190,174 M138,180 L182,180 M146,187 L174,187" stroke="#fde68a" strokeWidth="2" opacity="0.5" />
      {/* thuyền đuôi dài */}
      <path d="M206,184 Q238,193 272,182 L268,187 Q238,198 210,191Z" fill="#1c1917" />
      <line x1="272" y1="182" x2="294" y2="172" stroke="#1c1917" strokeWidth="2" />
      {/* cọ */}
      <path d="M26,176 Q30,134 42,100" stroke="#1e1b4b" strokeWidth="4" fill="none" />
      <g stroke="#1e1b4b" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M42,100 Q22,92 8,106" />
        <path d="M42,100 Q36,80 20,78" />
        <path d="M42,100 Q56,84 72,90" />
        <path d="M42,100 Q60,98 68,114" />
      </g>
    </svg>
  );
}

/** Singapore — Marina Bay Sands về đêm, pháo hoa */
function SingaporeArt() {
  const burst = (x: number, y: number, c: string) => (
    <g stroke={c} strokeWidth="1.6" strokeLinecap="round" opacity="0.9" transform={`translate(${x} ${y})`}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i * 36 * Math.PI) / 180;
        return <line key={i} x1={Math.cos(a) * 4} y1={Math.sin(a) * 4} x2={Math.cos(a) * 13} y2={Math.sin(a) * 13} />;
      })}
    </g>
  );
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="sg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070b1f" />
          <stop offset="0.6" stopColor="#1e3a8a" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="sg-tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="sg-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#070b1f" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#sg-sky)" />
      {[[30, 20], [96, 14], [210, 26], [286, 18], [250, 56], [58, 62], [180, 12]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.1" fill="#fff" opacity="0.8" />
      ))}
      {burst(58, 44, '#fbbf24')}
      {burst(266, 36, '#f472b6')}
      {/* nhà thấp hai bên */}
      <g fill="#0b1220">
        <rect x="0" y="118" width="22" height="34" />
        <rect x="22" y="106" width="16" height="46" />
        <rect x="38" y="124" width="24" height="28" />
        <rect x="64" y="130" width="22" height="22" />
        <rect x="236" y="128" width="20" height="24" />
        <rect x="256" y="110" width="18" height="42" />
        <rect x="274" y="122" width="22" height="30" />
        <rect x="296" y="112" width="24" height="40" />
      </g>
      <path d="M6,124 L6,150 M30,112 L30,150 M46,130 L46,150 M264,116 L264,150 M284,128 L284,150 M306,118 L306,150" stroke="#fde68a" strokeWidth="1.4" strokeDasharray="1.4 3.4" opacity="0.7" />
      {/* Marina Bay Sands */}
      <path d="M104,152 L128,152 L140,60 L126,60Z" fill="url(#sg-tower)" />
      <path d="M146,152 L174,152 L170,52 L150,52Z" fill="url(#sg-tower)" />
      <path d="M216,152 L192,152 L180,60 L194,60Z" fill="url(#sg-tower)" />
      <g stroke="#fde68a" strokeWidth="1.6" strokeDasharray="1.4 3.2" opacity="0.8">
        <path d="M111,150 L130,66 M119,150 L135,66" />
        <path d="M154,150 L155,58 M160,150 L160,56 M166,150 L165,58" />
        <path d="M209,150 L190,66 M201,150 L185,66" />
      </g>
      <path d="M78,52 L240,52 Q252,50 258,43 L256,56 Q248,61 236,61 L84,61 Q72,59 70,48Z" fill="#0b1220" />
      <path d="M82,52 L240,52" stroke="#67e8f9" strokeWidth="1.4" />
      {/* Supertree */}
      <g>
        <rect x="222" y="124" width="3" height="28" fill="#0b1220" />
        <path d="M208,126 Q223.5,106 239,126 Q223.5,120 208,126Z" fill="#c026d3" opacity="0.85" />
      </g>
      {/* nước */}
      <rect x="0" y="152" width="320" height="48" fill="url(#sg-water)" />
      <g stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round" opacity="0.55">
        <path d="M118,158 h26 M148,164 h24 M124,171 h20 M158,178 h30 M104,184 h22" />
      </g>
      <g stroke="#fde68a" strokeWidth="1.4" strokeLinecap="round" opacity="0.45">
        <path d="M150,160 h8 M182,168 h10 M132,176 h12 M202,176 h8" />
      </g>
    </svg>
  );
}

/** Malaysia — Tháp đôi Petronas lúc chạng vạng */
function MalaysiaArt() {
  const steps: [number, number][] = [[16, 100], [14, 84], [11, 68], [8, 54], [5, 42], [2.5, 32]];
  const tower = (c: number) => {
    const right: string[] = [`${c + 16},164`];
    steps.forEach(([hw, y], i) => {
      right.push(`${c + hw},${y}`);
      const next = steps[i + 1];
      right.push(`${c + (next ? next[0] : 0)},${y}`);
    });
    right.push(`${c},22`);
    const left = [...right].reverse().slice(1).map((p) => {
      const [x, y] = p.split(',').map(Number);
      return `${2 * c - x},${y}`;
    });
    return `M${right.join(' L')} L${left.join(' L')} Z`;
  };
  return (
    <svg {...SVG_PROPS}>
      <defs>
        <linearGradient id="my-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e1b4b" />
          <stop offset="0.45" stopColor="#6d28d9" />
          <stop offset="0.8" stopColor="#f472b6" />
          <stop offset="1" stopColor="#fdba74" />
        </linearGradient>
        <linearGradient id="my-tower" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#94a3b8" />
          <stop offset="0.5" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#64748b" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#my-sky)" />
      <circle cx="262" cy="52" r="14" fill="#fef3c7" opacity="0.9" />
      <circle cx="262" cy="52" r="26" fill="#fef3c7" opacity="0.18" />
      <ellipse cx="60" cy="46" rx="32" ry="6" fill="#fff" opacity="0.16" />
      <ellipse cx="220" cy="90" rx="28" ry="5" fill="#fff" opacity="0.14" />
      {/* nền thành phố */}
      <g fill="#2e1065" opacity="0.9">
        <rect x="70" y="120" width="16" height="44" />
        <rect x="86" y="132" width="20" height="32" />
        <rect x="224" y="124" width="18" height="40" />
        <rect x="242" y="108" width="14" height="56" />
        <rect x="256" y="130" width="24" height="34" />
        <rect x="280" y="118" width="20" height="46" />
        <rect x="300" y="134" width="20" height="30" />
      </g>
      {/* tháp KL */}
      <g fill="#2e1065">
        <rect x="39" y="92" width="2.4" height="72" />
        <ellipse cx="40.2" cy="94" rx="7" ry="4.5" />
        <rect x="39.6" y="70" width="1.2" height="22" />
      </g>
      {/* Petronas */}
      <path d={tower(128)} fill="url(#my-tower)" />
      <path d={tower(192)} fill="url(#my-tower)" />
      <rect x="144" y="96" width="32" height="5" fill="#cbd5e1" />
      <path d="M144,96 L176,101 M176,96 L144,101" stroke="#64748b" strokeWidth="1" />
      <g stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="1.4 3" opacity="0.75">
        <path d="M122,160 L122,104 M128,160 L128,64 M134,160 L134,104" />
        <path d="M186,160 L186,104 M192,160 L192,64 M198,160 L198,104" />
      </g>
      {/* mặt đất */}
      <path d="M0,200 L0,166 C80,158 160,168 240,160 S300,160 320,164 L320,200Z" fill="#1e1b4b" />
      <path d="M0,200 L0,184 C70,178 150,188 230,182 S300,180 320,184 L320,200Z" fill="#0f0a2e" />
    </svg>
  );
}

/** Thẻ "& nhiều điểm đến khác": quả địa cầu + đường bay. wide = bản ngang cho màn hình lớn */
function MoreArt({ wide = false }: { wide?: boolean }) {
  const id = wide ? 'mow' : 'mo';
  const stars: [number, number][] = [[30, 30], [60, 150], [270, 40], [290, 150], [230, 20], [90, 20]];
  const extra: [number, number][] = [[-150, 40], [-100, 150], [-60, 90], [-20, 28], [370, 30], [420, 140], [470, 60], [380, 172]];
  return (
    <svg {...SVG_PROPS} viewBox={wide ? '-190 0 700 200' : SVG_PROPS.viewBox}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b1d4a" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
        <radialGradient id={`${id}-globe`} cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#7dd3fc" />
          <stop offset="0.6" stopColor="#2563eb" />
          <stop offset="1" stopColor="#1e3a8a" />
        </radialGradient>
        <clipPath id={`${id}-clip`}><circle cx="160" cy="100" r="50" /></clipPath>
      </defs>
      <rect x="-190" y="0" width="700" height="200" fill={`url(#${id}-bg)`} />
      {(wide ? [...stars, ...extra] : stars).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" opacity="0.7" />
      ))}
      <g transform="translate(0 -10)">
        <circle cx="160" cy="100" r="50" fill={`url(#${id}-globe)`} />
        <g clipPath={`url(#${id}-clip)`}>
          <path d="M118,78 Q132,64 150,72 Q160,84 146,96 Q130,100 120,92Z" fill="#34d399" opacity="0.85" />
          <path d="M164,92 Q186,80 202,94 Q206,112 190,124 Q172,126 166,110Z" fill="#34d399" opacity="0.85" />
          <path d="M140,118 Q152,114 158,126 Q154,142 142,140Z" fill="#34d399" opacity="0.8" />
          <ellipse cx="160" cy="100" rx="50" ry="18" fill="none" stroke="#fff" strokeOpacity="0.3" />
          <ellipse cx="160" cy="100" rx="22" ry="50" fill="none" stroke="#fff" strokeOpacity="0.3" />
          <path d="M110,100 H210" stroke="#fff" strokeOpacity="0.25" />
        </g>
        <circle cx="160" cy="100" r="50" fill="none" stroke="#bae6fd" strokeOpacity="0.5" />
      </g>
      {/* đường bay + máy bay */}
      <path d={wide ? 'M-120,160 Q130,-10 400,60' : 'M40,150 Q160,10 280,60'} fill="none" stroke="#fde68a" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
      <g transform={`translate(${wide ? 400 : 280} 60) rotate(28)`} fill="#fff">
        <path d="M0,-9 L3,-2 L15,3 L15,6 L3,3 L2,11 L6,14 L6,16 L0,14.5 L-6,16 L-6,14 L-2,11 L-3,3 L-15,6 L-15,3 L-3,-2Z" transform="rotate(90)" />
      </g>
      <circle cx={wide ? -120 : 40} cy={wide ? 160 : 150} r="3.2" fill="#fde68a" />
    </svg>
  );
}

interface Destination {
  key: string;
  country: string;
  landmark: string;
  art: ReactNode;
  accent: string;
}

const DESTINATIONS: Destination[] = [
  { key: 'cn', country: 'Trung Quốc', landmark: 'Vạn Lý Trường Thành', art: <ChinaArt />, accent: '#f97316' },
  { key: 'th', country: 'Thái Lan', landmark: 'Chùa Wat Arun', art: <ThailandArt />, accent: '#ec4899' },
  { key: 'sg', country: 'Singapore', landmark: 'Marina Bay Sands', art: <SingaporeArt />, accent: '#38bdf8' },
  { key: 'my', country: 'Malaysia', landmark: 'Tháp đôi Petronas', art: <MalaysiaArt />, accent: '#a78bfa' },
  { key: 'more', country: '& nhiều hơn nữa', landmark: 'Những chân trời mới', art: (
      <>
        <div className="lg:hidden w-full h-full"><MoreArt /></div>
        <div className="hidden lg:block w-full h-full"><MoreArt wide /></div>
      </>
    ), accent: '#2dd4bf' },
];

/** Khu vực nổi bật cho phần thưởng chuyến du lịch quốc tế của Kỳ II */
export function DestinationShowcase() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      aria-label="Phần thưởng chuyến du lịch quốc tế Kỳ II"
      className="relative overflow-hidden rounded-3xl mb-6 p-4 sm:p-6 text-white shadow-[0_10px_40px_rgba(11,29,74,0.35)] border border-white/10"
      style={{ background: 'linear-gradient(135deg, #0b1d4a 0%, #1e3a8a 55%, #0f766e 100%)' }}
    >
      {/* đường bay trang trí */}
      <svg aria-hidden="true" viewBox="0 0 800 160" preserveAspectRatio="none" className="absolute inset-x-0 top-0 w-full h-28 opacity-40 pointer-events-none">
        <path d="M-20,120 Q200,10 420,70 T820,20" fill="none" stroke="#fde68a" strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" />
      </svg>
      <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-amber-300/10 blur-2xl pointer-events-none" />
      <div className="travel-plane absolute top-3 left-0 pointer-events-none text-amber-200" aria-hidden="true">
        <Plane size={22} fill="currentColor" className="rotate-[20deg]" />
      </div>

      <div className="relative z-10 text-center mb-5 sm:mb-6 pt-2">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-amber-200 text-[11px] sm:text-xs font-bold uppercase tracking-widest">
          <Plane size={13} fill="currentColor" />
          Phần thưởng Kỳ II
        </span>
        <h3 className="mt-3 text-xl sm:text-3xl font-heading font-black uppercase tracking-wide">
          Chuyến du lịch{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-300">quốc tế</span>
        </h3>
        <p className="mt-2 text-xs sm:text-sm text-white/70 max-w-xl mx-auto leading-relaxed">
          Dành cho Đại sứ và Quản lý xuất sắc Kỳ II — được tài trợ 100% hoặc 50% chi phí chuyến đi.
        </p>
      </div>

      <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {DESTINATIONS.map((d, i) => (
          <motion.figure
            key={d.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.45 }}
            className={`group relative m-0 overflow-hidden rounded-2xl border border-white/15 shadow-lg ${
              i === DESTINATIONS.length - 1 ? 'col-span-2 lg:col-span-4' : ''
            }`}
            style={{ boxShadow: `0 8px 24px ${d.accent}33` }}
          >
            <div className={`${i === DESTINATIONS.length - 1 ? 'aspect-[16/8] lg:aspect-[16/4.5]' : 'aspect-[8/5]'} overflow-hidden`}>
              <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-110">{d.art}</div>
            </div>
            <figcaption className="absolute inset-x-0 bottom-0 px-3 pt-8 pb-2.5 bg-gradient-to-t from-black/75 via-black/40 to-transparent">
              <p className="text-sm sm:text-base font-heading font-extrabold leading-tight drop-shadow">{d.country}</p>
              <p className="text-[10px] sm:text-[11px] font-medium text-white/75 leading-tight">{d.landmark}</p>
              <span className="mt-1.5 block h-0.5 w-8 rounded-full transition-all duration-500 group-hover:w-14" style={{ background: d.accent }} />
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </motion.section>
  );
}
