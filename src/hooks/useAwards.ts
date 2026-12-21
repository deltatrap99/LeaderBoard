import { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';

export interface AwardTier {
  label: string;         // "Top 1", ">= 3,000,000", etc.
  condition: string;     // Doanh số / Số lượng HV mới
  condition2?: string;   // Điều kiện bổ sung (doanh số đi kèm)
  quantity: string;      // Số lượng giải
  prizeValue: string;    // Giá trị giải thưởng
  extraCondition?: string; // Điều kiện ràng buộc
  cellValues?: string[]; // Giá trị cell theo thứ tự cột (ưu tiên dùng khi render)
}

export interface Award {
  id?: string;
  title: string;          // "Thưởng Đại sứ Mới"
  period: string;         // "Tháng 05 Năm 2026"
  category: 'month' | 'quarter' | 'semester';
  mechanism: string;      // Cơ chế thưởng (mô tả)
  columns: string[];      // Header cột bảng
  tiers: AwardTier[];     // Các mức giải
  footnote?: string;      // Ghi chú cuối
  order?: number;         // Thứ tự hiển thị
}

// Default awards data from Google Sheets "CS Thưởng T12, Q4, K2"
const DEFAULT_AWARDS: Award[] = [
  // ============================================================
  // I. Chương trình Thưởng Tháng 12 Năm 2026
  // ============================================================
  {
    id: 'dai-su-moi-t12',
    title: 'Thưởng Đại sứ mới',
    period: 'Tháng 12 Năm 2026',
    category: 'month',
    mechanism: 'Thưởng Đại sứ mới lần đầu phát sinh doanh số, ghi nhận nỗ lực triển khai bán hàng trong giai đoạn đầu tham gia cộng đồng và đạt khởi đầu tích cực với doanh số tổng tháng từ 3 triệu trở lên.',
    columns: ['Tháng đầu tiên phát sinh doanh số >=', 'Giá trị giải thưởng', 'Số lượng giải Tháng 12'],
    tiers: [
      { label: '>= 10,000,000', condition: '>= 10,000,000', quantity: '30', prizeValue: '99,000', cellValues: ['10.000.000 ₫', '99.000 ₫', '30'] },
      { label: '>= 30,000,000', condition: '>= 30,000,000', quantity: '20', prizeValue: '199,000', cellValues: ['30.000.000 ₫', '199.000 ₫', '20'] },
      { label: '>= 50,000,000', condition: '>= 50,000,000', quantity: '10', prizeValue: '299,000', cellValues: ['50.000.000 ₫', '299.000 ₫', '10'] },
    ],
    order: 1,
  },
  {
    id: 'ds-gd-xuat-sac-t12',
    title: 'Đại sứ Giáo dục xuất sắc',
    period: 'Tháng 12 Năm 2026',
    category: 'month',
    mechanism: 'Thưởng Đại sứ đạt Top doanh số cá nhân, nhằm tôn vinh thành tích nổi bật và đóng góp tích cực trong hoạt động triển khai bán hàng.',
    columns: ['Giải', 'Doanh số >=', 'Số lượng giải', 'Giá trị giải thưởng'],
    tiers: [
      { label: 'Top 1', condition: '>= 200,000,000', quantity: '1', prizeValue: '1,000,000', cellValues: ['Top 1', '200.000.000 ₫', '1', '1.000.000 ₫'] },
      { label: 'Top 2', condition: '>= 150,000,000', quantity: '1', prizeValue: '800,000', cellValues: ['Top 2', '150.000.000 ₫', '1', '800.000 ₫'] },
      { label: 'Top 3', condition: '>= 100,000,000', quantity: '1', prizeValue: '500,000', cellValues: ['Top 3', '100.000.000 ₫', '1', '500.000 ₫'] },
    ],
    order: 2,
  },
  {
    id: 'ql-tuyen-dung-t12',
    title: 'Quản lý tuyển dụng xuất sắc',
    period: 'Tháng 12 Năm 2026',
    category: 'month',
    mechanism: '- Thưởng ghi nhận Đại sứ tuyển dụng hiệu quả, đóng góp vào tăng trưởng đội ngũ\n- Đại sứ active có học viên đăng kí ít nhất 1 khóa học chính',
    columns: ['Giải', 'Số lượng Đại sứ mới active', 'Tổng doanh số Đại sứ mới active', 'Số lượng giải', 'Giá trị giải thưởng'],
    tiers: [
      { label: 'Top 1', condition: '>= 5', condition2: '>= 30,000,000đ', quantity: '1', prizeValue: '500,000', cellValues: ['Top 1', '>= 5', '>= 30.000.000đ', '1', '500.000 ₫'] },
    ],
    order: 3,
  },
  {
    id: 'ql-tieu-bieu-t12',
    title: 'Quản lý tiêu biểu',
    period: 'Tháng 12 Năm 2026',
    category: 'month',
    mechanism: 'Điều kiện đề cử & xét giải:\n- Hoàn thành từ 100% mục tiêu cam kết theo cấp bậc\n- Thể hiện dấu ấn và ảnh hưởng tích cực trong đội ngũ và trong hệ thống Đại sứ Giáo dục Galaxy Education\n- Là tấm gương tiêu biểu của tinh thần sáng tạo, đột phá, tích cực và lan tỏa giá trị giáo dục\n- Đại sứ active có học viên đăng kí ít nhất 1 khóa học chính',
    columns: ['Quản lý', 'Thực đạt mục tiêu cam kết', 'Đại sứ mới active trong đội ngũ', 'Số lượng giải', 'Giá trị giải thưởng', 'Điều kiện đủ'],
    tiers: [
      { label: 'Cấp Nhóm', condition: '>= 100%', condition2: '>= 5', quantity: '1', prizeValue: '500,000', cellValues: ['Cấp Nhóm', '>= 100%', '>= 5', '1', '500.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
      { label: 'Cấp Phòng', condition: '>= 100%', condition2: '>= 10', quantity: '1', prizeValue: '800,000', cellValues: ['Cấp Phòng', '>= 100%', '>= 10', '1', '800.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
      { label: 'Cấp Khu vực', condition: '>= 100%', condition2: '>= 15', quantity: '1', prizeValue: '1,000,000', cellValues: ['Cấp Khu vực', '>= 100%', '>= 15', '1', '1.000.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
    ],
    order: 4,
  },

  // ============================================================
  // II. Chương trình Thưởng Quý IV Năm 2026
  // ============================================================
  {
    id: 'ds-gd-xuat-sac-q4',
    title: 'Đại sứ Giáo dục xuất sắc',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: 'Thưởng ghi nhận nỗ lực tuyển sinh của Đại sứ, dựa trên số lượng học sinh tuyển sinh mới;\nHọc sinh mới: học sinh đăng ký các khóa học theo hình thức đăng kí khoá học chính;\nCác giải thưởng Top 1 - Top 2 - Top 3: Xét trao thưởng cho cá nhân đạt điều kiện chính cao nhất và thoả mãn mọi điều kiện khác;',
    columns: ['Giải', 'Chỉ tiêu số lượng học sinh mới', 'Số lượng giải', 'Giá trị giải thưởng', '', 'Điều kiện ràng buộc doanh số'],
    tiers: [
      { label: 'Top 1', condition: '>= 55', quantity: '1', prizeValue: '1,500,000', cellValues: ['Top 1', '>= 55', '1', '1.500.000 ₫', 'Suất tham dự GEA', '>= 250 triệu đồng'] },
      { label: 'Top 2', condition: '>= 40', quantity: '1', prizeValue: '1,000,000', cellValues: ['Top 2', '>= 40', '1', '1.000.000 ₫', 'Suất tham dự GEA', '>= 250 triệu đồng'] },
      { label: 'Top 3', condition: '>= 25', quantity: '1', prizeValue: '800,000', cellValues: ['Top 3', '>= 25', '1', '800.000 ₫', 'Suất tham dự GEA', '>= 250 triệu đồng'] },
      { label: 'EGC', condition: '>= 25', quantity: '30', prizeValue: '500,000', cellValues: ['EGC', '>= 25', '30', '500.000 ₫', 'Suất tham dự GEA', '>= 200 triệu đồng'] },
    ],
    order: 5,
  },
  {
    id: 'ql-moi-thang-cap-q4',
    title: 'Quản lý mới thăng cấp',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: 'Thưởng ghi nhận nỗ lực vượt mục tiêu cấp bậc, xuất sắc Thăng cấp lên các cấp bậc tiếp theo của Đại sứ',
    columns: ['Đại sứ thăng cấp', 'Phần thưởng thăng cấp', '', ''],
    tiers: [
      { label: 'Trưởng nhóm', condition: 'Chứng nhận', quantity: '', prizeValue: '300,000', cellValues: ['Trưởng nhóm', 'Chứng nhận', 'Suất tham dự GEA', '300.000 ₫'] },
      { label: 'Trưởng nhóm cấp cao', condition: 'Chứng nhận', quantity: '', prizeValue: '500,000', cellValues: ['Trưởng nhóm cấp cao', 'Chứng nhận', 'Suất tham dự GEA', '500.000 ₫'] },
      { label: 'Trưởng phòng', condition: 'Chứng nhận', quantity: '', prizeValue: '1,000,000', cellValues: ['Trưởng phòng', 'Chứng nhận', 'Suất tham dự GEA', '1.000.000 ₫'] },
      { label: 'Trưởng phòng cấp cao', condition: 'Chứng nhận', quantity: '', prizeValue: '1,000,000', cellValues: ['Trưởng phòng cấp cao', 'Chứng nhận', 'Suất tham dự GEA', '1.000.000 ₫'] },
      { label: 'Giám đốc khu vực', condition: 'Chứng nhận', quantity: '', prizeValue: '1,000,000', cellValues: ['Giám đốc khu vực', 'Chứng nhận', 'Suất tham dự GEA', '1.000.000 ₫'] },
      { label: 'Giám đốc khu vực cấp cao', condition: 'Chứng nhận', quantity: '', prizeValue: '1,000,000', cellValues: ['Giám đốc khu vực cấp cao', 'Chứng nhận', 'Suất tham dự GEA', '1.000.000 ₫'] },
      { label: 'Giám đốc Vùng', condition: 'Chứng nhận', quantity: '', prizeValue: '1,000,000', cellValues: ['Giám đốc Vùng', 'Chứng nhận', 'Suất tham dự GEA', '1.000.000 ₫'] },
    ],
    order: 6,
  },
  {
    id: 'ql-tuyen-dung-q4',
    title: 'Quản lý tuyển dụng xuất sắc',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: '- Thưởng ghi nhận Đại sứ tuyển dụng hiệu quả, đóng góp vào tăng trưởng đội ngũ\n- Đại sứ active có học viên đăng kí ít nhất 1 khóa học chính',
    columns: ['Giải', 'Số lượng Đại sứ mới active', 'Tổng doanh số Đại sứ mới active', 'Số lượng giải', 'Giá trị giải thưởng'],
    tiers: [
      { label: 'Top 1', condition: '>= 15', condition2: '>= 100,000,000đ', quantity: '1', prizeValue: '1,000,000', cellValues: ['Top 1', '>= 15', '>= 100.000.000đ', '1', '1.000.000 ₫'] },
    ],
    order: 7,
  },
  {
    id: 'ql-tieu-bieu-q4',
    title: 'Quản lý tiêu biểu',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: '- Hoàn thành từ 100% mục tiêu cam kết theo cấp bậc\n- Thể hiện dấu ấn và ảnh hưởng tích cực trong đội ngũ và trong hệ thống Đại sứ Giáo dục Galaxy Education\n- Là tấm gương tiêu biểu của tinh thần sáng tạo, đột phá, tích cực và lan tỏa giá trị giáo dục\n- Đại sứ active có học viên đăng kí ít nhất 1 khóa học chính',
    columns: ['Quản lý', 'Thực đạt mục tiêu cam kết', 'Đại sứ mới active trong đội ngũ', 'Giá trị giải thưởng', 'Điều kiện đủ'],
    tiers: [
      { label: 'Cấp Nhóm', condition: '>= 100%', condition2: '>= 10', quantity: '1', prizeValue: '500,000', cellValues: [`Cấp Nhóm`, '>= 100%', '>= 10', '500.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
      { label: 'Cấp Phòng', condition: '>= 100%', condition2: '>= 20', quantity: '1', prizeValue: '1,000,000', cellValues: [`Cấp Phòng`, '>= 100%', '>= 20', '1.000.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
      { label: 'Cấp Khu vực', condition: '>= 100%', condition2: '>= 30', quantity: '1', prizeValue: '2,000,000', cellValues: [`Cấp Khu vực`, '>= 100%', '>= 30', '2.000.000 ₫', 'Thông qua đề xuất/ bình chọn/ xét duyệt dựa trên các yếu tố biểu dương khác'] },
    ],
    order: 8,
  },
  {
    id: 'egc-mo-rong-q4',
    title: 'Đại sứ Giáo dục xuất sắc (EGC) - mở rộng',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: '- Thưởng ghi nhận nỗ lực tuyển sinh của Đại sứ, dựa trên doanh thu bán mới trong quý\n- Không áp dụng với Đại sứ đã nằm trong hạng mục Đại sứ giáo dục xuất sắc',
    columns: ['Giải', 'Chỉ tiêu số lượng học sinh mới', 'Số lượng giải', 'Giá trị giải thưởng', '', 'Điều kiện ràng buộc doanh số'],
    tiers: [
      { label: 'EGC mở rộng', condition: 'Không yêu cầu', quantity: '15', prizeValue: '500,000', cellValues: ['EGC mở rộng', 'Không yêu cầu', '15', '500.000 ₫', 'Suất tham dự GEA', '>= 250 triệu đồng'] },
    ],
    order: 8.1,
  },
  {
    id: 'dai-su-but-toc-q4',
    title: 'Đại sứ bứt tốc',
    period: 'Quý IV Năm 2026',
    category: 'quarter',
    mechanism: '- Thưởng ghi nhận Đại sứ bứt tốc ngoạn mục, chinh phục mốc 75 triệu đồng trong tháng cuối quý\n- Dành cho Đại sứ có kết quả tuyển sinh bứt tốc tháng cuối, không áp dụng với Đại sứ nằm trong hạng mục Đại sứ Giáo dục xuất sắc\n- Trường hợp có trên 30 Đại sứ đủ điều kiện: Ưu tiên xét theo thứ tự:\n  1. Đại sứ mới active trong tháng 12, sau đó đến tháng 11 và tháng 10.\n  2. Đại sứ có tỷ lệ tăng trưởng doanh thu cá nhân tháng 12 so với tháng 10, 11 cao nhất',
    columns: ['Top', 'Doanh số tháng 12/2026', 'Giá trị giải thưởng'],
    tiers: [
      { label: '30', condition: '>= 75,000,000', quantity: '30', prizeValue: 'Suất tham dự GEA', cellValues: ['30', '75.000.000 ₫', 'Suất tham dự GEA'] },
    ],
    order: 8.2,
  },

  // ============================================================
  // III. Chương trình Thưởng Kỳ II Năm 2026
  // ============================================================
  {
    id: 'ds-gd-xuat-sac-k2',
    title: 'Đại sứ Giáo dục xuất sắc',
    period: 'Kỳ II Năm 2026',
    category: 'semester',
    mechanism: 'Thưởng Đại sứ đạt Top doanh số cá nhân, nhằm tôn vinh thành tích nổi bật và đóng góp tích cực trong hoạt động triển khai bán hàng.',
    columns: ['Giải', 'Số lượng giải', 'Doanh số cá nhân >=', 'Giá trị giải thưởng'],
    tiers: [
      { label: 'Top 1 - Top 3', condition: '3', condition2: '>= 800,000,000', quantity: '3', prizeValue: '100% chuyến du lịch quốc tế', cellValues: ['Top 1 - Top 3', '3', '800.000.000 ₫', '100% chuyến du lịch quốc tế'] },
      { label: 'Top 4 - Top 8', condition: '5', condition2: '>= 500,000,000', quantity: '5', prizeValue: '50% chuyến du lịch quốc tế', cellValues: ['Top 4 - Top 8', '5', '500.000.000 ₫', '50% chuyến du lịch quốc tế'] },
    ],
    order: 9,
  },
  {
    id: 'ql-xuat-sac-k2',
    title: 'Quản lý xuất sắc',
    period: 'Kỳ II Năm 2026',
    category: 'semester',
    mechanism: 'Thưởng ghi nhận đội ngũ tiên phong, dám cam kết và xuất sắc đạt các mốc thử thách doanh số 10 tỷ – 20 tỷ.',
    columns: ['Doanh số đội ngũ >=', 'Số lượng giải', 'Đại sứ mới active trong đội ngũ', 'Giá trị giải thưởng', 'Điều kiện cần'],
    tiers: [
      { label: '20 tỷ', condition: '3', condition2: '>= 80', quantity: '3', prizeValue: '100% chuyến du lịch quốc tế', cellValues: ['20 tỷ', '3', '>= 80', '100% chuyến du lịch quốc tế', 'Chấp nhận và xuất sắc vượt qua thử thách'] },
      { label: '10 tỷ', condition: '5', condition2: '>= 40', quantity: '5', prizeValue: '50% chuyến du lịch quốc tế', cellValues: ['10 tỷ', '5', '>= 40', '50% chuyến du lịch quốc tế', 'Chấp nhận và xuất sắc vượt qua thử thách'] },
    ],
    order: 10,
  },
];


export function useAwards() {
  const [awards, setAwards] = useState<Award[]>(DEFAULT_AWARDS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoaded(true);
      return;
    }

    const q = query(collection(db, 'awards'), orderBy('order', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Award[];
          setAwards(data);
        }
        setLoaded(true);
      },
      () => {
        setLoaded(true);
      }
    );
    return () => unsubscribe();
  }, []);

  return { awards, loaded, DEFAULT_AWARDS };
}
