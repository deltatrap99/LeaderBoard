import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Download, Loader2, X } from 'lucide-react';
import type { CategoryResult, LeaderboardData } from '../data/liveData';
import { ExportPoster, POSTER_WIDTH } from './ExportPoster';

type TabKey = 'month' | 'quarter' | 'semester' | 'challenge';
const TAB_ORDER: TabKey[] = ['month', 'quarter', 'semester', 'challenge'];
const TOP_CHOICES = [3, 5, 10, 20, 30];

interface Props {
  data: LeaderboardData;
  activeTab: TabKey;
  tabLabels: Record<TabKey, string>;
  lastUpdated: Date | null;
  onClose: () => void;
}

const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function download(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Hộp thoại xuất ảnh PNG truyền thông: chọn hạng mục, chọn top bao nhiêu, xem trước rồi tải về. */
export function ExportDialog({ data, activeTab, tabLabels, lastUpdated, onClose }: Props) {
  const allCategories = useMemo(() => {
    const m = new Map<string, { cat: CategoryResult; tab: TabKey }>();
    for (const tab of TAB_ORDER) for (const cat of data[tab] ?? []) m.set(cat.categoryId, { cat, tab });
    return m;
  }, [data]);

  const [selected, setSelected] = useState<string[]>(() => (data[activeTab] ?? []).map(c => c.categoryId));
  const [topN, setTopN] = useState<number | null>(10);
  const [custom, setCustom] = useState('');
  const [mode, setMode] = useState<'one' | 'each'>('one');
  const [scale, setScale] = useState<1 | 2>(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const previewBox = useRef<HTMLDivElement>(null);
  const [previewW, setPreviewW] = useState(480);
  const posterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [heights, setHeights] = useState<number[]>([]);

  // Đóng bằng phím Esc và khoá cuộn nền khi hộp thoại mở
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [busy, onClose]);

  useLayoutEffect(() => {
    const el = previewBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPreviewW(el.clientWidth));
    ro.observe(el);
    setPreviewW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Giữ nguyên thứ tự hiển thị trên web, không theo thứ tự bấm chọn
  const ordered = [...allCategories.values()].map(v => v.cat).filter(c => selected.includes(c.categoryId));
  const groups: CategoryResult[][] = mode === 'one' ? (ordered.length ? [ordered] : []) : ordered.map(c => [c]);

  // Đo chiều cao thật của từng ảnh để khung xem trước co đúng tỉ lệ (chạy mỗi lần render, có chặn lặp khi chiều cao không đổi)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const next = groups.map((_, i) => posterRefs.current[i]?.offsetHeight ?? 0);
    setHeights(prev => (prev.length === next.length && prev.every((h, i) => h === next[i]) ? prev : next));
  });

  const toggle = (id: string) => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const setTabAll = (tab: TabKey, on: boolean) => {
    const ids = (data[tab] ?? []).map(c => c.categoryId);
    setSelected(s => (on ? [...new Set([...s, ...ids])] : s.filter(x => !ids.includes(x))));
  };

  const applyCustom = (v: string) => {
    setCustom(v);
    const n = parseInt(v, 10);
    if (Number.isFinite(n) && n > 0) setTopN(n);
  };

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      // đợi font Google tải xong để ảnh không bị rơi về font hệ thống
      await document.fonts?.ready;
      const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      for (let i = 0; i < groups.length; i++) {
        const node = posterRefs.current[i];
        if (!node) continue;
        const url = await toPng(node, {
          pixelRatio: scale,
          cacheBust: true,
          backgroundColor: '#0a0d14',
          width: POSTER_WIDTH,
          height: node.offsetHeight,
          style: { transform: 'none', margin: '0' },
        });
        const name = mode === 'one'
          ? `gea-bang-thi-dua-${selected.length}-hang-muc-top${topN ?? 'all'}-${day}.png`
          : `gea-${slug(groups[i][0].categoryName)}-top${topN ?? 'all'}-${day}.png`;
        download(url, name);
        // tránh trình duyệt chặn nhiều lần tải liên tiếp
        await new Promise(r => setTimeout(r, 350));
      }
    } catch (e) {
      console.error(e);
      setError('Không tạo được ảnh. Hãy thử giảm số hạng mục hoặc chọn chất lượng 1x.');
    } finally {
      setBusy(false);
    }
  };

  const s = Math.max(0.2, Math.min(1, (previewW - 48) / POSTER_WIDTH));
  const chip = (on: boolean) =>
    `px-3.5 py-1.5 rounded-full text-sm font-bold border transition-colors ${
      on ? 'bg-yellow-400 text-amber-950 border-yellow-300' : 'bg-white/5 text-white/70 border-white/15 hover:bg-white/10'
    }`;

  return (
    <div className="fixed inset-0 z-[100] flex items-stretch sm:items-center justify-center bg-black/75 sm:p-6" role="dialog" aria-modal="true" aria-label="Xuất ảnh truyền thông">
      <div className="w-full max-w-6xl max-h-full flex flex-col lg:flex-row overflow-hidden sm:rounded-3xl border border-white/10 bg-[#0e1320] text-white shadow-2xl">
        {/* Cột tuỳ chọn */}
        <div className="lg:w-[340px] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 max-h-[55vh] lg:max-h-none">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <h2 className="font-heading font-extrabold text-lg">Xuất ảnh truyền thông</h2>
            <button onClick={onClose} disabled={busy} className="p-2 rounded-lg hover:bg-white/10 disabled:opacity-40" aria-label="Đóng">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-6">
            <section>
              <p className="text-xs font-bold text-white/50 mb-2">Hạng mục ({selected.length} đã chọn)</p>
              <div className="flex flex-col gap-4">
                {TAB_ORDER.filter(t => (data[t] ?? []).length > 0).map(tab => {
                  const ids = data[tab].map(c => c.categoryId);
                  const allOn = ids.every(id => selected.includes(id));
                  return (
                    <div key={tab}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-extrabold text-yellow-300">{tabLabels[tab]}</span>
                        <button className="text-xs font-semibold text-white/55 hover:text-white underline-offset-2 hover:underline" onClick={() => setTabAll(tab, !allOn)}>
                          {allOn ? 'Bỏ chọn' : 'Chọn hết'}
                        </button>
                      </div>
                      <div className="flex flex-col">
                        {data[tab].map(c => (
                          <label key={c.categoryId} className="flex items-start gap-2.5 py-1.5 cursor-pointer text-sm text-white/85 hover:text-white">
                            <input type="checkbox" className="mt-0.5 accent-yellow-400 w-4 h-4 shrink-0" checked={selected.includes(c.categoryId)} onChange={() => toggle(c.categoryId)} />
                            <span className="leading-snug">{c.categoryName}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <p className="text-xs font-bold text-white/50 mb-2">Lấy top bao nhiêu mỗi hạng mục</p>
              <div className="flex flex-wrap gap-2 items-center">
                {TOP_CHOICES.map(n => (
                  <button key={n} className={chip(topN === n && !custom)} onClick={() => { setTopN(n); setCustom(''); }}>Top {n}</button>
                ))}
                <button className={chip(topN === null)} onClick={() => { setTopN(null); setCustom(''); }}>Tất cả</button>
                <label className="flex items-center gap-2 text-sm text-white/60 ml-1">
                  Khác
                  <input
                    inputMode="numeric"
                    value={custom}
                    onChange={e => applyCustom(e.target.value.replace(/\D/g, ''))}
                    placeholder="vd 7"
                    className="w-16 px-2 py-1.5 rounded-lg bg-white/5 border border-white/15 text-white text-sm outline-none focus:border-yellow-400"
                  />
                </label>
              </div>
            </section>

            <section>
              <p className="text-xs font-bold text-white/50 mb-2">Cách xuất</p>
              <div className="flex flex-col gap-1.5">
                {([['one', 'Gộp thành 1 ảnh dài'], ['each', 'Mỗi hạng mục 1 ảnh riêng']] as const).map(([v, t]) => (
                  <label key={v} className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input type="radio" name="mode" className="accent-yellow-400" checked={mode === v} onChange={() => setMode(v)} />
                    {t}
                  </label>
                ))}
              </div>
            </section>

            <section>
              <p className="text-xs font-bold text-white/50 mb-2">Chất lượng</p>
              <div className="flex gap-2">
                <button className={chip(scale === 2)} onClick={() => setScale(2)}>Sắc nét · 2160 px</button>
                <button className={chip(scale === 1)} onClick={() => setScale(1)}>Nhẹ · 1080 px</button>
              </div>
            </section>
          </div>

          <div className="px-5 py-4 border-t border-white/10">
            {error && <p className="text-sm text-red-300 mb-2">{error}</p>}
            <button
              onClick={run}
              disabled={busy || groups.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {busy ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
              {busy ? 'Đang tạo ảnh…' : groups.length > 1 ? `Tải ${groups.length} ảnh PNG` : 'Tải ảnh PNG'}
            </button>
          </div>
        </div>

        {/* Xem trước */}
        <div className="flex-1 min-w-0 min-h-0 overflow-y-auto bg-[#070a10] p-4 sm:p-6" ref={previewBox}>
          {groups.length === 0 ? (
            <p className="text-center text-white/40 py-20">Chọn ít nhất một hạng mục để xem trước.</p>
          ) : (
            <div className="flex flex-col gap-6 items-center">
              {groups.map((g, i) => (
                <div key={g.map(c => c.categoryId).join('|')} style={{ width: POSTER_WIDTH * s, height: (heights[i] || 0) * s }} className="relative shrink-0 rounded-lg overflow-hidden ring-1 ring-white/10">
                  <div style={{ position: 'absolute', top: 0, left: 0, transform: `scale(${s})`, transformOrigin: 'top left' }}>
                    <ExportPoster ref={el => { posterRefs.current[i] = el; }} categories={g} topN={topN} updatedAt={lastUpdated} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
