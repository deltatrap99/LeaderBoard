import { GE_LEADERBOARD_DATA } from './mockData';

export interface Ambassador {
  id: string;
  name: string;
  avatar?: string;
  score: number;
  score2?: number | string;        // Cột thứ 2 (vd: Doanh số N-1 mới, Ngày tham gia)
  scoreLabel?: string;    // Label cột 1 (vd: Số lượng N-1 mới active)
  score2Label?: string;   // Label cột 2
  region?: string;
  highlight?: boolean;    // Badge highlight cho người đạt target
  status?: string;        // Ghi chú trạng thái (đủ điều kiện, chưa đủ điều kiện,...)
  columns?: { label: string; value: string | number }[]; // Mảng các cột dữ liệu động
  rank?: number;          // Xếp hạng cụ thể (nếu có từ file)
  hideBadge?: boolean;    // Ẩn badge trạng thái
  tier?: string;          // Hạng đạt được trong hạng mục gộp (vd: 'egc' | 'egc_mr')
}

export interface CategoryResult {
  categoryId: string;
  categoryName: string;
  categorySubtitle?: string;
  topRankers: Ambassador[]; 
  otherRankers: Ambassador[];
  hasMultipleScores?: boolean;
  scoreLabels?: string[];
  isUpdating?: boolean;   // Đánh dấu hạng mục đang cập nhật giải
  goal?: number;          // Mốc đích của hạng mục dạng đường đua (vd: Đại sứ bứt tốc)
  totalRankers?: number;  // Tổng số người trong hạng mục trước khi giới hạn hiển thị
}

export interface LeaderboardData {
  month: CategoryResult[];
  quarter: CategoryResult[];
  challenge: CategoryResult[];
  semester: CategoryResult[];
}

/**
 * Fetch leaderboard data from Vercel API (cached, pre-parsed JSON).
 * Fallback: fetch directly from Apps Script URL.
 */
/** Mỗi hạng mục chỉ hiển thị tối đa số người này (bục vinh danh + bảng gộp lại). */
export const MAX_RANKERS_PER_CATEGORY = 30;

/**
 * Giới hạn số người mỗi hạng mục. Giữ nguyên thứ tự: bục vinh danh trước,
 * rồi đến bảng (người đủ điều kiện đã được xếp trước người chưa đủ).
 */
export function capCategories(data: LeaderboardData, max = MAX_RANKERS_PER_CATEGORY): LeaderboardData {
  const cap = (c: CategoryResult): CategoryResult => {
    const total = (c.topRankers || []).length + (c.otherRankers || []).length;
    const top = (c.topRankers || []).slice(0, max);
    const others = (c.otherRankers || []).slice(0, Math.max(0, max - top.length));
    return { ...c, topRankers: top, otherRankers: others, totalRankers: total };
  };
  return {
    month: (data.month || []).map(cap),
    quarter: (data.quarter || []).map(cap),
    challenge: (data.challenge || []).map(cap),
    semester: (data.semester || []).map(cap),
  };
}

export async function fetchLeaderboardData(_sheetUrl?: string): Promise<LeaderboardData> {
  // Try Vercel API first (has CDN cache)
  try {
    const res = await fetch('/api/leaderboard');
    if (res.ok) {
      return capCategories(await res.json());
    }
  } catch {
    // Fallback below
  }

  // Fallback: direct Apps Script call
  const appsScriptUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
  if (appsScriptUrl) {
    try {
      const res = await fetch(`${appsScriptUrl}?action=leaderboard`);
      if (res.ok) {
        return capCategories(await res.json());
      }
    } catch {
      // Fallback below
    }
  }

  // Nếu không fetch được (ví dụ chạy local không có .env)
  // Trả về mock data thay vì mảng rỗng để dễ test UI
  console.warn("Dùng Mock Data do không kết nối được với API");
  return GE_LEADERBOARD_DATA;
}
