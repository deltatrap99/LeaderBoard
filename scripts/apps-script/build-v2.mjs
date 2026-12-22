// Tạo lại scripts/apps-script/LeaderboardV2.gs từ api/leaderboard.ts.
// Chạy: node scripts/apps-script/build-v2.mjs
// Sau đó dán toàn bộ LeaderboardV2.gs vào file tương ứng trong Apps Script (thay hết nội dung cũ).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { transformSync } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const src = readFileSync(join(root, 'api', 'leaderboard.ts'), 'utf8');
const js = transformSync(src, { loader: 'ts', target: 'es2020' }).code;

const grab = (re, what) => {
  const m = js.match(re);
  if (!m) throw new Error(`Không tìm thấy ${what} trong api/leaderboard.ts`);
  return m;
};

const month = grab(/^const MONTH = (\d+);.*$/m, 'const MONTH')[0];
const sheet = grab(/^const SHEETS = \{([\s\S]*?)\};/m, 'const SHEETS')[1];
const gid = (k) => grab(new RegExp(`${k}:\\s*["'](\\d+)["']`), `gid ${k}`)[1];
const iStart = js.indexOf('function isEligibleStatus');
const iFetch = js.indexOf('async function fetchCsv');
const iMonth = js.indexOf('function parseMonthData');
const iHandler = js.indexOf('export default async function handler');
if ([iStart, iFetch, iMonth, iHandler].some((i) => i < 0) || !(iStart < iFetch && iFetch < iMonth && iMonth < iHandler)) {
  throw new Error('Cấu trúc api/leaderboard.ts đã đổi, cần chỉnh build-v2.mjs');
}
const parsers = js.slice(iStart, iFetch) + js.slice(iMonth, iHandler);

const out = `// ==================================================
// Leaderboard parser ported from api/leaderboard.ts (the parser the live site uses).
// Reads the month / quarter / semester tabs by gid with the script owner's access,
// so the Sheet never has to be shared outside the organisation.
// FILE NÀY ĐƯỢC SINH TỰ ĐỘNG: sửa api/leaderboard.ts rồi chạy
//   node scripts/apps-script/build-v2.mjs
// Mỗi tháng mới: sửa MONTH + SHEETS (gid) trong api/leaderboard.ts rồi sinh lại.
// ==================================================

var LB_SHEET_ID = "1LktWs8p4xbTToJJaEu2y6RBwj5W26daoVFKiKMNHhJs";
var LB_SHEETS = {
  month: ${gid('month')},
  quarter: ${gid('quarter')},
  semester: ${gid('semester')}
};

function readSheetByGid_(gid) {
  var ss = SpreadsheetApp.openById(LB_SHEET_ID);
  var sheet = ss.getSheets().filter(function (s) { return s.getSheetId() === gid; })[0];
  if (!sheet) throw new Error("Không tìm thấy tab có gid " + gid);
  return sheet.getDataRange().getDisplayValues().map(function (r) {
    return r.map(function (c) { return String(c).trim(); });
  });
}

// Giống handler trong api/leaderboard.ts
function buildLeaderboardJson() {
  var monthRows = readSheetByGid_(LB_SHEETS.month);
  var quarterRows = readSheetByGid_(LB_SHEETS.quarter);
  var semesterRows = readSheetByGid_(LB_SHEETS.semester);

  var m = parseMonthData(monthRows);
  var quarterCategories = parseQuarterData(quarterRows);
  var challengeCategories = [];
  if (m.challengeMonthCategory) challengeCategories.push(m.challengeMonthCategory);
  // Đại sứ bứt tốc và EGC mở rộng nằm ở sheet Quý nhưng hiển thị ở tab Challenge
  ['cat_q4_buttoc', 'cat_q4_egc_mr'].forEach(function (id) {
    var idx = quarterCategories.findIndex(function (c) { return c.categoryId === id; });
    if (idx >= 0) challengeCategories.push(quarterCategories.splice(idx, 1)[0]);
  });
  return {
    month: m.categories,
    quarter: quarterCategories,
    semester: parseSemesterData(semesterRows),
    challenge: challengeCategories
  };
}

// Kiểm tra nhanh (chạy trong Apps Script, xem ở Execution log): in số dòng mỗi hạng mục
function debugSummary() {
  var d = buildLeaderboardJson();
  ['month', 'quarter', 'semester', 'challenge'].forEach(function (t) {
    Logger.log(t + ': ' + d[t].map(function (c) {
      return c.categoryId + '=' + ((c.topRankers || []).length + (c.otherRankers || []).length);
    }).join(' | '));
  });
}

// ---------- ported parsing code ----------
${month}
${parsers}`;

writeFileSync(join(root, 'scripts', 'apps-script', 'LeaderboardV2.gs'), out);
console.log('Đã ghi LeaderboardV2.gs', out.length, 'ký tự; sheet:', sheet.replace(/\s+/g, ' ').trim());
