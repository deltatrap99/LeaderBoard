import type { CSSProperties } from 'react';
import type { Ambassador, CategoryResult } from '../data/liveData';
import { motion } from 'framer-motion';
import { Clock, Flag, Trophy, Zap } from 'lucide-react';

const DEFAULT_GOAL = 75_000_000;

function fmtMoney(n: number) {
  return n.toLocaleString('vi-VN');
}
function fmtMillions(n: number) {
  const m = n / 1_000_000;
  return m.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
}

// Ba vị trí dẫn đầu: vàng, bạc, đồng (màu kim loại dùng cho biển số, viền và số tiền)
const MEDAL = {
  1: { metal: '#ffd24a', metal2: '#f59e0b', ink: '#3b2200', label: 'Quán quân' },
  2: { metal: '#e3e8f2', metal2: '#9aa6bd', ink: '#1b2433', label: 'Á quân' },
  3: { metal: '#eaa970', metal2: '#b0652b', ink: '#2e1503', label: 'Quý quân' },
} as const;

type Racer = Ambassador & { revenue: number };

const CHECKER: CSSProperties = {
  backgroundImage: 'repeating-conic-gradient(#fff 0% 25%, #111827 0% 50%)',
  backgroundSize: '8px 8px',
};

/**
 * Đại sứ bứt tốc dạng đường đua: mỗi Đại sứ là một chiếc xe trên làn của mình,
 * vị trí xe = doanh số tháng / mốc đích. Đủ mốc thì "về đích" (vạch caro bên phải).
 * Ba vị trí đầu (P1-P3) được đặt riêng thành làn Podium to hơn, viền kim loại vàng/bạc/đồng.
 */
