import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readFileSync } from 'fs';
import { join } from 'path';

let cache: { data: any; timestamp: number } | null = null;
const CACHE_TTL = 30 * 60 * 1000; // 30 phút

const MONTH = 12; // tháng đang xét (nhãn hiển thị)
const SHEET_ID = '1LktWs8p4xbTToJJaEu2y6RBwj5W26daoVFKiKMNHhJs';
const SHEETS = {
  month: '1825632611',    // Tháng 12
  quarter: '1455763186',  // Quý IV
  semester: '1782144566', // Kỳ II
};

function isEligibleStatus(s: string): boolean {
  if (!s) return false;
  const lower = s.toLowerCase();
  if (lower.includes('chưa')) return false;
  return lower.includes('đủ điều kiện') || lower.includes('đạt điều kiện');
}

function parseNum(s: string): number {
  if (!s) return 0;
  return Number(String(s).replace(/\./g, '').replace(/,/g, '.').replace(/[^\d.\-]/g, '')) || 0;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let field = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { inQuotes = !inQuotes; }
    else if (c === ',' && !inQuotes) { row.push(field.trim()); field = ''; }
    else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field.trim());
      rows.push(row);
      row = []; field = '';
    } else { field += c; }
  }
  if (field || row.length) { row.push(field.trim()); rows.push(row); }
  return rows;
}

function findSection(rows: string[][], num: string): number {
  for (let i = 0; i < rows.length; i++) {
    if (rows[i][0] && rows[i][0].startsWith(num + '.')) return i;
  }
  return -1;
}

