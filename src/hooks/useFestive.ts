import { useSyncExternalStore } from 'react';

const KEY = 'ge-festive-theme';
const EVENT = 'ge-festive-change';

/**
 * Giao diện Giáng sinh + Năm mới (bật/tắt độc lập với Galaxy Blue / Chế độ tối).
 * Mặc định BẬT cho đến hết FESTIVE_DEFAULT_UNTIL (khoảng 2 tháng, qua Giáng sinh + Tết Dương lịch);
 * sau mốc đó tự trở về giao diện Galaxy Blue mà không cần deploy lại.
 * Người dùng vẫn tự bật/tắt bằng nút trên header, lựa chọn của họ được nhớ lại và luôn ưu tiên hơn mặc định.
 */
const FESTIVE_DEFAULT_UNTIL = new Date('2027-02-04T23:59:59+07:00').getTime();
const DEFAULT_ON = Date.now() < FESTIVE_DEFAULT_UNTIL;

function read(): boolean {
  try {
    const v = localStorage.getItem(KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    // localStorage bị chặn (chế độ riêng tư...) → dùng mặc định
  }
  return DEFAULT_ON;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function setFestive(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    // bỏ qua
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useFestive(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, read, () => DEFAULT_ON);
  return [on, setFestive];
}
