/**
 * Định nghĩa và hàm định dạng dùng chung cho mọi trang số liệu Admin
 * (Dashboard, Thống kê kinh doanh, Đổi trả & Hoàn tiền).
 */

export const formatMoney = (value) =>
  `${Math.round(Number(value) || 0).toLocaleString('vi-VN')} ₫`;

export const formatNumber = (value) =>
  (Number(value) || 0).toLocaleString('vi-VN');

export const formatPercent = (value, decimals = 1) =>
  `${(Number(value) || 0).toFixed(decimals).replace('.', ',')}%`;

/** Định dạng trục Y ngắn gọn (ví dụ: 5 tr, 10 tr) — chỉ dùng cho nhãn trục biểu đồ. */
export const formatAxisMillion = (value) => {
  const n = Number(value || 0) / 1_000_000;
  if (n === 0) return '0';
  return `${n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`;
};

export const formatDay = (iso) => {
  if (!iso) return '';
  const [, m, d] = String(iso).split('-');
  return `${d}/${m}`;
};

export const formatFullDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-');
  return `${d}/${m}/${y}`;
};

export function niceStep(raw) {
  if (raw <= 0) return 1_000_000;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

export function niceCountStep(raw) {
  if (raw <= 0) return 5;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return Math.max(1, step * pow);
}

/** Định nghĩa chuẩn cho các chỉ số cốt lõi — dùng chung trên cả Dashboard và Thống kê. */
export const METRIC_DEFINITIONS = {
  netRevenue: 'Doanh thu gộp − Tiền đã hoàn thành công',
  grossRevenue: 'Tiền hàng − Giảm giá + Phí ship (đơn hợp lệ)',
  refundedAmount: 'Tổng các phiếu hoàn tiền thành công',
  completedOrders: 'Đơn đã đặt, trừ đơn hủy & chờ thanh toán online',
  itemsSold: 'Tổng số lượng sản phẩm trong đơn hợp lệ',
  averageOrderValue: 'Doanh thu gộp ÷ Số đơn hợp lệ',
};