async function fetchCsv(gid: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Cannot fetch sheet ${gid}: ${res.status}`);
  const text = await res.text();
  // Sheet không public → Google trả HTML đăng nhập thay vì CSV
  if (/^\s*<(!doctype|html)/i.test(text)) {
    throw new Error(`Sheet ${gid} returned non-CSV (${text.slice(0, 30).trim()})`);
  }
  return parseCsv(text);
}

function parseMonthData(t07: string[][]) {
  const s1 = findSection(t07, '1');
  const s2 = findSection(t07, '2');
  const s3 = findSection(t07, '3');
  const s4 = findSection(t07, '4');
  const s5 = findSection(t07, '5');
  const categories: any[] = [];

  // Helper to find header and almost columns
  function findHeaders(rows: string[][], start: number, end: number) {
    let hdr = -1, almostStart = -1;
    for (let i = start; i < end; i++) {
      if (rows[i][1] === 'Mã Đại sứ' || rows[i][1] === 'Mã ĐS') {
        hdr = i;
        for (let j = 5; j < rows[i].length; j++) {
          if (rows[i][j] === 'Mã Đại sứ' || rows[i][j] === 'Mã ĐS') { almostStart = j; break; }
        }
        break;
      }
    }
    return { hdr, almostStart };
  }

  // 1. Thưởng ĐS Mới Tháng 12
  // Cols: ,Mã, Tên, Ngày tham gia, Doanh số, Thưởng, Đạt/cận đạt
  {
    const { hdr } = findHeaders(t07, s1, s2);
    const eligible: any[] = [], almost: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s2; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || r[5] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        const entry = {
          id: r[1], name: r[2],
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          // Bỏ cột Thưởng (r[5]), chỉ lấy Ngày + Doanh số
          columns: [{ label: 'Ngày tham gia', value: r[3] || '' }, { label: 'Doanh số cá nhân', value: r[4] || '0' }],
          score2: r[3] || '', score2Label: 'Ngày tham gia',
          score: parseNum(r[4]), scoreLabel: 'Doanh số cá nhân'
        };
        if (elig) eligible.push(entry); else almost.push(entry);
      }
    }
    categories.push({
      categoryId: 'cat_month_dsm', categoryName: `1. THƯỞNG ĐẠI SỨ MỚI THÁNG ${MONTH}`,
      topRankers: eligible.slice(0, 3), otherRankers: [...eligible.slice(3), ...almost],
      hasMultipleScores: true, scoreLabels: ['Ngày tham gia', 'Doanh số cá nhân']
    });
  }

  // 2. ĐS GD Xuất sắc Tháng 12
  // Top 1: DS >= 200M, Top 2: >= 150M, Top 3: >= 100M
  // Cols: ,Mã, Tên, Doanh số, (empty), Đạt/cận đạt
  {
    const { hdr } = findHeaders(t07, s2, s3);
    const allRankers: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s3; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const ds = parseNum(r[3]);
        const statusRaw = (r[5] || r[6] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1], name: r[2],
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: 'Doanh số cá nhân', value: r[3] || '0' }],
          score: ds, scoreLabel: 'Doanh số cá nhân'
        });
      }
    }
    // Lấy top 3 người đủ điều kiện theo doanh số xếp lên bục Top 1/2/3
    const eligible = allRankers.filter(r => r.highlight).sort((a, b) => b.score - a.score);
    const almost = allRankers.filter(r => !r.highlight);
    const podiumRankers = eligible.slice(0, 3).map((r, i) => ({ ...r, rank: i + 1 }));
    const podiumIds = new Set(podiumRankers.map((r: any) => r.id));
    const tableRest = [...eligible.filter((r: any) => !podiumIds.has(r.id)), ...almost];
    categories.push({
      categoryId: 'cat_month_dsgd', categoryName: `2. ĐẠI SỨ GIÁO DỤC XUẤT SẮC THÁNG ${MONTH}`,
      topRankers: podiumRankers,
      otherRankers: tableRest,
      hasMultipleScores: false, scoreLabels: ['Doanh số cá nhân']
    });
  }

  // 3. QL Tuyển dụng Tháng 12
  // Cols: ,Mã, Tên, SL ĐS mới PSDT, Doanh thu ĐS mới, Thưởng, Đạt/cận đạt
  {
    const { hdr } = findHeaders(t07, s3, s4);
    const allRankers: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s4; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1], name: r[2],
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: 'SL Đại sứ mới PSDT', value: r[3] || '0' }, { label: 'Doanh thu ĐS mới', value: r[4] || '0' }],
          score: parseNum(r[3]), scoreLabel: 'SL Đại sứ mới PSDT',
          score2: parseNum(r[4]), score2Label: 'Doanh thu ĐS mới'
        });
      }
    }
    const hasEligible = allRankers.some(r => r.highlight);
    categories.push({
      categoryId: 'cat_month_qltd', categoryName: `3. QUẢN LÝ TUYỂN DỤNG XUẤT SẮC THÁNG ${MONTH}`,
      topRankers: hasEligible ? allRankers.filter(r => r.highlight).slice(0, 3) : [],
      otherRankers: hasEligible ? [...allRankers.filter(r => r.highlight).slice(3), ...allRankers.filter(r => !r.highlight)] : allRankers,
      hasMultipleScores: true, scoreLabels: ['SL Đại sứ mới PSDT', 'Doanh thu ĐS mới']
    });
  }

  // 4. QL Tiêu biểu Tháng 12
  // Cols: Cấp, Mã, Tên, Cấp bậc, Thực đạt, Số ĐS active, Thưởng, Đạt/cận đạt
  {
    let hdr = -1;
    const end4 = s5 > 0 ? s5 : t07.length;
    for (let i = s4; i < end4; i++) {
      if (t07[i][1] === 'Mã Đại sứ') { hdr = i; break; }
    }
    let currentLevel = '';
    const allRankers: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end4; i++) {
        const r = t07[i];
        if (r[0] && r[0].startsWith('Cấp')) currentLevel = r[0];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[7] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1], name: r[2], region: currentLevel,
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: 'Cấp bậc', value: r[3] || '' }, { label: 'Thực đạt mục tiêu cam kết', value: r[4] || '' }, { label: 'Số đại sứ mới active trong đội ngũ', value: r[5] || '0' }],
          score: parseNum(r[4]), scoreLabel: 'Thực đạt mục tiêu cam kết',
          score2: parseNum(r[5]), score2Label: 'Số đại sứ mới active trong đội ngũ'
        });
      }
    }
    const eligible = allRankers.filter(r => r.highlight);
    const almost = allRankers.filter(r => !r.highlight);
    categories.push({
      categoryId: 'cat_month_qltb', categoryName: `4. QUẢN LÝ TIÊU BIỂU THÁNG ${MONTH}`,
      topRankers: eligible.slice(0, 3), 
      otherRankers: [...eligible.slice(3), ...almost],
      hasMultipleScores: true, scoreLabels: ['Cấp bậc', 'Thực đạt mục tiêu cam kết', 'Số đại sứ mới active trong đội ngũ']
    });
  }

  // 5. Challenge đạt vé GEA
  let challengeMonthCategory: any = null;
  if (s5 >= 0) {
    let hdr = -1;
    for (let i = s5; i < t07.length; i++) {
      if (t07[i][1] === 'Mã ĐS' || t07[i][1] === 'Mã Đại sứ') { hdr = i; break; }
    }
    if (hdr >= 0) {
      const allRankers: any[] = [];
      for (let i = hdr + 1; i < t07.length; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[4] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1],
          name: r[2],
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: `Doanh thu tháng ${MONTH}`, value: r[3] || '0' }],
          score: parseNum(r[3]),
          scoreLabel: `Doanh thu tháng ${MONTH}`
        });
      }
      const eligible = allRankers.filter(r => r.highlight);
      const almost = allRankers.filter(r => !r.highlight);
      challengeMonthCategory = {
        categoryId: 'cat_challenge_gea',
        categoryName: '5. CHALLENGE ĐẠT VÉ GEA',
        topRankers: eligible.slice(0, 3).map((r, i) => ({ ...r, rank: i + 1 })),
        otherRankers: [...eligible.slice(3), ...almost],
        hasMultipleScores: false,
        scoreLabels: [`Doanh thu tháng ${MONTH}`]
      };
      categories.push(challengeMonthCategory);
    }
  }

  return { categories, challengeMonthCategory };
}

// Xác định các mục trong sheet Quý theo TIÊU ĐỀ (không theo số thứ tự),
// vì sheet có thể đánh trùng số (vd. hai mục "3.") hoặc có mục không đánh số (Bứt tốc).
type QuarterSectionKey = 'top3' | 'vang' | 'vangMR' | 'qltd' | 'qltb' | 'buttoc';
function findQuarterSections(rows: string[][]) {
  const found: { key: QuarterSectionKey; row: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const c0 = (rows[i][0] || '').trim();
    if (!c0) continue;
    const up = c0.toUpperCase();
    let key: QuarterSectionKey | null = null;
    if (/^\d+\.\s/.test(c0)) {
      if (up.includes('TOP 3')) key = 'top3';
      else if (up.includes('MỞ RỘNG')) key = 'vangMR';
      else if (up.includes('VÀNG')) key = 'vang';
      else if (up.includes('TUYỂN DỤNG')) key = 'qltd';
      else if (up.includes('TIÊU BIỂU')) key = 'qltb';
      else if (up.includes('BỨT TỐC')) key = 'buttoc';
    } else if (up.startsWith('GIẢI THƯỞNG') && up.includes('BỨT TỐC')) {
      key = 'buttoc';
    }
    if (key && !found.some(f => f.key === key)) found.push({ key, row: i });
  }
  const sections: Partial<Record<QuarterSectionKey, { start: number; end: number }>> = {};
  const starts = found.map(f => f.row).sort((a, b) => a - b);
  for (const f of found) {
    const next = starts.find(s => s > f.row);
    sections[f.key] = { start: f.row, end: next ?? rows.length };
  }
  return sections;
}

function findHeaderIn(rows: string[][], start: number, end: number): { hdr: number; col: number } {
  for (let i = start; i < end; i++) {
    for (let j = 0; j < Math.min(3, rows[i].length); j++) {
      const c = (rows[i][j] || '').trim().toLowerCase();
      if (c === 'mã đại sứ' || c === 'mã đs') return { hdr: i, col: j };
    }
  }
  return { hdr: -1, col: 0 };
}

function parseQuarterData(q3: string[][]) {
  const sec = findQuarterSections(q3);
  const categories: any[] = [];

  // Danh sách Vàng / Vàng mở rộng: cùng cấu trúc cột
  function parseGoldRaw(start: number, end: number) {
    const { hdr, col } = findHeaderIn(q3, start, end);
    const list: { id: string; name: string; hv: string; ds: string; team: string; elig: boolean }[] = [];
    if (hdr < 0) return list;
    for (let i = hdr + 1; i < end; i++) {
      const r = q3[i].slice(col);
      if (!r[0] || !/^\d+$/.test(r[0])) continue;
      list.push({
        id: r[0], name: (r[1] || '').trim(), hv: r[2] || '0', ds: r[3] || '0',
        team: r[4] || '', elig: isEligibleStatus((r[5] || '').trim()),
      });
    }
    return list;
  }

  // 1. Top 3 ĐS GD Xuất sắc Quý IV
  {
    const s = sec.top3;
    const rankers: any[] = [];
    if (s) {
      const { hdr, col } = findHeaderIn(q3, s.start, s.end);
      if (hdr >= 0) {
        for (let i = hdr + 1; i < s.end; i++) {
          const r = q3[i].slice(col);
          if (!r[0] || !/^\d+$/.test(r[0])) break;
          rankers.push({
            id: r[0], name: (r[1] || '').trim(), highlight: true,
            columns: [{ label: 'Số HV tuyển sinh', value: r[2] || '0' }, { label: 'Doanh số quý', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }],
            score: parseNum(r[2]), scoreLabel: 'Số HV tuyển sinh',
            score2: parseNum(r[3]), score2Label: 'Doanh số quý',
            rank: parseNum(r[5]), hideBadge: true
          });
        }
      }
    }
    categories.push({
      categoryId: 'cat_q4_top3', categoryName: '1. TOP 3 ĐẠI SỨ GIÁO DỤC XUẤT SẮC QUÝ IV',
      topRankers: rankers.slice(0, 3), otherRankers: rankers.slice(3),
      hasMultipleScores: true, scoreLabels: ['Số HV tuyển sinh', 'Doanh số quý', 'Team'],
      isUpdating: rankers.length === 0
    });
  }

  // 2. Đại sứ Vàng (EGC) Quý IV = EGC + EGC mở rộng gộp một hạng mục.
  // Cùng một người có thể có mặt ở cả hai danh sách: lấy số liệu đầy đủ từ danh sách EGC,
  // đạt ở danh sách nào thì gắn nhãn danh sách đó (ưu tiên EGC).
  if (sec.vang || sec.vangMR) {
    const egc = sec.vang ? parseGoldRaw(sec.vang.start, sec.vang.end) : [];
    const mr = sec.vangMR ? parseGoldRaw(sec.vangMR.start, sec.vangMR.end) : [];
    const merged = new Map<string, any>();
    for (const e of egc) merged.set(e.id, { ...e, tier: e.elig ? 'egc' : '' });
    for (const m of mr) {
      const cur = merged.get(m.id);
      if (!cur) merged.set(m.id, { ...m, tier: m.elig ? 'egc_mr' : '' });
      else if (!cur.elig && m.elig) merged.set(m.id, { ...cur, elig: true, tier: 'egc_mr' });
    }
    const tierText = (t: string) => t === 'egc' ? 'Đạt EGC' : t === 'egc_mr' ? 'Đạt EGC mở rộng' : 'Chưa đủ điều kiện';
    const tierOrder = (t: string) => t === 'egc' ? 0 : t === 'egc_mr' ? 1 : 2;
    const all = [...merged.values()].sort((x, y) =>
      tierOrder(x.tier) - tierOrder(y.tier) || parseNum(y.ds) - parseNum(x.ds));
    const rankers = all.map(e => ({
      id: e.id, name: e.name,
      highlight: e.elig, tier: e.tier,
      status: e.elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
      columns: [
        { label: 'Số HV tuyển sinh', value: e.hv }, { label: 'Doanh số quý', value: e.ds },
        { label: 'Team', value: e.team }, { label: 'Trạng thái điều kiện', value: tierText(e.tier) },
      ],
      score: parseNum(e.hv), scoreLabel: 'Số HV tuyển sinh',
      score2: parseNum(e.ds), score2Label: 'Doanh số quý',
    }));
    categories.push({
      categoryId: 'cat_q4_vang', categoryName: '2. ĐẠI SỨ VÀNG (EGC) QUÝ IV',
      categorySubtitle: 'EGC: từ 25 HV tuyển sinh & doanh số từ 200 triệu · EGC mở rộng: doanh số từ 250 triệu, không yêu cầu tuyển sinh',
      topRankers: [],
      otherRankers: rankers,
      hasMultipleScores: true, scoreLabels: ['Số HV tuyển sinh', 'Doanh số quý', 'Team', 'Trạng thái điều kiện']
    });
  }

  // 4. QL Tuyển dụng Quý IV
  if (sec.qltd) {
    const { start, end } = sec.qltd;
    const { hdr, col } = findHeaderIn(q3, start, end);
    const allRankers: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i].slice(col);
        if (!r[0] || !/^\d+$/.test(r[0])) continue;
        const statusRaw = (r[5] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[0], name: (r[1] || '').trim(),
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: 'Số lượng Đại sứ mới active', value: r[2] || '0' }, { label: 'Tổng doanh số Đại sứ mới active', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }, { label: 'Trạng thái điều kiện', value: r[5] || '' }],
          score: parseNum(r[2]), scoreLabel: 'Số lượng Đại sứ mới active',
          score2: parseNum(r[3]), score2Label: 'Tổng doanh số Đại sứ mới active'
        });
      }
    }
    const hasEligible = allRankers.some(r => r.highlight);
    categories.push({
      categoryId: 'cat_q4_qltd', categoryName: '3. QUẢN LÝ TUYỂN DỤNG XUẤT SẮC QUÝ IV',
      topRankers: hasEligible ? allRankers.filter(r => r.highlight).slice(0, 3) : [],
      otherRankers: hasEligible ? [...allRankers.filter(r => r.highlight).slice(3), ...allRankers.filter(r => !r.highlight)] : allRankers,
      hasMultipleScores: true, scoreLabels: ['Số lượng Đại sứ mới active', 'Tổng doanh số Đại sứ mới active', 'Team', 'Trạng thái điều kiện']
    });
  }

  // 5. QL Tiêu biểu Quý IV (chia theo cấp)
  if (sec.qltb) {
    const { start, end } = sec.qltb;
    let hdr = -1;
    for (let i = start; i < end; i++) {
      if (q3[i][1] === 'Mã Đại sứ' && (q3[i][2] || '').includes('Họ và tên')) { hdr = i; break; }
    }
    let currentLevel = '';
    const levelGroups: Record<string, any[]> = {};
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i];
        if (r[0] && r[0].startsWith('Cấp')) currentLevel = r[0];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        if (!levelGroups[currentLevel]) levelGroups[currentLevel] = [];
        levelGroups[currentLevel].push({
          id: r[1], name: (r[2] || '').trim(), region: r[3] || currentLevel,
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [
            { label: 'Cấp bậc', value: r[3] || '' },
            { label: 'Thực đạt mục tiêu cam kết', value: r[4] || '' },
            { label: 'Số đại sứ mới active trong đội ngũ', value: r[5] || '0' },
            { label: 'Trạng thái điều kiện', value: r[6] || '' }
          ],
          score: parseNum(r[4]), scoreLabel: 'Thực đạt mục tiêu cam kết',
          score2: parseNum(r[5]), score2Label: 'Số đại sứ mới active trong đội ngũ'
        });
      }
    }
    const levelOrder = Object.keys(levelGroups);
    if (levelOrder.length > 0) {
      let subIdx = 1;
      for (const level of levelOrder) {
        const ambassadors = levelGroups[level];
        if (!ambassadors.length) continue;
        categories.push({
          categoryId: `cat_q4_qltb_${subIdx}`,
          categoryName: `4.${subIdx}. QUẢN LÝ TIÊU BIỂU QUÝ IV - ${level || 'Khác'}`,
          topRankers: [],
          otherRankers: ambassadors,
          hasMultipleScores: true,
          scoreLabels: ['Cấp bậc', 'Thực đạt mục tiêu cam kết', 'Số đại sứ mới active trong đội ngũ', 'Trạng thái điều kiện'],
        });
        subIdx++;
      }
    } else {
      categories.push({
        categoryId: 'cat_q4_qltb',
        categoryName: '4. QUẢN LÝ TIÊU BIỂU QUÝ IV',
        topRankers: [],
        otherRankers: [],
        hasMultipleScores: true,
        scoreLabels: ['Cấp bậc', 'Thực đạt mục tiêu cam kết', 'Số đại sứ mới active trong đội ngũ', 'Trạng thái điều kiện'],
        isUpdating: true
      });
    }
  }

  // 6. Đại sứ bứt tốc tháng cuối quý (Tháng 12)
  if (sec.buttoc) {
    const { start, end } = sec.buttoc;
    const { hdr, col } = findHeaderIn(q3, start, end);
    const allRankers: any[] = [];
    const dtLabel = `Doanh thu tháng ${MONTH}`;
    // Mốc về đích: dòng ngay dưới tiêu đề "Top | Doanh số tháng ... | Giá trị giải thưởng"
    let goal = 75000000;
    for (let i = start; i < Math.min(end, start + 12); i++) {
      if ((q3[i][1] || '').trim() === 'Top' && /doanh số/i.test(q3[i][2] || '')) {
        const g = parseNum(q3[i + 1]?.[2] || '');
        if (g > 0) goal = g;
        break;
      }
    }
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i].slice(col);
        if (!r[0] || !/^\d+$/.test(r[0].trim())) continue;
        const statusRaw = (r[4] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[0].trim(), name: (r[1] || '').trim(),
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: dtLabel, value: r[2] || '0' }, { label: 'Team', value: r[3] || '' }, { label: 'Trạng thái điều kiện', value: r[4] || '' }],
          score: parseNum(r[2]), scoreLabel: dtLabel,
        });
      }
    }
    categories.push({
      categoryId: 'cat_q4_buttoc', categoryName: `5. ĐẠI SỨ BỨT TỐC THÁNG ${MONTH}`,
      goal,
      topRankers: [],
      otherRankers: allRankers,
      hasMultipleScores: true, scoreLabels: [dtLabel, 'Team', 'Trạng thái điều kiện']
    });
  }

  return categories;
}

function parseSemesterData(k2: string[][]) {
  const categories: any[] = [];
  let hdr = -1, rightStart = -1;
  for (let i = 0; i < k2.length; i++) {
    if (k2[i][0] === 'Mã Đại sứ' && k2[i].some(c => c.includes('Doanh số Kỳ II'))) {
      hdr = i;
      for (let j = 6; j < k2[i].length; j++) { if (k2[i][j] === 'Mã Đại sứ') { rightStart = j; break; } }
      break;
    }
  }

  // Left: ĐS GD Xuất sắc Kỳ II
  // Phần thưởng: r[5] = '100% chuyến du lịch quốc tế' / '50% chuyến du lịch quốc tế'
  // Đạt/chưa đạt: r[6]
  {
    const eligible: any[] = [], almost: any[] = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < k2.length; i++) {
        const r = k2[i];
        if (!r[0] || !/^\d+$/.test(r[0])) continue;
        const award = (r[5] || '').trim();
        const statusRaw = (r[6] || '').trim();
        const elig = isEligibleStatus(statusRaw) || isEligibleStatus(award);
        const awardLabel = award.includes('100%') ? '✈️ 100% CHUYẾN DU LỊCH QUỐC TẾ' : award.includes('50%') ? '✈️ 50% CHUYẾN DU LỊCH QUỐC TẾ' : '';
        const entry = {
          id: r[0], name: r[1],
          highlight: elig,
          status: awardLabel || (elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện'),
          columns: [{ label: 'Doanh số Kỳ II', value: r[2] || '0' }, { label: 'Số HV tuyển sinh', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }],
          score: parseNum(r[2]), scoreLabel: 'Doanh số Kỳ II',
          score2: parseNum(r[3]), score2Label: 'Số HV tuyển sinh',
          rank: i - hdr, hideBadge: false
        };
        if (elig) eligible.push(entry); else almost.push(entry);
      }
    }
    const allSorted = [...eligible, ...almost];
    categories.push({
      categoryId: 'cat_k2_dsgd', categoryName: '1. GIẢI ĐẠI SỨ GIÁO DỤC XUẤT SẮC KỲ II',
      topRankers: allSorted.slice(0, 3), 
      otherRankers: allSorted.slice(3),
      hasMultipleScores: true, scoreLabels: ['Doanh số Kỳ II', 'Số HV tuyển sinh', 'Team']
    });
  }

  // Right: QL Xuất sắc Kỳ II
  // Phần thưởng: r[rightStart+4], Đạt: r[rightStart+5]
  {
    const eligible: any[] = [], almost: any[] = [];
    if (hdr >= 0 && rightStart >= 0) {
      for (let i = hdr + 1; i < k2.length; i++) {
        const r = k2[i];
        if (!r[rightStart] || !/^\d+$/.test(r[rightStart])) continue;
        const statusRaw = (r[rightStart + 5] || r[rightStart + 4] || '').trim();
        const elig = isEligibleStatus(statusRaw);
        const entry = {
          id: r[rightStart], name: r[rightStart + 1],
          highlight: elig,
          status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
          columns: [{ label: 'Doanh số Kỳ II', value: r[rightStart + 2] || '0' }, { label: 'Số ĐS Active', value: r[rightStart + 3] || '0' }],
          score: parseNum(r[rightStart + 2]), scoreLabel: 'Doanh số Kỳ II',
          score2: parseNum(r[rightStart + 3]), score2Label: 'Số ĐS Active',
          rank: i - hdr, hideBadge: false
        };
        if (elig) eligible.push(entry); else almost.push(entry);
      }
    }
    const allSorted = [...eligible, ...almost];
    categories.push({
      categoryId: 'cat_k2_qlxs', categoryName: '2. GIẢI QUẢN LÝ XUẤT SẮC KỲ II',
      topRankers: allSorted.slice(0, 3), 
      otherRankers: allSorted.slice(3),
      hasMultipleScores: true, scoreLabels: ['Doanh số Kỳ II', 'Số ĐS Active']
    });
  }

  return categories;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=300');

  // In-memory cache 30 phút
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return res.json(cache.data);
  }

  try {
    // Fetch all 3 CSVs in parallel from Google Sheets
    const [monthCsv, quarterCsv, semesterCsv] = await Promise.all([
      fetchCsv(SHEETS.month),
      fetchCsv(SHEETS.quarter),
      fetchCsv(SHEETS.semester),
    ]);

    const { categories: monthCategories, challengeMonthCategory } = parseMonthData(monthCsv);
    const quarterCategories = parseQuarterData(quarterCsv);
    const challengeCategories: any[] = [];
    if (challengeMonthCategory) {
      challengeCategories.push(challengeMonthCategory);
    }
    // Đại sứ bứt tốc nằm ở sheet Quý nhưng hiển thị ở tab Challenge
    const buttocIdx = quarterCategories.findIndex((c: any) => c.categoryId === 'cat_q4_buttoc');
    if (buttocIdx >= 0) challengeCategories.push(...quarterCategories.splice(buttocIdx, 1));

    const data = {
      month: monthCategories,
      quarter: quarterCategories,
      semester: parseSemesterData(semesterCsv),
      challenge: challengeCategories,
    };

    cache = { data, timestamp: Date.now() };
    res.setHeader('X-Data-Source', 'live');
    return res.json(data);
  } catch (err) {
    console.error('[leaderboard] live fetch failed, serving api_response.json:', err);
    // Fallback: serve from api_response.json (không cache, không để CDN giữ lâu)
    try {
      const filePath = join(process.cwd(), 'api_response.json');
      const staticData = JSON.parse(readFileSync(filePath, 'utf8'));
      res.setHeader('Cache-Control', 's-maxage=60');
      res.setHeader('X-Data-Source', 'fallback');
      return res.json(staticData);
    } catch {
      return res.status(500).json({ error: 'No data available' });
    }
  }
}
