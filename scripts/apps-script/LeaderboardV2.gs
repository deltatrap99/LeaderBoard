// ==================================================
// Leaderboard parser ported from api/leaderboard.ts (the parser the live site uses).
// Reads the month / quarter / semester tabs by gid with the script owner's access,
// so the Sheet never has to be shared outside the organisation.
// Update LB_SHEETS when a new month / quarter / semester tab is added.
// ==================================================

var LB_SHEET_ID = "1LktWs8p4xbTToJJaEu2y6RBwj5W26daoVFKiKMNHhJs";
var LB_SHEETS = {
  month: 1825632611,    // Tháng 12
  quarter: 1455763186,  // Quý IV
  semester: 1782144566  // Kỳ II
};

function readSheetByGid_(gid) {
  var ss = SpreadsheetApp.openById(LB_SHEET_ID);
  var sheet = ss.getSheets().filter(function (s) { return s.getSheetId() === gid; })[0];
  if (!sheet) throw new Error("Không tìm thấy tab có gid " + gid);
  return sheet.getDataRange().getDisplayValues().map(function (r) {
    return r.map(function (c) { return String(c).trim(); });
  });
}

function buildLeaderboardJson() {
  var monthRows = readSheetByGid_(LB_SHEETS.month);
  var quarterRows = readSheetByGid_(LB_SHEETS.quarter);
  var semesterRows = readSheetByGid_(LB_SHEETS.semester);

  var m = parseMonthData(monthRows);
  var quarterCategories = parseQuarterData(quarterRows);
  var challengeCategories = [];
  if (m.challengeMonthCategory) challengeCategories.push(m.challengeMonthCategory);
  var buttocIdx = quarterCategories.findIndex(function (c) { return c.categoryId === "cat_q3_buttoc"; });
  if (buttocIdx >= 0) {
    var buttoc = quarterCategories.splice(buttocIdx, 1)[0];
    buttoc.otherRankers = (buttoc.topRankers || []).concat(buttoc.otherRankers || []);
    buttoc.topRankers = [];
    challengeCategories.push(buttoc);
  }
  return {
    month: m.categories,
    quarter: quarterCategories,
    semester: parseSemesterData(semesterRows),
    challenge: challengeCategories
  };
}

