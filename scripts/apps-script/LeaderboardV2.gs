// ==================================================
// Leaderboard parser ported from api/leaderboard.ts (the parser the live site uses).
// Reads the month / quarter / semester tabs by gid with the script owner's access,
// so the Sheet never has to be shared outside the organisation.
// FILE NÀY ĐƯỢC SINH TỰ ĐỘNG: sửa api/leaderboard.ts rồi chạy
//   node scripts/apps-script/build-v2.mjs
// Mỗi tháng mới: sửa MONTH + SHEETS (gid) trong api/leaderboard.ts rồi sinh lại.
// ==================================================

var LB_SHEET_ID = "1LktWs8p4xbTToJJaEu2y6RBwj5W26daoVFKiKMNHhJs";
var LB_SHEETS = {
  month: 1825632611,
  quarter: 1455763186,
  semester: 1782144566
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
  // Đại sứ bứt tốc nằm ở sheet Quý nhưng hiển thị ở tab Challenge
  var buttocIdx = quarterCategories.findIndex(function (c) { return c.categoryId === 'cat_q4_buttoc'; });
  if (buttocIdx >= 0) challengeCategories.push(quarterCategories.splice(buttocIdx, 1)[0]);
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
const MONTH = 12;
function isEligibleStatus(s) {
  if (!s) return false;
  const lower = s.toLowerCase();
  if (lower.includes("ch\u01B0a")) return false;
  return lower.includes("\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n") || lower.includes("\u0111\u1EA1t \u0111i\u1EC1u ki\u1EC7n");
}
function parseNum(s) {
  if (!s) return 0;
  return Number(String(s).replace(/\./g, "").replace(/,/g, ".").replace(/[^\d.\-]/g, "")) || 0;
}
function parseCsv(text) {
  const rows = [];
  let row = [];
  let inQuotes = false;
  let field = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === "," && !inQuotes) {
      row.push(field.trim());
      field = "";
    } else if ((c === "\n" || c === "\r") && !inQuotes) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}
