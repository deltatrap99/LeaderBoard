import { forwardRef } from 'react';
import type { CSSProperties } from 'react';
import type { Ambassador, CategoryResult } from '../data/liveData';
import logo from '../assets/ge-logo.png';

/** Bề rộng cố định của ảnh truyền thông (px). Xuất ra x2 nên PNG thực tế rộng 2160px. */
export const POSTER_WIDTH = 1080;

const DEFAULT_GOAL = 75_000_000;
const BG = '#0a0d14';

const MEDAL = {
  1: { metal: '#ffd24a', metal2: '#f59e0b', ink: '#3b2200', label: 'Quán quân' },
  2: { metal: '#e3e8f2', metal2: '#9aa6bd', ink: '#1b2433', label: 'Á quân' },
  3: { metal: '#eaa970', metal2: '#b0652b', ink: '#2e1503', label: 'Quý quân' },
} as const;

const CHECKER: CSSProperties = {
  backgroundImage: 'repeating-conic-gradient(#fff 0% 25%, #111827 0% 50%)',
  backgroundSize: '10px 10px',
};

const fmtMoney = (n: number) => n.toLocaleString('vi-VN');
const fmtMillions = (n: number) => (n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
/** Giá trị toàn số/ngày/phần trăm dùng chữ số đua cỡ lớn; chữ (vd Cấp bậc) dùng font thường cho dễ đọc. */
const NUMERIC = /^[\d.,%\s/-]+$/;
const cleanTitle = (s: string) => s.replace(/^\d+(\.\d+)*\.\s*/, '');

/** Các cột số liệu hiển thị cho một người (bỏ cột trạng thái, vì đã có huy hiệu riêng). */
function getCells(r: Ambassador, c: CategoryResult): { label: string; value: string }[] {
  if (r.columns && r.columns.length) {
    return r.columns
      .filter(col => !col.label.toLowerCase().includes('trạng thái'))
      .map(col => ({ label: col.label, value: String(col.value) }));
  }
  const out: { label: string; value: string }[] = [];
  const fmt = (v: number | string | undefined, label?: string) => {
    if (v == null) return '—';
    if (typeof v === 'string') return v;
    return label && label.includes('%') ? `${(v * 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%` : v.toLocaleString('vi-VN');
  };
  out.push({ label: c.scoreLabels?.[0] ?? 'Thành tích', value: fmt(r.score, c.scoreLabels?.[0]) });
  if (r.score2 != null) out.push({ label: c.scoreLabels?.[1] ?? '', value: fmt(r.score2, c.scoreLabels?.[1]) });
  return out;
}

function isDone(r: Ambassador) {
  return !!r.highlight;
}

function RankPlate({ pos, size = 52 }: { pos: number; size?: number }) {
  const m = pos <= 3 ? MEDAL[pos as 1 | 2 | 3] : null;
  return (
    <div
      className="shrink-0 flex flex-col items-center justify-center rounded-md font-race"
      style={{
        width: size,
        height: size,
        transform: 'skewX(-6deg)',
        background: m ? `linear-gradient(160deg, ${m.metal}, ${m.metal2})` : 'rgba(255,255,255,0.07)',
        color: m ? m.ink : 'rgba(255,255,255,0.6)',
        boxShadow: m ? 'inset 0 0 0 2px rgba(255,255,255,0.55)' : 'inset 0 0 0 1px rgba(255,255,255,0.12)',
        fontSize: size * 0.55,
        lineHeight: 1,
      }}
    >
      {pos}
    </div>
  );
}

/** Bảng xếp hạng thông thường: hàng top 3 có viền kim loại, còn lại là hàng phẳng. */
function TableSection({ data, rows }: { data: CategoryResult; rows: Ambassador[] }) {
  const labels = rows.length ? getCells(rows[0], data).map(c => c.label) : [];
  const colW = labels.length >= 3 ? 150 : 180;
  const cols = `64px minmax(0,1fr) ${labels.map(() => `${colW}px`).join(' ')}`.trim();
  return (
    <div>
      <div className="grid items-end gap-4 px-5 pb-2 text-[13px] font-semibold text-white/45" style={{ gridTemplateColumns: cols }}>
        <span />
        <span>Đại sứ</span>
        {labels.map((l, i) => <span key={i} className="text-right leading-tight">{l}</span>)}
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((r, i) => {
          const pos = i + 1;
          const m = pos <= 3 ? MEDAL[pos as 1 | 2 | 3] : null;
          const cells = getCells(r, data);
          const done = isDone(r);
          return (
            <div
              key={`${r.id}-${i}`}
              className="grid items-center gap-4 rounded-xl px-5"
              style={{
                gridTemplateColumns: cols,
                height: m ? 84 : 64,
                background: m ? `linear-gradient(100deg, ${m.metal}26, rgba(255,255,255,0.03) 60%)` : 'rgba(255,255,255,0.035)',
                border: m ? `1.5px solid ${m.metal}aa` : '1px solid rgba(255,255,255,0.07)',
                boxShadow: m ? `0 0 22px ${m.metal}22` : undefined,
              }}
            >
              <RankPlate pos={pos} size={m ? 56 : 44} />
              <div className="min-w-0">
                {m && <p className="text-[12px] font-bold tracking-[0.16em] uppercase" style={{ color: m.metal }}>{m.label}</p>}
                <p className={`truncate font-heading font-extrabold text-white ${m ? 'text-[24px]' : 'text-[19px]'} leading-tight`}>
                  {r.name}
                  <span className="ml-2 font-mono text-[13px] font-medium text-white/35">#{r.id}</span>
                </p>
                <p className={`text-[13px] font-semibold ${done ? 'text-emerald-400' : 'text-white/35'}`}>
                  {r.region ? `${r.region} · ` : ''}{r.status ?? (done ? 'Đủ điều kiện xét giải' : 'Chưa đủ điều kiện')}
                </p>
              </div>
              {cells.map((cell, k) => (
                <span
                  key={k}
                  className={`text-right tabular-nums leading-tight ${
                    NUMERIC.test(cell.value) ? `font-race leading-none ${m ? 'text-[34px]' : 'text-[26px]'}` : `font-heading font-bold ${m ? 'text-[19px]' : 'text-[16px]'}`
                  }`}
                  style={{ color: k === 0 ? (m ? m.metal : '#fff') : 'rgba(255,255,255,0.78)' }}
                >
                  {cell.value}
                </span>
              ))}
              {/* chừa chỗ nếu hàng này ít cột hơn tiêu đề */}
              {Array.from({ length: Math.max(0, labels.length - cells.length) }).map((_, k) => <span key={`pad${k}`} />)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Đại sứ bứt tốc: mỗi người một làn đua, xe chạy theo % so với mốc đích. */
function RaceSection({ data, rows }: { data: CategoryResult; rows: Ambassador[] }) {
  const goal = data.goal && data.goal > 0 ? data.goal : DEFAULT_GOAL;
  return (
    <div className="flex flex-col gap-3">
      {rows.map((r, i) => {
        const pos = i + 1;
        const m = pos <= 3 ? MEDAL[pos as 1 | 2 | 3] : null;
        const revenue = r.score || 0;
        const ratio = Math.min(revenue / goal, 1);
        const done = revenue >= goal;
        const carPos = 3 + ratio * 91;
        const pct = Math.round((revenue / goal) * 100);
        const laneH = m ? 56 : 38;
        return (
          <div
            key={`${r.id}-${i}`}
            className="rounded-xl p-[1.5px]"
            style={{ background: m ? `linear-gradient(120deg, ${m.metal}, ${m.metal2}66 45%, transparent 85%)` : 'rgba(255,255,255,0.08)' }}
          >
            <div className="race-carbon rounded-[10px] px-5" style={{ paddingTop: m ? 16 : 11, paddingBottom: m ? 14 : 10 }}>
              <div className="flex items-center gap-4" style={{ marginBottom: m ? 12 : 8 }}>
                <RankPlate pos={pos} size={m ? 60 : 42} />
                <div className="min-w-0 flex-1">
                  {m && <p className="text-[12px] font-bold tracking-[0.16em] uppercase" style={{ color: m.metal }}>{m.label}</p>}
                  <p className={`truncate font-heading font-extrabold text-white leading-tight ${m ? 'text-[26px]' : 'text-[19px]'}`}>
                    {r.name}
                    <span className="ml-2 font-mono text-[13px] font-medium text-white/35">#{r.id}</span>
                  </p>
                </div>
                <p className={`shrink-0 font-race tabular-nums leading-none ${m ? 'text-[40px]' : 'text-[28px]'}`} style={{ color: m ? m.metal : done ? '#fde047' : '#fff' }}>
                  {fmtMoney(revenue)}
                  <span className="text-white/35 text-[0.55em]"> ₫</span>
                </p>
              </div>
              <div className="relative overflow-hidden rounded-md border" style={{ height: laneH, background: '#161c2b', borderColor: m ? `${m.metal}99` : 'rgba(255,255,255,0.1)' }}>
                {m && <div className="race-curb absolute inset-x-0 top-0" style={{ height: 4 }} />}
                {m && <div className="race-curb absolute inset-x-0 bottom-0" style={{ height: 4 }} />}
                <div
                  className="absolute inset-x-0 top-1/2 h-px opacity-40"
                  style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.9) 0 14px, transparent 14px 34px)' }}
                />
                <div
                  className="absolute inset-y-0 left-0"
                  style={{
                    width: `${carPos}%`,
                    background: m
                      ? `linear-gradient(90deg, transparent, ${m.metal}33 55%, ${m.metal}aa)`
                      : done
                        ? 'linear-gradient(90deg, transparent, rgba(245,158,11,0.3), rgba(253,224,71,0.6))'
                        : 'linear-gradient(90deg, transparent, rgba(239,68,68,0.2), rgba(239,68,68,0.5))',
                  }}
                />
                <div className="absolute right-0 inset-y-0" style={{ ...CHECKER, width: m ? 22 : 16 }} />
                <div className="absolute top-1/2" style={{ left: `${carPos}%`, transform: 'translate(-50%, -50%)' }}>
                  <span
                    className="block leading-none"
                    style={{ fontSize: m ? 44 : 30, transform: 'scaleX(-1)', filter: done ? `drop-shadow(0 0 7px ${m ? m.metal : '#facc15'})` : undefined }}
                  >
                    🏎️
                  </span>
                </div>
              </div>
              <div className="flex justify-between mt-1.5 text-[13px] font-bold">
                <span className="whitespace-nowrap" style={{ color: done ? (m ? m.metal : '#facc15') : 'rgba(255,255,255,0.45)' }}>
                  {done ? `🏁 Về đích · vượt mốc ${pct - 100}%` : `${pct}% quãng đường`}
                </span>
                <span className={`whitespace-nowrap ${done ? 'text-emerald-400' : 'text-red-300/80'}`}>
                  {done ? 'Đủ điều kiện xét giải' : `Còn thiếu ${fmtMillions(goal - revenue)} triệu`}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface PosterProps {
  categories: CategoryResult[];
  /** Số người hiển thị mỗi hạng mục; null = tất cả. */
  topN: number | null;
  updatedAt?: Date | null;
}

/**
 * Ảnh truyền thông: bề rộng cố định 1080px, chiều cao theo nội dung.
 * Không dùng animation để ảnh chụp ra luôn đúng một khung hình.
 */
export const ExportPoster = forwardRef<HTMLDivElement, PosterProps>(function ExportPoster({ categories, topN, updatedAt }, ref) {
  const stamp = (updatedAt ?? new Date()).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <div ref={ref} className="relative overflow-hidden text-white" style={{ width: POSTER_WIDTH, background: BG }}>
      {/* đầu ảnh */}
      <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0b0f1a 0%, #1c0a10 55%, #8a1c1c 130%)' }}>
        <div className="race-curb absolute inset-x-0 top-0" style={{ height: 10 }} />
        <div className="absolute inset-x-0 opacity-80" style={{ ...CHECKER, top: 10, height: 8, backgroundSize: '8px 8px' }} />
        <div className="relative px-12 pt-14 pb-9 flex items-end justify-between gap-6">
          <div>
            <img src={logo} alt="Galaxy Education" style={{ height: 44, width: 'auto', filter: 'brightness(0) invert(1)' }} />
            <p className="font-race uppercase text-[58px] leading-[1.0] mt-5">Galaxy Elite Awards 2026</p>
            <p className="text-[18px] font-medium text-white/65 mt-2">Bảng thi đua Đại sứ Giáo dục</p>
          </div>
          <div className="text-right shrink-0 pb-1">
            <p className="text-[13px] font-semibold text-white/45">Số liệu cập nhật</p>
            <p className="font-race text-[30px] leading-none text-yellow-300 mt-1">{stamp}</p>
          </div>
        </div>
      </div>

      {/* các hạng mục */}
      <div className="race-carbon px-12 py-10 flex flex-col gap-12">
        {categories.length === 0 && <p className="text-center text-white/40 text-[20px] py-16">Chưa chọn hạng mục nào.</p>}
        {categories.map(c => {
          const all = [...c.topRankers, ...c.otherRankers];
          const isRace = c.categoryId === 'cat_q4_buttoc';
          const rows = (isRace ? [...all].sort((a, b) => (b.score || 0) - (a.score || 0)) : all).slice(0, topN ?? all.length);
          return (
            <section key={c.categoryId}>
              <div className="flex items-end justify-between gap-6 mb-5">
                <h3 className="font-race uppercase text-[42px] leading-[1.02]">{cleanTitle(c.categoryName)}</h3>
                <span className="shrink-0 mb-1 text-[16px] font-bold text-yellow-300">
                  {isRace && c.goal ? `Vạch đích ${fmtMillions(c.goal)} triệu · ` : ''}
                  {topN ? `Top ${Math.min(topN, all.length)}` : `${all.length} Đại sứ`}
                </span>
              </div>
              <div className="race-curb mb-5 rounded-sm" style={{ height: 4, opacity: 0.85 }} />
              {rows.length === 0
                ? <p className="text-white/40 text-[18px] py-6 text-center">Chưa có dữ liệu.</p>
                : isRace ? <RaceSection data={c} rows={rows} /> : <TableSection data={c} rows={rows} />}
            </section>
          );
        })}
      </div>

      {/* chân ảnh */}
      <div className="px-12 py-6 text-[14px] leading-relaxed text-white/45 border-t border-white/10" style={{ background: '#070a10' }}>
        * Đây chỉ là kết quả tạm tính. Kết quả đạt giải chính thức sẽ được công bố sau khi tổng kết kỳ xét giải, dựa trên dữ liệu đã đối soát theo quy định của Galaxy Education.
      </div>
    </div>
  );
});