export function RaceTrackCard({ data, index, lastUpdated }: { data: CategoryResult; index: number; lastUpdated?: Date | null }) {
  const goal = data.goal && data.goal > 0 ? data.goal : DEFAULT_GOAL;
  const racers: Racer[] = [...data.topRankers, ...data.otherRankers]
    .map(r => ({ ...r, revenue: r.score || 0 }))
    .sort((a, b) => b.revenue - a.revenue);
  const finished = racers.filter(r => r.revenue >= goal && r.highlight !== false);
  const podium = racers.slice(0, 3);
  const rest = racers.slice(3);

  const fmtUpdated = (d: Date) =>
    d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const Track = ({ r, i, tall, medal }: { r: Racer; i: number; tall?: boolean; medal?: (typeof MEDAL)[1 | 2 | 3] }) => {
    const ratio = Math.min(r.revenue / goal, 1);
    const done = r.revenue >= goal;
    // xe chạy trong khoảng 3%..94% bề rộng làn để không đè lên vạch đích
    const carPos = 3 + ratio * 91;
    const glow = medal ? medal.metal : '#facc15';
    return (
      <div
        className={`relative overflow-hidden rounded-md border bg-[#161c2b] ${tall ? 'h-12 sm:h-16' : 'h-7 sm:h-8'} ${
          done && !medal ? 'border-yellow-400/60 race-finish-glow' : 'border-white/10'
        }`}
        style={medal ? { borderColor: `${medal.metal}99`, boxShadow: `0 0 18px ${medal.metal}33` } : undefined}
      >
        {tall && <div aria-hidden className="race-curb absolute inset-x-0 top-0 opacity-90" style={{ height: 4 }} />}
        {tall && <div aria-hidden className="race-curb absolute inset-x-0 bottom-0 opacity-90" style={{ height: 4 }} />}
        {/* mặt đường chuyển động */}
        <div
          aria-hidden
          className="race-road absolute inset-x-0 top-1/2 h-px opacity-40"
          style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.9) 0 14px, transparent 14px 34px)', backgroundSize: '48px 1px' }}
        />
        {/* vệt lửa sau xe */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${carPos}%` }}
          transition={{ delay: 0.35 + i * 0.06, duration: 1.2, ease: 'easeOut' }}
          className="absolute inset-y-0 left-0"
          style={{
            background: medal
              ? `linear-gradient(90deg, transparent, ${medal.metal}33 55%, ${medal.metal}aa)`
              : done
                ? 'linear-gradient(90deg, transparent, rgba(245,158,11,0.3), rgba(253,224,71,0.6))'
                : 'linear-gradient(90deg, transparent, rgba(239,68,68,0.2), rgba(239,68,68,0.5))',
          }}
        />
        {/* vạch đích caro */}
        <div aria-hidden className={`absolute right-0 inset-y-0 ${tall ? 'w-4 sm:w-5' : 'w-3 sm:w-4'}`} style={CHECKER} />
        {/* xe */}
        <motion.div
          initial={{ left: '3%' }}
          animate={{ left: `${carPos}%` }}
          transition={{ delay: 0.35 + i * 0.06, duration: 1.2, ease: 'easeOut' }}
          className="absolute top-1/2 z-10"
          style={{ transform: 'translate(-50%, -50%)' }}
        >
          <span
            className={`race-car block leading-none select-none ${tall ? 'text-[30px] sm:text-[40px]' : 'text-[20px] sm:text-[26px]'}`}
            style={{ transform: 'scaleX(-1)', filter: done ? `drop-shadow(0 0 7px ${glow})` : undefined }}
            aria-hidden
          >
            🏎️
          </span>
        </motion.div>
      </div>
    );
  };

  /** Làn Podium cho P1-P3: biển số kim loại, tên và doanh số cỡ lớn, khoảng cách tới xe phía trước. */
  const PodiumLane = ({ r, i }: { r: Racer; i: number }) => {
    const pos = (i + 1) as 1 | 2 | 3;
    const m = MEDAL[pos];
    const done = r.revenue >= goal;
    const pct = Math.round((r.revenue / goal) * 100);
    const ahead = i > 0 ? podium[i - 1] : null;
    const behind = i === 0 ? podium[1] : null;
    const gapText = ahead
      ? `Kém P${i} ${fmtMillions(ahead.revenue - r.revenue)} triệu`
      : behind
        ? `Dẫn P2 ${fmtMillions(r.revenue - behind.revenue)} triệu`
        : 'Dẫn đầu';
    return (
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2 + i * 0.12, duration: 0.5, ease: 'easeOut' }}
        className="relative rounded-xl p-[1.5px]"
        style={{ background: `linear-gradient(120deg, ${m.metal}, ${m.metal2}66 45%, transparent 85%)` }}
      >
        <div className="relative overflow-hidden rounded-[10px] race-carbon px-3 sm:px-4 pt-3 pb-2.5 sm:pt-4 sm:pb-3">
          <div
            aria-hidden
            className="absolute -top-10 -left-10 w-56 h-56 rounded-full pointer-events-none"
            style={{ background: `radial-gradient(closest-side, ${m.metal}${pos === 1 ? '38' : '22'}, transparent)` }}
          />
          {pos === 1 && (
            <span
              aria-hidden
              className="race-shine pointer-events-none absolute inset-y-0 left-0 w-20"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.13), transparent)' }}
            />
          )}

          <div className="relative flex items-center gap-3 sm:gap-4 mb-2.5 sm:mb-3">
            {/* biển số vị trí */}
            <div
              className="shrink-0 -skew-x-6 rounded-md flex flex-col items-center justify-center w-12 h-12 sm:w-16 sm:h-16 shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
              style={{ background: `linear-gradient(160deg, ${m.metal}, ${m.metal2})`, color: m.ink, boxShadow: `inset 0 0 0 2px rgba(255,255,255,0.55), 0 2px 10px rgba(0,0,0,0.45)` }}
            >
              <span className="font-race text-[26px] sm:text-[38px] leading-none">{pos}</span>
              <span className="font-race text-[9px] sm:text-[11px] leading-none mt-0.5 opacity-80">P{pos}</span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] flex items-center gap-1.5" style={{ color: m.metal }}>
                {pos === 1 && <Trophy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                {m.label}
              </p>
              <p className="truncate font-heading font-extrabold text-white text-[15px] sm:text-xl leading-tight">
                {r.name}
                <span className="ml-2 font-mono font-medium text-[10px] sm:text-xs text-white/35">#{r.id}</span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="font-race tabular-nums leading-none text-[22px] sm:text-[34px]" style={{ color: m.metal }}>
                {fmtMoney(r.revenue)}
                <span className="text-white/35 text-[13px] sm:text-lg not-italic font-bold"> ₫</span>
              </p>
              <p className="text-[9px] sm:text-[10px] font-semibold text-white/40 mt-1">doanh số tháng</p>
            </div>
          </div>

          <div className="relative">
            <Track r={r} i={i} tall medal={m} />
          </div>

          <div className="relative flex justify-between items-center mt-1.5 sm:mt-2 text-[10px] sm:text-[11px] font-bold">
            <span style={{ color: m.metal }}>{done ? `🏁 Về đích · vượt mốc ${pct - 100}%` : `${pct}% quãng đường`}</span>
            <span className="text-white/55 flex items-center gap-1">
              <Zap className="w-3 h-3 text-red-400" />
              {gapText}
            </span>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5, ease: 'easeOut' }}
      className="rounded-3xl overflow-hidden mb-6 border border-red-500/30 bg-[#080b12] shadow-[0_8px_40px_rgba(0,0,0,0.5)]"
    >
      {/* Header: gờ giảm tốc, đèn xuất phát, tiêu đề tốc độ */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b0f1a] via-[#1c0a10] to-[#8a1c1c]">
        <div aria-hidden className="race-curb absolute inset-x-0 top-0" style={{ height: 8 }} />
        <div aria-hidden className="absolute inset-x-0 top-2 h-1.5 opacity-80" style={{ ...CHECKER, backgroundSize: '6px 6px' }} />
        {/* vệt tốc độ */}
        <div aria-hidden className="absolute inset-0 opacity-30 pointer-events-none">
          {[22, 38, 54, 70, 86].map((top, i) => (
            <span
              key={i}
              className="race-streak absolute h-px bg-gradient-to-l from-transparent via-white to-transparent"
              style={{ top: `${top}%`, right: `${4 + i * 9}%`, width: `${90 + i * 22}px`, animationDelay: `${i * 0.17}s` }}
            />
          ))}
        </div>
        <div className="relative z-10 px-4 sm:px-6 pt-9 pb-4 sm:pt-10 sm:pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            {/* dàn đèn xuất phát */}
            <div className="flex items-center gap-1.5 mb-2.5" aria-hidden>
              {[0, 1, 2, 3, 4].map(n => (
                <span key={n} className="race-light block w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full" style={{ animationDelay: `${n * 0.18}s` }} />
              ))}
              <span className="ml-2 font-race text-[11px] text-white/45 uppercase">Lap cuối quý</span>
            </div>
            <h2 className="font-race uppercase text-[26px] sm:text-[40px] leading-[1.02] text-white select-none">
              {data.categoryName.replace(/^\d+\.\s*/, '')}
            </h2>
            <p className="text-[11px] sm:text-xs text-white/60 font-medium mt-2 leading-relaxed">
              Chạm vạch đích {fmtMillions(goal)} triệu doanh số tháng cuối quý để giành suất tham dự GEA
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black px-4 py-2 rounded-full bg-yellow-400/15 text-yellow-300 border border-yellow-400/40">
              <Flag className="w-3.5 h-3.5" />
              {finished.length}/{racers.length} đã về đích
            </span>
            <a href="/awards" target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-white border border-white/20 transition-colors whitespace-nowrap">
              Xem lại Chương trình thi đua
            </a>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-2.5 text-[10px] sm:text-[11px] font-medium italic border-b border-amber-500/20 bg-amber-500/10 text-amber-200/80 flex gap-2">
        <span className="text-amber-400 font-black">*</span>
        <span>Đây chỉ là kết quả tạm tính. Kết quả đạt giải chính thức sẽ được công bố sau khi tổng kết kỳ xét giải dựa trên dữ liệu đã được đối soát theo quy định của Galaxy Education.</span>
      </div>

      {racers.length === 0 ? (
        <div className="px-6 py-12 text-center text-amber-300 font-bold text-sm">
          Các tay đua đang xếp hàng xuất phát, hãy cố lên nhé!
        </div>
      ) : (
        <div className="race-carbon px-3 sm:px-6 py-4 sm:py-6">
          {/* Podium P1-P3 */}
          <div className="flex items-center gap-2 mb-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">
            <span className="font-race text-sm sm:text-base text-white/80 normal-case tracking-normal">Podium</span>
            <span className="h-px flex-1 bg-gradient-to-r from-white/25 to-transparent" />
            <span className="flex items-center gap-1 text-yellow-300">
              Vạch đích · {fmtMillions(goal)} triệu <Flag className="w-3 h-3" />
            </span>
          </div>
          <div className="flex flex-col gap-3 sm:gap-3.5">
            {podium.map((r, i) => <PodiumLane key={r.id} r={r} i={i} />)}
          </div>

          {/* Các tay đua còn lại */}
          {rest.length > 0 && (
            <>
              <div className="flex items-center gap-3 mt-6 mb-3">
                <span className="h-2 w-8 sm:w-12 rounded-sm" style={CHECKER} aria-hidden />
                <span className="font-race text-sm sm:text-base text-white/70">Tốp tiếp theo · P4 – P{racers.length}</span>
                <span className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
              </div>
              <div className="flex flex-col gap-2 sm:gap-2.5">
                {rest.map((r, k) => {
                  const i = k + 3;
                  const done = r.revenue >= goal;
                  const pct = Math.round((r.revenue / goal) * 100);
                  const left = Math.max(0, goal - r.revenue);
                  return (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.55 + k * 0.03 }}
                      className="flex items-stretch gap-2 sm:gap-3"
                    >
                      {/* biển số vị trí */}
                      <div className={`w-8 sm:w-10 shrink-0 -skew-x-6 flex items-center justify-center rounded-md font-race text-sm sm:text-lg ${
                        done
                          ? 'bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950'
                          : 'bg-white/[0.06] text-white/55 border border-white/10'
                      }`}>
                        {i + 1}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2 mb-1">
                          <p className={`truncate font-bold text-[11px] sm:text-sm ${done ? 'text-yellow-300' : 'text-white/80'}`}>
                            {r.name}
                            <span className="ml-2 font-mono font-medium text-[9px] sm:text-[11px] text-white/30">#{r.id}</span>
                          </p>
                          <p className="shrink-0 text-[10px] sm:text-xs font-black tabular-nums">
                            <span className={done ? 'text-yellow-300' : 'text-white/75'}>{fmtMoney(r.revenue)}</span>
                            <span className="text-white/30 font-medium"> ₫</span>
                          </p>
                        </div>
                        <Track r={r} i={i} />
                        <div className="flex justify-between mt-0.5 text-[9px] sm:text-[10px] font-semibold">
                          <span className={done ? 'text-yellow-400/90' : 'text-white/35'}>
                            {done ? `🏁 Về đích · vượt mốc ${pct - 100}%` : `${pct}% quãng đường`}
                          </span>
                          <span className={done ? 'text-emerald-400/90' : 'text-red-300/80'}>
                            {done ? 'Đủ điều kiện xét giải' : `Còn thiếu ${fmtMillions(left)} triệu`}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </>
          )}

          <p className="mt-5 text-center text-[10px] sm:text-[11px] text-white/35 font-medium">
            Vị trí xe = doanh số tháng 12 / mốc {fmtMillions(goal)} triệu. Trường hợp trên 30 Đại sứ về đích, xét ưu tiên theo thể lệ chương trình.
          </p>
        </div>
      )}

      {lastUpdated && (
        <div className="px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-end gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-medium border-t border-white/[0.06] text-white/35 bg-white/[0.01] flex-wrap">
          <Clock size={12} className="text-blue-400/70" />
          <span>Số liệu đang được cập nhật đến: <strong className="text-white/60">{fmtUpdated(lastUpdated)}</strong></span>
        </div>
      )}
    </motion.div>
  );
}