function findSection(rows, num) {
  for (let i = 0; i < rows.length; i++) {
    if (rows[i][0] && rows[i][0].startsWith(num + ".")) return i;
  }
  return -1;
}
function parseMonthData(t07) {
  const s1 = findSection(t07, "1");
  const s2 = findSection(t07, "2");
  const s3 = findSection(t07, "3");
  const s4 = findSection(t07, "4");
  const s5 = findSection(t07, "5");
  const categories = [];
  function findHeaders(rows, start, end) {
    let hdr = -1, almostStart = -1;
    for (let i = start; i < end; i++) {
      if (rows[i][1] === "M\xE3 \u0110\u1EA1i s\u1EE9" || rows[i][1] === "M\xE3 \u0110S") {
        hdr = i;
        for (let j = 5; j < rows[i].length; j++) {
          if (rows[i][j] === "M\xE3 \u0110\u1EA1i s\u1EE9" || rows[i][j] === "M\xE3 \u0110S") {
            almostStart = j;
            break;
          }
        }
        break;
      }
    }
    return { hdr, almostStart };
  }
  {
    const { hdr } = findHeaders(t07, s1, s2);
    const eligible = [], almost = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s2; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || r[5] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        const entry = {
          id: r[1],
          name: r[2],
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          // Bỏ cột Thưởng (r[5]), chỉ lấy Ngày + Doanh số
          columns: [{ label: "Ng\xE0y tham gia", value: r[3] || "" }, { label: "Doanh s\u1ED1 c\xE1 nh\xE2n", value: r[4] || "0" }],
          score2: r[3] || "",
          score2Label: "Ng\xE0y tham gia",
          score: parseNum(r[4]),
          scoreLabel: "Doanh s\u1ED1 c\xE1 nh\xE2n"
        };
        if (elig) eligible.push(entry);
        else almost.push(entry);
      }
    }
    categories.push({
      categoryId: "cat_month_dsm",
      categoryName: `1. TH\u01AF\u1EDENG \u0110\u1EA0I S\u1EE8 M\u1EDAI TH\xC1NG ${MONTH}`,
      topRankers: eligible.slice(0, 3),
      otherRankers: [...eligible.slice(3), ...almost],
      hasMultipleScores: true,
      scoreLabels: ["Ng\xE0y tham gia", "Doanh s\u1ED1 c\xE1 nh\xE2n"]
    });
  }
  {
    const { hdr } = findHeaders(t07, s2, s3);
    const allRankers = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s3; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const ds = parseNum(r[3]);
        const statusRaw = (r[5] || r[6] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1],
          name: r[2],
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: "Doanh s\u1ED1 c\xE1 nh\xE2n", value: r[3] || "0" }],
          score: ds,
          scoreLabel: "Doanh s\u1ED1 c\xE1 nh\xE2n"
        });
      }
    }
    const eligible = allRankers.filter((r) => r.highlight).sort((a, b) => b.score - a.score);
    const almost = allRankers.filter((r) => !r.highlight);
    const podiumRankers = eligible.slice(0, 3).map((r, i) => ({ ...r, rank: i + 1 }));
    const podiumIds = new Set(podiumRankers.map((r) => r.id));
    const tableRest = [...eligible.filter((r) => !podiumIds.has(r.id)), ...almost];
    categories.push({
      categoryId: "cat_month_dsgd",
      categoryName: `2. \u0110\u1EA0I S\u1EE8 GI\xC1O D\u1EE4C XU\u1EA4T S\u1EAEC TH\xC1NG ${MONTH}`,
      topRankers: podiumRankers,
      otherRankers: tableRest,
      hasMultipleScores: false,
      scoreLabels: ["Doanh s\u1ED1 c\xE1 nh\xE2n"]
    });
  }
  {
    const { hdr } = findHeaders(t07, s3, s4);
    const allRankers = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < s4; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1],
          name: r[2],
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: "SL \u0110\u1EA1i s\u1EE9 m\u1EDBi PSDT", value: r[3] || "0" }, { label: "Doanh thu \u0110S m\u1EDBi", value: r[4] || "0" }],
          score: parseNum(r[3]),
          scoreLabel: "SL \u0110\u1EA1i s\u1EE9 m\u1EDBi PSDT",
          score2: parseNum(r[4]),
          score2Label: "Doanh thu \u0110S m\u1EDBi"
        });
      }
    }
    const hasEligible = allRankers.some((r) => r.highlight);
    categories.push({
      categoryId: "cat_month_qltd",
      categoryName: `3. QU\u1EA2N L\xDD TUY\u1EC2N D\u1EE4NG XU\u1EA4T S\u1EAEC TH\xC1NG ${MONTH}`,
      topRankers: hasEligible ? allRankers.filter((r) => r.highlight).slice(0, 3) : [],
      otherRankers: hasEligible ? [...allRankers.filter((r) => r.highlight).slice(3), ...allRankers.filter((r) => !r.highlight)] : allRankers,
      hasMultipleScores: true,
      scoreLabels: ["SL \u0110\u1EA1i s\u1EE9 m\u1EDBi PSDT", "Doanh thu \u0110S m\u1EDBi"]
    });
  }
  {
    let hdr = -1;
    const end4 = s5 > 0 ? s5 : t07.length;
    for (let i = s4; i < end4; i++) {
      if (t07[i][1] === "M\xE3 \u0110\u1EA1i s\u1EE9") {
        hdr = i;
        break;
      }
    }
    let currentLevel = "";
    const allRankers = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end4; i++) {
        const r = t07[i];
        if (r[0] && r[0].startsWith("C\u1EA5p")) currentLevel = r[0];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[7] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1],
          name: r[2],
          region: currentLevel,
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: "C\u1EA5p b\u1EADc", value: r[3] || "" }, { label: "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt", value: r[4] || "" }, { label: "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169", value: r[5] || "0" }],
          score: parseNum(r[4]),
          scoreLabel: "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt",
          score2: parseNum(r[5]),
          score2Label: "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169"
        });
      }
    }
    const eligible = allRankers.filter((r) => r.highlight);
    const almost = allRankers.filter((r) => !r.highlight);
    categories.push({
      categoryId: "cat_month_qltb",
      categoryName: `4. QU\u1EA2N L\xDD TI\xCAU BI\u1EC2U TH\xC1NG ${MONTH}`,
      topRankers: eligible.slice(0, 3),
      otherRankers: [...eligible.slice(3), ...almost],
      hasMultipleScores: true,
      scoreLabels: ["C\u1EA5p b\u1EADc", "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt", "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169"]
    });
  }
  let challengeMonthCategory = null;
  if (s5 >= 0) {
    let hdr = -1;
    for (let i = s5; i < t07.length; i++) {
      if (t07[i][1] === "M\xE3 \u0110S" || t07[i][1] === "M\xE3 \u0110\u1EA1i s\u1EE9") {
        hdr = i;
        break;
      }
    }
    if (hdr >= 0) {
      const allRankers = [];
      for (let i = hdr + 1; i < t07.length; i++) {
        const r = t07[i];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[4] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[1],
          name: r[2],
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: `Doanh thu th\xE1ng ${MONTH}`, value: r[3] || "0" }],
          score: parseNum(r[3]),
          scoreLabel: `Doanh thu th\xE1ng ${MONTH}`
        });
      }
      const eligible = allRankers.filter((r) => r.highlight);
      const almost = allRankers.filter((r) => !r.highlight);
      challengeMonthCategory = {
        categoryId: "cat_challenge_gea",
        categoryName: "5. CHALLENGE \u0110\u1EA0T V\xC9 GEA",
        topRankers: eligible.slice(0, 3).map((r, i) => ({ ...r, rank: i + 1 })),
        otherRankers: [...eligible.slice(3), ...almost],
        hasMultipleScores: false,
        scoreLabels: [`Doanh thu th\xE1ng ${MONTH}`]
      };
      categories.push(challengeMonthCategory);
    }
  }
  return { categories, challengeMonthCategory };
}
function findQuarterSections(rows) {
  const found = [];
  for (let i = 0; i < rows.length; i++) {
    const c0 = (rows[i][0] || "").trim();
    if (!c0) continue;
    const up = c0.toUpperCase();
    let key = null;
    if (/^\d+\.\s/.test(c0)) {
      if (up.includes("TOP 3")) key = "top3";
      else if (up.includes("M\u1EDE R\u1ED8NG")) key = "vangMR";
      else if (up.includes("V\xC0NG")) key = "vang";
      else if (up.includes("TUY\u1EC2N D\u1EE4NG")) key = "qltd";
      else if (up.includes("TI\xCAU BI\u1EC2U")) key = "qltb";
      else if (up.includes("B\u1EE8T T\u1ED0C")) key = "buttoc";
    } else if (up.startsWith("GI\u1EA2I TH\u01AF\u1EDENG") && up.includes("B\u1EE8T T\u1ED0C")) {
      key = "buttoc";
    }
    if (key && !found.some((f) => f.key === key)) found.push({ key, row: i });
  }
  const sections = {};
  const starts = found.map((f) => f.row).sort((a, b) => a - b);
  for (const f of found) {
    const next = starts.find((s) => s > f.row);
    sections[f.key] = { start: f.row, end: next ?? rows.length };
  }
  return sections;
}
function findHeaderIn(rows, start, end) {
  for (let i = start; i < end; i++) {
    for (let j = 0; j < Math.min(3, rows[i].length); j++) {
      const c = (rows[i][j] || "").trim().toLowerCase();
      if (c === "m\xE3 \u0111\u1EA1i s\u1EE9" || c === "m\xE3 \u0111s") return { hdr: i, col: j };
    }
  }
  return { hdr: -1, col: 0 };
}
function parseQuarterData(q3) {
  const sec = findQuarterSections(q3);
  const categories = [];
  function parseGoldRaw(start, end) {
    const { hdr, col } = findHeaderIn(q3, start, end);
    const list = [];
    if (hdr < 0) return list;
    for (let i = hdr + 1; i < end; i++) {
      const r = q3[i].slice(col);
      if (!r[0] || !/^\d+$/.test(r[0])) continue;
      list.push({
        id: r[0],
        name: (r[1] || "").trim(),
        hv: r[2] || "0",
        ds: r[3] || "0",
        team: r[4] || "",
        elig: isEligibleStatus((r[5] || "").trim())
      });
    }
    return list;
  }
  {
    const s = sec.top3;
    const rankers = [];
    if (s) {
      const { hdr, col } = findHeaderIn(q3, s.start, s.end);
      if (hdr >= 0) {
        for (let i = hdr + 1; i < s.end; i++) {
          const r = q3[i].slice(col);
          if (!r[0] || !/^\d+$/.test(r[0])) break;
          rankers.push({
            id: r[0],
            name: (r[1] || "").trim(),
            highlight: true,
            columns: [{ label: "S\u1ED1 HV tuy\u1EC3n sinh", value: r[2] || "0" }, { label: "Doanh s\u1ED1 qu\xFD", value: r[3] || "0" }, { label: "Team", value: r[4] || "" }],
            score: parseNum(r[2]),
            scoreLabel: "S\u1ED1 HV tuy\u1EC3n sinh",
            score2: parseNum(r[3]),
            score2Label: "Doanh s\u1ED1 qu\xFD",
            rank: parseNum(r[5]),
            hideBadge: true
          });
        }
      }
    }
    categories.push({
      categoryId: "cat_q4_top3",
      categoryName: "1. TOP 3 \u0110\u1EA0I S\u1EE8 GI\xC1O D\u1EE4C XU\u1EA4T S\u1EAEC QU\xDD IV",
      topRankers: rankers.slice(0, 3),
      otherRankers: rankers.slice(3),
      hasMultipleScores: true,
      scoreLabels: ["S\u1ED1 HV tuy\u1EC3n sinh", "Doanh s\u1ED1 qu\xFD", "Team"],
      isUpdating: rankers.length === 0
    });
  }
  if (sec.vang || sec.vangMR) {
    const egc = sec.vang ? parseGoldRaw(sec.vang.start, sec.vang.end) : [];
    const mr = sec.vangMR ? parseGoldRaw(sec.vangMR.start, sec.vangMR.end) : [];
    const merged = /* @__PURE__ */ new Map();
    for (const e of egc) merged.set(e.id, { ...e, tier: e.elig ? "egc" : "" });
    for (const m of mr) {
      const cur = merged.get(m.id);
      if (!cur) merged.set(m.id, { ...m, tier: m.elig ? "egc_mr" : "" });
      else if (!cur.elig && m.elig) merged.set(m.id, { ...cur, elig: true, tier: "egc_mr" });
    }
    const tierText = (t) => t === "egc" ? "\u0110\u1EA1t EGC" : t === "egc_mr" ? "\u0110\u1EA1t EGC m\u1EDF r\u1ED9ng" : "Ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n";
    const tierOrder = (t) => t === "egc" ? 0 : t === "egc_mr" ? 1 : 2;
    const all = [...merged.values()].sort((x, y) => tierOrder(x.tier) - tierOrder(y.tier) || parseNum(y.ds) - parseNum(x.ds));
    const rankers = all.map((e) => ({
      id: e.id,
      name: e.name,
      highlight: e.elig,
      tier: e.tier,
      status: e.elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
      columns: [
        { label: "S\u1ED1 HV tuy\u1EC3n sinh", value: e.hv },
        { label: "Doanh s\u1ED1 qu\xFD", value: e.ds },
        { label: "Team", value: e.team },
        { label: "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n", value: tierText(e.tier) }
      ],
      score: parseNum(e.hv),
      scoreLabel: "S\u1ED1 HV tuy\u1EC3n sinh",
      score2: parseNum(e.ds),
      score2Label: "Doanh s\u1ED1 qu\xFD"
    }));
    categories.push({
      categoryId: "cat_q4_vang",
      categoryName: "2. \u0110\u1EA0I S\u1EE8 V\xC0NG (EGC) QU\xDD IV",
      categorySubtitle: "EGC: t\u1EEB 25 HV tuy\u1EC3n sinh & doanh s\u1ED1 t\u1EEB 200 tri\u1EC7u \xB7 EGC m\u1EDF r\u1ED9ng: doanh s\u1ED1 t\u1EEB 250 tri\u1EC7u, kh\xF4ng y\xEAu c\u1EA7u tuy\u1EC3n sinh",
      topRankers: [],
      otherRankers: rankers,
      hasMultipleScores: true,
      scoreLabels: ["S\u1ED1 HV tuy\u1EC3n sinh", "Doanh s\u1ED1 qu\xFD", "Team", "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n"]
    });
  }
  if (sec.qltd) {
    const { start, end } = sec.qltd;
    const { hdr, col } = findHeaderIn(q3, start, end);
    const allRankers = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i].slice(col);
        if (!r[0] || !/^\d+$/.test(r[0])) continue;
        const statusRaw = (r[5] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[0],
          name: (r[1] || "").trim(),
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: "S\u1ED1 l\u01B0\u1EE3ng \u0110\u1EA1i s\u1EE9 m\u1EDBi active", value: r[2] || "0" }, { label: "T\u1ED5ng doanh s\u1ED1 \u0110\u1EA1i s\u1EE9 m\u1EDBi active", value: r[3] || "0" }, { label: "Team", value: r[4] || "" }, { label: "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n", value: r[5] || "" }],
          score: parseNum(r[2]),
          scoreLabel: "S\u1ED1 l\u01B0\u1EE3ng \u0110\u1EA1i s\u1EE9 m\u1EDBi active",
          score2: parseNum(r[3]),
          score2Label: "T\u1ED5ng doanh s\u1ED1 \u0110\u1EA1i s\u1EE9 m\u1EDBi active"
        });
      }
    }
    const hasEligible = allRankers.some((r) => r.highlight);
    categories.push({
      categoryId: "cat_q4_qltd",
      categoryName: "3. QU\u1EA2N L\xDD TUY\u1EC2N D\u1EE4NG XU\u1EA4T S\u1EAEC QU\xDD IV",
      topRankers: hasEligible ? allRankers.filter((r) => r.highlight).slice(0, 3) : [],
      otherRankers: hasEligible ? [...allRankers.filter((r) => r.highlight).slice(3), ...allRankers.filter((r) => !r.highlight)] : allRankers,
      hasMultipleScores: true,
      scoreLabels: ["S\u1ED1 l\u01B0\u1EE3ng \u0110\u1EA1i s\u1EE9 m\u1EDBi active", "T\u1ED5ng doanh s\u1ED1 \u0110\u1EA1i s\u1EE9 m\u1EDBi active", "Team", "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n"]
    });
  }
  if (sec.qltb) {
    const { start, end } = sec.qltb;
    let hdr = -1;
    for (let i = start; i < end; i++) {
      if (q3[i][1] === "M\xE3 \u0110\u1EA1i s\u1EE9" && (q3[i][2] || "").includes("H\u1ECD v\xE0 t\xEAn")) {
        hdr = i;
        break;
      }
    }
    let currentLevel = "";
    const levelGroups = {};
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i];
        if (r[0] && r[0].startsWith("C\u1EA5p")) currentLevel = r[0];
        if (!r[1] || !/^\d+$/.test(r[1])) continue;
        const statusRaw = (r[6] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        if (!levelGroups[currentLevel]) levelGroups[currentLevel] = [];
        levelGroups[currentLevel].push({
          id: r[1],
          name: (r[2] || "").trim(),
          region: r[3] || currentLevel,
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [
            { label: "C\u1EA5p b\u1EADc", value: r[3] || "" },
            { label: "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt", value: r[4] || "" },
            { label: "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169", value: r[5] || "0" },
            { label: "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n", value: r[6] || "" }
          ],
          score: parseNum(r[4]),
          scoreLabel: "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt",
          score2: parseNum(r[5]),
          score2Label: "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169"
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
          categoryName: `4.${subIdx}. QU\u1EA2N L\xDD TI\xCAU BI\u1EC2U QU\xDD IV - ${level || "Kh\xE1c"}`,
          topRankers: [],
          otherRankers: ambassadors,
          hasMultipleScores: true,
          scoreLabels: ["C\u1EA5p b\u1EADc", "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt", "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169", "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n"]
        });
        subIdx++;
      }
    } else {
      categories.push({
        categoryId: "cat_q4_qltb",
        categoryName: "4. QU\u1EA2N L\xDD TI\xCAU BI\u1EC2U QU\xDD IV",
        topRankers: [],
        otherRankers: [],
        hasMultipleScores: true,
        scoreLabels: ["C\u1EA5p b\u1EADc", "Th\u1EF1c \u0111\u1EA1t m\u1EE5c ti\xEAu cam k\u1EBFt", "S\u1ED1 \u0111\u1EA1i s\u1EE9 m\u1EDBi active trong \u0111\u1ED9i ng\u0169", "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n"],
        isUpdating: true
      });
    }
  }
  if (sec.buttoc) {
    const { start, end } = sec.buttoc;
    const { hdr, col } = findHeaderIn(q3, start, end);
    const allRankers = [];
    const dtLabel = `Doanh thu th\xE1ng ${MONTH}`;
    let goal = 75e6;
    for (let i = start; i < Math.min(end, start + 12); i++) {
      if ((q3[i][1] || "").trim() === "Top" && /doanh số/i.test(q3[i][2] || "")) {
        const g = parseNum(q3[i + 1]?.[2] || "");
        if (g > 0) goal = g;
        break;
      }
    }
    if (hdr >= 0) {
      for (let i = hdr + 1; i < end; i++) {
        const r = q3[i].slice(col);
        if (!r[0] || !/^\d+$/.test(r[0].trim())) continue;
        const statusRaw = (r[4] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        allRankers.push({
          id: r[0].trim(),
          name: (r[1] || "").trim(),
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: dtLabel, value: r[2] || "0" }, { label: "Team", value: r[3] || "" }, { label: "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n", value: r[4] || "" }],
          score: parseNum(r[2]),
          scoreLabel: dtLabel
        });
      }
    }
    categories.push({
      categoryId: "cat_q4_buttoc",
      categoryName: `5. \u0110\u1EA0I S\u1EE8 B\u1EE8T T\u1ED0C TH\xC1NG ${MONTH}`,
      goal,
      topRankers: [],
      otherRankers: allRankers,
      hasMultipleScores: true,
      scoreLabels: [dtLabel, "Team", "Tr\u1EA1ng th\xE1i \u0111i\u1EC1u ki\u1EC7n"]
    });
  }
  return categories;
}
function parseSemesterData(k2) {
  const categories = [];
  let hdr = -1, rightStart = -1;
  for (let i = 0; i < k2.length; i++) {
    if (k2[i][0] === "M\xE3 \u0110\u1EA1i s\u1EE9" && k2[i].some((c) => c.includes("Doanh s\u1ED1 K\u1EF3 II"))) {
      hdr = i;
      for (let j = 6; j < k2[i].length; j++) {
        if (k2[i][j] === "M\xE3 \u0110\u1EA1i s\u1EE9") {
          rightStart = j;
          break;
        }
      }
      break;
    }
  }
  {
    const eligible = [], almost = [];
    if (hdr >= 0) {
      for (let i = hdr + 1; i < k2.length; i++) {
        const r = k2[i];
        if (!r[0] || !/^\d+$/.test(r[0])) continue;
        const award = (r[5] || "").trim();
        const statusRaw = (r[6] || "").trim();
        const elig = isEligibleStatus(statusRaw) || isEligibleStatus(award);
        const awardLabel = award.includes("100%") ? "\u2708\uFE0F 100% CHUY\u1EBEN DU L\u1ECACH QU\u1ED0C T\u1EBE" : award.includes("50%") ? "\u2708\uFE0F 50% CHUY\u1EBEN DU L\u1ECACH QU\u1ED0C T\u1EBE" : "";
        const entry = {
          id: r[0],
          name: r[1],
          highlight: elig,
          status: awardLabel || (elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n"),
          columns: [{ label: "Doanh s\u1ED1 K\u1EF3 II", value: r[2] || "0" }, { label: "S\u1ED1 HV tuy\u1EC3n sinh", value: r[3] || "0" }, { label: "Team", value: r[4] || "" }],
          score: parseNum(r[2]),
          scoreLabel: "Doanh s\u1ED1 K\u1EF3 II",
          score2: parseNum(r[3]),
          score2Label: "S\u1ED1 HV tuy\u1EC3n sinh",
          rank: i - hdr,
          hideBadge: false
        };
        if (elig) eligible.push(entry);
        else almost.push(entry);
      }
    }
    const allSorted = [...eligible, ...almost];
    categories.push({
      categoryId: "cat_k2_dsgd",
      categoryName: "1. GI\u1EA2I \u0110\u1EA0I S\u1EE8 GI\xC1O D\u1EE4C XU\u1EA4T S\u1EAEC K\u1EF2 II",
      topRankers: allSorted.slice(0, 3),
      otherRankers: allSorted.slice(3),
      hasMultipleScores: true,
      scoreLabels: ["Doanh s\u1ED1 K\u1EF3 II", "S\u1ED1 HV tuy\u1EC3n sinh", "Team"]
    });
  }
  {
    const eligible = [], almost = [];
    if (hdr >= 0 && rightStart >= 0) {
      for (let i = hdr + 1; i < k2.length; i++) {
        const r = k2[i];
        if (!r[rightStart] || !/^\d+$/.test(r[rightStart])) continue;
        const statusRaw = (r[rightStart + 5] || r[rightStart + 4] || "").trim();
        const elig = isEligibleStatus(statusRaw);
        const entry = {
          id: r[rightStart],
          name: r[rightStart + 1],
          highlight: elig,
          status: elig ? "\u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n x\xE9t gi\u1EA3i" : "ch\u01B0a \u0111\u1EE7 \u0111i\u1EC1u ki\u1EC7n",
          columns: [{ label: "Doanh s\u1ED1 K\u1EF3 II", value: r[rightStart + 2] || "0" }, { label: "S\u1ED1 \u0110S Active", value: r[rightStart + 3] || "0" }],
          score: parseNum(r[rightStart + 2]),
          scoreLabel: "Doanh s\u1ED1 K\u1EF3 II",
          score2: parseNum(r[rightStart + 3]),
          score2Label: "S\u1ED1 \u0110S Active",
          rank: i - hdr,
          hideBadge: false
        };
        if (elig) eligible.push(entry);
        else almost.push(entry);
      }
    }
    const allSorted = [...eligible, ...almost];
    categories.push({
      categoryId: "cat_k2_qlxs",
      categoryName: "2. GI\u1EA2I QU\u1EA2N L\xDD XU\u1EA4T S\u1EAEC K\u1EF2 II",
      topRankers: allSorted.slice(0, 3),
      otherRankers: allSorted.slice(3),
      hasMultipleScores: true,
      scoreLabels: ["Doanh s\u1ED1 K\u1EF3 II", "S\u1ED1 \u0110S Active"]
    });
  }
  return categories;
}