// ---------- ported parsing code (do not edit by hand; regenerate from api/leaderboard.ts) ----------
function isEligibleStatus(s) {
    if (!s)
        return false;
    const lower = s.toLowerCase();
    if (lower.includes('chưa'))
        return false;
    return lower.includes('đủ điều kiện') || lower.includes('đạt điều kiện');
}
function parseNum(s) {
    if (!s)
        return 0;
    return Number(String(s).replace(/\./g, '').replace(/,/g, '.').replace(/[^\d.\-]/g, '')) || 0;
}
function parseCsv(text) {
    const rows = [];
    let row = [];
    let inQuotes = false;
    let field = '';
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
            inQuotes = !inQuotes;
        }
        else if (c === ',' && !inQuotes) {
            row.push(field.trim());
            field = '';
        }
        else if ((c === '\n' || c === '\r') && !inQuotes) {
            if (c === '\r' && text[i + 1] === '\n')
                i++;
            row.push(field.trim());
            rows.push(row);
            row = [];
            field = '';
        }
        else {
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
        if (rows[i][0] && rows[i][0].startsWith(num + '.'))
            return i;
    }
    return -1;
}
function parseMonthData(t07) {
    const s1 = findSection(t07, '1');
    const s2 = findSection(t07, '2');
    const s3 = findSection(t07, '3');
    const s4 = findSection(t07, '4');
    const s5 = findSection(t07, '5');
    const categories = [];
    // Helper to find header and almost columns
    function findHeaders(rows, start, end) {
        let hdr = -1, almostStart = -1;
        for (let i = start; i < end; i++) {
            if (rows[i][1] === 'Mã Đại sứ' || rows[i][1] === 'Mã ĐS') {
                hdr = i;
                for (let j = 5; j < rows[i].length; j++) {
                    if (rows[i][j] === 'Mã Đại sứ' || rows[i][j] === 'Mã ĐS') {
                        almostStart = j;
                        break;
                    }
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
        const eligible = [], almost = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < s2; i++) {
                const r = t07[i];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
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
                if (elig)
                    eligible.push(entry);
                else
                    almost.push(entry);
            }
        }
        categories.push({
            categoryId: 'cat_month_dsm', categoryName: '1. THƯỞNG ĐẠI SỨ MỚI THÁNG 12',
            topRankers: eligible.slice(0, 3), otherRankers: [...eligible.slice(3), ...almost],
            hasMultipleScores: true, scoreLabels: ['Ngày tham gia', 'Doanh số cá nhân']
        });
    }
    // 2. ĐS GD Xuất sắc Tháng 12
    // Top 1: DS >= 200M, Top 2: >= 150M, Top 3: >= 100M
    // Cols: ,Mã, Tên, Doanh số, (empty), Đạt/cận đạt
    {
        const { hdr } = findHeaders(t07, s2, s3);
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < s3; i++) {
                const r = t07[i];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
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
        const podiumIds = new Set(podiumRankers.map((r) => r.id));
        const tableRest = [...eligible.filter((r) => !podiumIds.has(r.id)), ...almost];
        categories.push({
            categoryId: 'cat_month_dsgd', categoryName: '2. ĐẠI SỨ GIÁO DỤC XUẤT SẮC THÁNG 12',
            topRankers: podiumRankers,
            otherRankers: tableRest,
            hasMultipleScores: false, scoreLabels: ['Doanh số cá nhân']
        });
    }
    // 3. QL Tuyển dụng Tháng 12
    // Cols: ,Mã, Tên, SL ĐS mới PSDT, Doanh thu ĐS mới, Thưởng, Đạt/cận đạt
    {
        const { hdr } = findHeaders(t07, s3, s4);
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < s4; i++) {
                const r = t07[i];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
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
            categoryId: 'cat_month_qltd', categoryName: '3. QUẢN LÝ TUYỂN DỤNG XUẤT SẮC THÁNG 12',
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
            if (t07[i][1] === 'Mã Đại sứ') {
                hdr = i;
                break;
            }
        }
        let currentLevel = '';
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < end4; i++) {
                const r = t07[i];
                if (r[0] && r[0].startsWith('Cấp'))
                    currentLevel = r[0];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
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
            categoryId: 'cat_month_qltb', categoryName: '4. QUẢN LÝ TIÊU BIỂU THÁNG 12',
            topRankers: eligible.slice(0, 3),
            otherRankers: [...eligible.slice(3), ...almost],
            hasMultipleScores: true, scoreLabels: ['Cấp bậc', 'Thực đạt mục tiêu cam kết', 'Số đại sứ mới active trong đội ngũ']
        });
    }
    // 5. Challenge đạt vé GEA
    let challengeMonthCategory = null;
    if (s5 >= 0) {
        let hdr = -1;
        for (let i = s5; i < t07.length; i++) {
            if (t07[i][1] === 'Mã ĐS' || t07[i][1] === 'Mã Đại sứ') {
                hdr = i;
                break;
            }
        }
        if (hdr >= 0) {
            const allRankers = [];
            for (let i = hdr + 1; i < t07.length; i++) {
                const r = t07[i];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
                const statusRaw = (r[4] || '').trim();
                const elig = isEligibleStatus(statusRaw);
                allRankers.push({
                    id: r[1],
                    name: r[2],
                    highlight: elig,
                    status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
                    columns: [{ label: 'Doanh thu tháng 12', value: r[3] || '0' }],
                    score: parseNum(r[3]),
                    scoreLabel: 'Doanh thu tháng 12'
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
                scoreLabels: ['Doanh thu tháng 12']
            };
            categories.push(challengeMonthCategory);
        }
    }
    return { categories, challengeMonthCategory };
}
function parseQuarterData(q3) {
    const q1s = findSection(q3, '1');
    const q2s = findSection(q3, '2');
    const q3s = findSection(q3, '3');
    const q4s = findSection(q3, '4');
    const q5s = findSection(q3, '5');
    const categories = [];
    // 1. Top 3 ĐS GD Xuất sắc Quý IV
    {
        let hdr = -1;
        const end1 = q2s >= 0 ? q2s : q3.length;
        for (let i = q1s; i < end1; i++) {
            if (q3[i][0] === 'Mã Đại sứ') {
                hdr = i;
                break;
            }
        }
        const rankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < end1; i++) {
                const r = q3[i];
                if (!r[0] || !/^\d+$/.test(r[0]))
                    break;
                rankers.push({
                    id: r[0], name: r[1], highlight: true,
                    columns: [{ label: 'Số HV tuyển sinh', value: r[2] || '0' }, { label: 'Doanh số quý', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }],
                    score: parseNum(r[2]), scoreLabel: 'Số HV tuyển sinh',
                    score2: parseNum(r[3]), score2Label: 'Doanh số quý',
                    rank: parseNum(r[5]), hideBadge: true
                });
            }
        }
        const isUpdating = rankers.length === 0;
        categories.push({
            categoryId: 'cat_q4_top3', categoryName: '1. TOP 3 ĐẠI SỨ GIÁO DỤC XUẤT SẮC QUÝ IV',
            topRankers: rankers.slice(0, 3), otherRankers: rankers.slice(3),
            hasMultipleScores: true, scoreLabels: ['Số HV tuyển sinh', 'Doanh số quý', 'Team'],
            isUpdating
        });
    }
    // 2. Đại sứ Vàng Quý IV
    if (q2s >= 0) {
        const end2 = q3s >= 0 ? q3s : q3.length;
        let hdr = -1;
        for (let i = q2s; i < end2; i++) {
            if (q3[i][0] === 'Mã Đại sứ') {
                hdr = i;
                break;
            }
        }
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < end2; i++) {
                const r = q3[i];
                if (!r[0] || !/^\d+$/.test(r[0]))
                    continue;
                const statusRaw = (r[5] || '').trim();
                const elig = isEligibleStatus(statusRaw);
                allRankers.push({
                    id: r[0], name: r[1],
                    highlight: elig,
                    status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
                    columns: [{ label: 'Số HV tuyển sinh', value: r[2] || '0' }, { label: 'Doanh số quý', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }, { label: 'Trạng thái điều kiện', value: r[5] || '' }],
                    score: parseNum(r[2]), scoreLabel: 'Số HV tuyển sinh',
                    score2: parseNum(r[3]), score2Label: 'Doanh số quý'
                });
            }
        }
        categories.push({
            categoryId: 'cat_q4_vang', categoryName: '2. ĐẠI SỨ VÀNG QUÝ IV',
            topRankers: [],
            otherRankers: allRankers,
            hasMultipleScores: true, scoreLabels: ['Số HV tuyển sinh', 'Doanh số quý', 'Team', 'Trạng thái điều kiện']
        });
    }
    // 3. QL Tuyển dụng Quý IV
    if (q3s >= 0) {
        const end3 = q4s >= 0 ? q4s : (q5s >= 0 ? q5s : q3.length);
        let hdr = -1;
        for (let i = q3s; i < end3; i++) {
            if (q3[i][0] === 'Mã Đại sứ') {
                hdr = i;
                break;
            }
        }
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < end3; i++) {
                const r = q3[i];
                if (!r[0] || !/^\d+$/.test(r[0]))
                    continue;
                const statusRaw = (r[5] || '').trim();
                const elig = isEligibleStatus(statusRaw);
                allRankers.push({
                    id: r[0], name: r[1],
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
    // 4. QL Tiêu biểu Quý IV
    if (q4s >= 0) {
        const end4 = q5s >= 0 ? q5s : q3.length;
        let hdr = -1;
        for (let i = q4s; i < end4; i++) {
            if (q3[i][1] === 'Mã Đại sứ' && (q3[i][2] || '').includes('Họ và tên')) {
                hdr = i;
                break;
            }
        }
        let currentLevel = '';
        const levelGroups = {};
        if (hdr >= 0) {
            for (let i = hdr + 1; i < end4; i++) {
                const r = q3[i];
                if (r[0] && r[0].startsWith('Cấp'))
                    currentLevel = r[0];
                if (!r[1] || !/^\d+$/.test(r[1]))
                    continue;
                const statusRaw = (r[6] || '').trim();
                const elig = isEligibleStatus(statusRaw);
                if (!levelGroups[currentLevel])
                    levelGroups[currentLevel] = [];
                levelGroups[currentLevel].push({
                    id: r[1], name: r[2], region: r[3] || currentLevel,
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
                if (!ambassadors.length)
                    continue;
                const levelName = level || 'Khác';
                const catTitle = `4.${subIdx}. QUẢN LÝ TIÊU BIỂU QUÝ IV - ${levelName}`;
                categories.push({
                    categoryId: `cat_q4_qltb_${subIdx}`,
                    categoryName: catTitle,
                    topRankers: [],
                    otherRankers: ambassadors,
                    hasMultipleScores: true,
                    scoreLabels: ['Cấp bậc', 'Thực đạt mục tiêu cam kết', 'Số đại sứ mới active trong đội ngũ', 'Trạng thái điều kiện'],
                });
                subIdx++;
            }
        }
        else {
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
    // 5. Đại sứ bứt tốc (nếu có trong sheet)
    if (q5s >= 0) {
        let hdr = -1;
        for (let i = q5s; i < q3.length; i++) {
            const cell1 = (q3[i][1] || '').trim().toLowerCase();
            if (cell1 === 'mã đs' || cell1 === 'mã đại sứ') {
                hdr = i;
                break;
            }
        }
        const allRankers = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < q3.length; i++) {
                const r = q3[i];
                if (!r[1] || !/^\d+$/.test(r[1].trim()))
                    continue;
                const statusRaw = (r[5] || '').trim();
                const elig = isEligibleStatus(statusRaw);
                allRankers.push({
                    id: r[1].trim(), name: (r[2] || '').trim(),
                    highlight: elig,
                    status: elig ? 'đủ điều kiện xét giải' : 'chưa đủ điều kiện',
                    columns: [{ label: 'Doanh thu tháng 9', value: r[3] || '0' }, { label: 'Team', value: r[4] || '' }],
                    score: parseNum(r[3]), scoreLabel: 'Doanh thu tháng 9',
                });
            }
        }
        const eligibleBT = allRankers.filter(r => r.highlight);
        const almostBT = allRankers.filter(r => !r.highlight);
        categories.push({
            categoryId: 'cat_q4_buttoc', categoryName: '5. ĐẠI SỨ BỨT TỐC THÁNG 09',
            topRankers: eligibleBT.slice(0, 3),
            otherRankers: [...eligibleBT.slice(3), ...almostBT],
            hasMultipleScores: true, scoreLabels: ['Doanh thu tháng 9', 'Team']
        });
    }
    return categories;
}
function parseSemesterData(k2) {
    const categories = [];
    let hdr = -1, rightStart = -1;
    for (let i = 0; i < k2.length; i++) {
        if (k2[i][0] === 'Mã Đại sứ' && k2[i].some(c => c.includes('Doanh số Kỳ II'))) {
            hdr = i;
            for (let j = 6; j < k2[i].length; j++) {
                if (k2[i][j] === 'Mã Đại sứ') {
                    rightStart = j;
                    break;
                }
            }
            break;
        }
    }
    // Left: ĐS GD Xuất sắc Kỳ II
    // Phần thưởng: r[5] = '100% chuyến du lịch quốc tế' / '50% chuyến du lịch quốc tế'
    // Đạt/chưa đạt: r[6]
    {
        const eligible = [], almost = [];
        if (hdr >= 0) {
            for (let i = hdr + 1; i < k2.length; i++) {
                const r = k2[i];
                if (!r[0] || !/^\d+$/.test(r[0]))
                    continue;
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
                if (elig)
                    eligible.push(entry);
                else
                    almost.push(entry);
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
        const eligible = [], almost = [];
        if (hdr >= 0 && rightStart >= 0) {
            for (let i = hdr + 1; i < k2.length; i++) {
                const r = k2[i];
                if (!r[rightStart] || !/^\d+$/.test(r[rightStart]))
                    continue;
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
                if (elig)
                    eligible.push(entry);
                else
                    almost.push(entry);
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
