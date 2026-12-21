import type { CategoryResult } from '../data/liveData';
import { motion } from 'framer-motion';
import { Clock, Flag, Gauge, Zap } from 'lucide-react';

const DEFAULT_GOAL = 75_000_000;

function fmtMoney(n: number) {
  return n.toLocaleString('vi-VN');
}
function fmtMillions(n: number) {
  const m = n / 1_000_000;
  return m.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
}

/**
 * Đại sứ bứt tốc dạng đường đua: mỗi Đại sứ là một chiếc xe trên làn của mình,
 * vị trí xe = doanh số tháng / mốc đích. Đủ mốc thì "về đích" (vạch caro bên phải).
 */
export function RaceTrackCard({ data, index, lastUpdated }: { data: CategoryResult; index: number; lastUpdated?: Date | null }) {
  const goal = data.goal && data.goal > 0 ? data.goal : DEFAULT_GOAL;
  const racers = [...data.topRankers, ...data.otherRankers]
    .map(r => ({ ...r, revenue: r.score || 0 }))
    .sort((a, b) => b.revenue - a.revenue);
  const finished = racers.filter(r => r.revenue >= goal && r.highlight !== false);
  const leaderRatio = racers.length ? Math.min(racers[0].revenue / goal, 1) : 0;

  const fmtUpdated = (d: Date) =>
    d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });


  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5, ease: 'easeOut' }}
      className="rounded-3xl overflow-hidden mb-6 border border-red-500/30 bg-[#0b0f1a] shadow-[0_8px_40px_rgba(0,0,0,0.45)]"
    >
      {/* Header: cờ caro + tốc độ */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0b0f1a] via-[#1a0b10] to-[#7f1d1d]">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-2.5 opacity-90"
          style={{ backgroundImage: 'repeating-conic-gradient(#fff 0% 25%, #111827 0% 50%)', backgroundSize: '10px 10px' }}
        />
        {/* vệt tốc độ */}
        <div aria-hidden className="absolute inset-0 opacity-30 pointer-events-none">
          {[18, 34, 52, 70, 86].map((top, i) => (
            <span
              key={i}
              className="race-streak absolute h-px bg-gradient-to-l from-transparent via-white to-transparent"
              style={{ top: `${top}%`, right: `${4 + i * 9}%`, width: `${90 + i * 22}px`, animationDelay: `${i * 0.17}s` }}
            />
          ))}
        </div>
        <div className="relative z-10 px-4 sm:px-6 pt-6 pb-4 sm:pt-7 sm:pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-heading font-extrabold text-white flex items-center gap-2 sm:gap-3 select-none">
              <span className="p-2 bg-red-500/20 border border-red-400/30 rounded-xl shrink-0">
                <Gauge className="w-5 h-5 text-red-400" />
              </span>
              <span className="italic tracking-wide uppercase">{data.categoryName.replace(/^\d+\.\s*/, '')}</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-white/55 font-medium mt-1.5 sm:ml-[52px] leading-relaxed">
              Chạm vạch đích {fmtMillions(goal)} triệu doanh số tháng cuối quý để giành suất tham dự GEA
            </p>
          </div>
          <div className="sm:ml-0 shrink-0 flex items-center gap-2">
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
        <div className="px-2 sm:px-6 py-4 sm:py-5">
          {/* Trục mốc */}
          <div className="relative flex items-center justify-between text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-white/40 mb-2 pl-9 sm:pl-12 pr-1">
            <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-red-400" /> Xuất phát</span>
            <span className="flex items-center gap-1 text-yellow-300">
              Vạch đích · {fmtMillions(goal)} triệu <Flag className="w-3 h-3" />
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:gap-2.5">
            {racers.map((r, i) => {
              const ratio = Math.min(r.revenue / goal, 1);
              const done = r.revenue >= goal;
              const pct = Math.round((r.revenue / goal) * 100);
              const left = Math.max(0, goal - r.revenue);
              // xe chạy trong khoảng 3%..94% bề rộng làn để không đè lên vạch đích
              const carPos = 3 + ratio * 91;
              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.03 }}
                  className="flex items-stretch gap-2 sm:gap-3"
                >
                  {/* vị trí xuất phát */}
                  <div className={`w-7 sm:w-9 shrink-0 flex items-center justify-center rounded-lg font-black text-[11px] sm:text-sm italic ${
                    done
                      ? 'bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950'
                      : 'bg-white/[0.06] text-white/50 border border-white/10'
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

                    {/* làn đua */}
                    <div className={`relative h-7 sm:h-8 rounded-md overflow-hidden border ${
                      done ? 'border-yellow-400/60 race-finish-glow' : 'border-white/10'
                    } bg-[#1c2231]`}>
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
                        transition={{ delay: 0.35 + i * 0.04, duration: 1.1, ease: 'easeOut' }}
                        className={`absolute inset-y-0 left-0 ${
                          done
                            ? 'bg-gradient-to-r from-transparent via-amber-500/30 to-yellow-300/60'
                            : 'bg-gradient-to-r from-transparent via-red-500/20 to-red-500/50'
                        }`}
                      />
                      {/* vạch đích caro */}
                      <div
                        aria-hidden
                        className="absolute right-0 inset-y-0 w-3 sm:w-4"
                        style={{ backgroundImage: 'repeating-conic-gradient(#fff 0% 25%, #111827 0% 50%)', backgroundSize: '8px 8px' }}
                      />
                      {/* xe */}
                      <motion.div
                        initial={{ left: '3%' }}
                        animate={{ left: `${carPos}%` }}
                        transition={{ delay: 0.35 + i * 0.04, duration: 1.1, ease: 'easeOut' }}
                        className="absolute top-1/2 z-10"
                        style={{ transform: 'translate(-50%, -50%)' }}
                      >
                        <span
                          className="race-car block text-[20px] sm:text-[26px] leading-none select-none"
                          style={{ transform: 'scaleX(-1)', filter: done ? 'drop-shadow(0 0 6px rgba(250,204,21,0.9))' : undefined }}
                          aria-hidden
                        >
                          🏎️
                        </span>
                      </motion.div>
                    </div>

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

          {leaderRatio > 0 && (
            <p className="mt-4 text-center text-[10px] sm:text-[11px] text-white/35 font-medium">
              Vị trí xe = doanh số tháng 12 / mốc {fmtMillions(goal)} triệu. Trường hợp trên 30 Đại sứ về đích, xét ưu tiên theo thể lệ chương trình.
            </p>
          )}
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
