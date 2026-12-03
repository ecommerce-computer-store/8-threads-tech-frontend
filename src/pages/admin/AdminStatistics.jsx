import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconAlertCircle,
  IconArrowRight,
  IconArrowsExchange,
  IconArrowsLeftRight,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconCreditCard,
  IconFileDownload,
  IconMinus,
  IconPackage,
  IconReceipt,
  IconReceiptRefund,
  IconRefresh,
  IconShoppingBag,
  IconTrendingDown,
  IconTrendingUp,
  IconTruck,
  IconWallet,
} from '@tabler/icons-react';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import { adminStatisticsService } from '../../services/adminStatisticsService.js';
import {
  formatAxisMillion,
  formatDay,
  formatFullDate,
  formatMoney,
  formatNumber,
  formatPercent,
  METRIC_DEFINITIONS,
  niceCountStep,
  niceStep,
} from '../../utils/adminMetrics.js';
import fallbackImage from '../../assets/list-thread-75.png';
import './AdminStatistics.css';

const PERIOD_PRESETS = [
  { key: '7d', label: '7 ngày', days: 7 },
  { key: '30d', label: '30 ngày', days: 30 },
  { key: '90d', label: '90 ngày', days: 90 },
  { key: 'month', label: 'Tháng này', days: null },
  { key: 'custom', label: 'Tùy chỉnh', days: null },
];

const VIEW_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'business', label: 'Kinh doanh' },
  { key: 'after-sales', label: 'Đổi trả & Hoàn tiền' },
];

const CATEGORY_COLORS = ['#f02b24', '#f47e74', '#96504b', '#d97706', '#3b82f6', '#22c55e', '#a855f7', '#51413f'];

const PAYMENT_LABELS = {
  VNPAY: 'VNPay',
  MOMO: 'MoMo',
  COD: 'Thanh toán khi nhận hàng (COD)',
};

const REFUND_METHOD_LABELS = {
  VNPAY: 'VNPay',
  MOMO: 'MoMo',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
};

const REASON_LABELS = {
  DEFECTIVE: 'Lỗi kỹ thuật / NSX',
  WRONG_ITEM: 'Giao sai sản phẩm',
  DAMAGED_IN_SHIPPING: 'Hư hỏng khi vận chuyển',
  NOT_AS_DESCRIBED: 'Không đúng mô tả',
};

const formatDateTime = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mi}, ${dd}/${mm}/${yyyy}`;
};

function toIsoDate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function MetricCard({ label, value, metric, icon: Icon, definition, invertTrend = false }) {
  const change = metric?.changePercent;
  const hasChange = change !== null && change !== undefined;
  const isPositive = hasChange && change > 0;
  const isNegative = hasChange && change < 0;
  const isNeutral = !hasChange || change === 0;

  let trendClass = 'stats-comparison';
  if (isNeutral) {
    trendClass += ' neutral';
  } else if (invertTrend ? isNegative : isPositive) {
    trendClass += ' positive';
  } else {
    trendClass += ' negative';
  }

  return (
    <article className="stats-metric">
      <div className="stats-metric-label">
        <span>{label}</span>
        <Icon size={17} stroke={1.5} />
      </div>
      <strong>{value}</strong>
      {definition && <p className="stats-metric-def">{definition}</p>}
      <div className={trendClass}>
        {hasChange ? (
          <>
            {isNeutral ? (
              <IconMinus size={13} />
            ) : isPositive ? (
              <IconTrendingUp size={13} />
            ) : (
              <IconTrendingDown size={13} />
            )}
            <b>{`${change > 0 ? '+' : ''}${change.toFixed(1).replace('.', ',')}%`}</b>
            <span>so với kỳ trước</span>
          </>
        ) : (
          <span>Chưa có dữ liệu kỳ trước</span>
        )}
      </div>
    </article>
  );
}

const CHART_W = 640;
const CHART_H = 180;

function RevenueAndOrdersChart({ dailyStats, fromDate, toDate }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const chart = useMemo(() => {
    const points = dailyStats || [];
    const revenues = points.map((p) => Number(p.revenue) || 0);
    const orders = points.map((p) => Number(p.orderCount) || 0);

    const maxRev = Math.max(0, ...revenues);
    const revStep = niceStep(maxRev / 3);
    const revTop = revStep * 3;

    const maxOrd = Math.max(0, ...orders);
    const ordStep = niceCountStep(maxOrd / 3);
    const ordTop = ordStep * 3;

    const slotWidth = points.length > 0 ? CHART_W / points.length : CHART_W;
    const coords = points.map((p, i) => ({
      ...p,
      x: i * slotWidth + slotWidth / 2,
      y: CHART_H - ((Number(p.revenue) || 0) / revTop) * CHART_H,
      barH: ((Number(p.orderCount) || 0) / ordTop) * 100,
    }));

    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const area =
      coords.length > 0
        ? `${line} L${coords[coords.length - 1].x.toFixed(1)} ${CHART_H} L${coords[0].x.toFixed(1)} ${CHART_H} Z`
        : '';

    const peak = maxRev > 0 ? coords[revenues.indexOf(maxRev)] : null;
    const every = Math.max(1, Math.ceil(points.length / 7));
    const dateLabels = coords.filter((_, i) => i % every === 0 || i === coords.length - 1);

    return {
      coords,
      line,
      area,
      peak,
      dateLabels,
      revAxis: [revTop, revStep * 2, revStep, 0],
      ordAxis: [ordTop, ordStep * 2, ordStep, 0],
    };
  }, [dailyStats]);

  const hovered = hoveredIdx !== null ? chart.coords[hoveredIdx] : null;

  return (
    <section className="stats-panel stats-revenue">
      <div className="stats-panel-heading">
        <div>
          <h2>Doanh thu gộp &amp; đơn hàng theo ngày</h2>
          <p>
            {fromDate ? `${formatFullDate(fromDate)} – ${formatFullDate(toDate)}` : '...'} • Đơn vị: VND / Đơn hàng
          </p>
        </div>
      </div>

      <div className="stats-legend">
        <span><i className="legend-revenue" />Doanh thu gộp</span>
        <span><i className="legend-orders" />Số đơn hợp lệ</span>
      </div>

      <div className="stats-chart-area" role="img" aria-label="Biểu đồ doanh thu và đơn hàng theo ngày">
        <div className="stats-left-axis">
          {chart.revAxis.map((v, i) => <span key={i}>{formatAxisMillion(v)}</span>)}
        </div>

        <div className="stats-plot" onMouseLeave={() => setHoveredIdx(null)}>
          <div className="stats-gridlines"><i /><i /><i /><i /></div>
          <div
            className="stats-bars"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, chart.coords.length)}, minmax(0, 1fr))` }}
          >
            {chart.coords.map((item, idx) => (
              <div
                className={`stats-bar-slot${hoveredIdx === idx ? ' active' : ''}`}
                key={item.date}
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                <span className="stats-bar" style={{ height: `${item.barH}%` }} />
                {chart.coords.length <= 14 && <small>{item.orderCount}</small>}
              </div>
            ))}
          </div>

          <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="stats-revenue-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#f02b24" stopOpacity=".22" />
                <stop offset="1" stopColor="#f02b24" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.area && <path d={chart.area} fill="url(#stats-revenue-fill)" />}
            {chart.line && (
              <path d={chart.line} fill="none" stroke="#f02b24" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            )}
            {chart.coords.length <= 31 &&
              chart.coords.map((c, idx) => (
                <circle
                  key={c.date}
                  cx={c.x}
                  cy={c.y}
                  r={hoveredIdx === idx ? 4.5 : 3}
                  fill="#f02b24"
                  stroke="#0f0f0f"
                  strokeWidth="2"
                />
              ))}
          </svg>

          {hovered && (
            <div
              className="stats-chart-tooltip"
              style={{ left: `${Math.min(85, Math.max(15, (hovered.x / CHART_W) * 100))}%` }}
            >
              <strong>{formatFullDate(hovered.date)}</strong>
              <span>Doanh thu: {formatMoney(hovered.revenue)}</span>
              <span>Đơn hàng: {formatNumber(hovered.orderCount)}</span>
              {Number(hovered.refundAmount) > 0 && (
                <span className="tooltip-refund">Hoàn tiền: {formatMoney(hovered.refundAmount)}</span>
              )}
              {Number(hovered.afterSalesCount) > 0 && (
                <span>Đổi/trả: {formatNumber(hovered.afterSalesCount)} yêu cầu</span>
              )}
            </div>
          )}

          <div className="stats-chart-dates">
            {chart.dateLabels.map((item) => (
              <span key={item.date}>{formatDay(item.date)}</span>
            ))}
          </div>
        </div>

        <div className="stats-right-axis">
          {chart.ordAxis.map((v, i) => <span key={i}>{formatNumber(v)}</span>)}
        </div>
      </div>

      <p className="stats-chart-note">
        {chart.peak
          ? `Cao nhất ngày ${formatDay(chart.peak.date)}: ${formatMoney(chart.peak.revenue)} • ${formatNumber(chart.peak.orderCount)} đơn`
          : 'Chưa có dữ liệu doanh thu trong khoảng thời gian này.'}
      </p>
    </section>
  );
}

function CategoryChart({ categories, grossRevenue, revenueBreakdown }) {
  const activeCategories = useMemo(
    () => (categories || []).filter((c) => Number(c.revenue || 0) > 0),
    [categories]
  );
  const totalRevenue = activeCategories.reduce((sum, c) => sum + Number(c.revenue || 0), 0);
  const gross = Number(revenueBreakdown?.grossRevenue ?? grossRevenue ?? 0);
  const discount = Number(revenueBreakdown?.discountAmount ?? 0);
  const shipping = Number(revenueBreakdown?.shippingFee ?? 0);
  const showReconciliation =
    (revenueBreakdown != null && (Math.round(discount) !== 0 || Math.round(shipping) !== 0)) ||
    (grossRevenue !== undefined && grossRevenue !== null && Math.round(gross - totalRevenue) !== 0);

  const gradient = useMemo(() => {
    if (activeCategories.length === 0 || totalRevenue <= 0) {
      return '#222';
    }
    let acc = 0;
    const stops = [];
    activeCategories.forEach((cat, idx) => {
      const share = Number(cat.sharePercent) || 0;
      if (share <= 0) return;
      const start = acc;
      acc += share;
      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
      stops.push(`${color} ${start.toFixed(1)}% ${Math.min(100, acc).toFixed(1)}%`);
    });
    if (acc < 100) {
      stops.push(`#2c2c2c ${acc.toFixed(1)}% 100%`);
    }
    return stops.length > 0 ? `conic-gradient(${stops.join(', ')})` : '#222';
  }, [activeCategories, totalRevenue]);

  return (
    <section className="stats-panel stats-category">
      <div className="stats-panel-heading">
        <div>
          <h2>Tiền hàng theo danh mục</h2>
          <p>Phân bổ tiền hàng (chưa gồm giảm giá &amp; phí ship)</p>
        </div>
      </div>

      <div className="stats-donut-wrap">
        <div className="stats-donut" style={{ background: gradient }}>
          <div>
            <strong className="stats-donut-money">{formatMoney(totalRevenue)}</strong>
            <span>Tổng tiền hàng</span>
          </div>
        </div>
      </div>

      {activeCategories.length === 0 ? (
        <p className="stats-empty-inline">Chưa có dữ liệu bán hàng theo danh mục.</p>
      ) : (
        <ul className="stats-category-list">
          {activeCategories.map((cat, idx) => (
            <li key={cat.categoryId ?? cat.categoryName}>
              <span className="stats-category-name">
                <i style={{ background: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }} />
                {cat.categoryName}
              </span>
              <strong>{formatMoney(cat.revenue)}</strong>
              <b>{formatPercent(cat.sharePercent)}</b>
            </li>
          ))}
        </ul>
      )}

      {showReconciliation && (
        <div className="stats-category-reconcile">
          <div>
            <span>Tổng tiền hàng</span>
            <strong>{formatMoney(totalRevenue)}</strong>
          </div>
          {Math.round(discount) !== 0 && (
            <div>
              <span>Giảm giá / Khuyến mãi</span>
              <strong>−{formatMoney(discount)}</strong>
            </div>
          )}
          {Math.round(shipping) !== 0 && (
            <div>
              <span>Phí vận chuyển</span>
              <strong>+{formatMoney(shipping)}</strong>
            </div>
          )}
          <div className="total">
            <span>Doanh thu gộp</span>
            <strong>{formatMoney(gross)}</strong>
          </div>
        </div>
      )}
    </section>
  );
}

function OrderStatusAndPaymentSection({ orderStatusSummary, paymentMethods }) {
  const statusItems = [
    { key: 'delivered', label: 'Hoàn thành', count: orderStatusSummary?.delivered || 0, color: '#22c55e' },
    { key: 'shipping', label: 'Đang giao', count: orderStatusSummary?.shipping || 0, color: '#3b82f6' },
    { key: 'confirmed', label: 'Đã xác nhận', count: orderStatusSummary?.confirmed || 0, color: '#a855f7' },
    { key: 'pending', label: 'Chờ xác nhận', count: orderStatusSummary?.pending || 0, color: '#f59e0b' },
    { key: 'pendingPayment', label: 'Chờ thanh toán', count: orderStatusSummary?.pendingPayment || 0, color: '#64748b' },
    { key: 'cancelled', label: 'Đã hủy', count: orderStatusSummary?.cancelled || 0, color: '#ef4444' },
  ];
  const totalOrders = orderStatusSummary?.total || 0;

  return (
    <div className="stats-two-col">
      <section className="stats-panel stats-subpanel">
        <div className="stats-panel-heading">
          <div>
            <h2>Phân bổ trạng thái đơn hàng</h2>
            <p>
              Tổng {formatNumber(totalOrders)} đơn tạo trong kỳ • Tỷ lệ hủy:{' '}
              <strong className="text-danger">{formatPercent(orderStatusSummary?.cancellationRatePercent)}</strong>
            </p>
          </div>
        </div>

        <div className="stats-stacked-bar" aria-hidden="true">
          {totalOrders > 0 ? (
            statusItems.map((item) =>
              item.count > 0 ? (
                <span
                  key={item.key}
                  style={{ width: `${(item.count / totalOrders) * 100}%`, background: item.color }}
                  title={`${item.label}: ${item.count}`}
                />
              ) : null
            )
          ) : (
            <span style={{ width: '100%', background: '#222' }} />
          )}
        </div>

        <div className="stats-status-grid">
          {statusItems.map((item) => (
            <div className="stats-status-pill" key={item.key}>
              <span className="stats-status-dot" style={{ background: item.color }} />
              <span className="stats-status-name">{item.label}</span>
              <strong>{formatNumber(item.count)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="stats-panel stats-subpanel">
        <div className="stats-panel-heading">
          <div>
            <h2>Phương thức thanh toán</h2>
            <p>Doanh thu và số đơn hợp lệ theo cổng thanh toán</p>
          </div>
          <IconCreditCard size={18} className="stats-muted" />
        </div>

        {(!paymentMethods || paymentMethods.length === 0) ? (
          <p className="stats-empty-inline">Chưa có dữ liệu thanh toán trong kỳ.</p>
        ) : (
          <div className="stats-progress-list">
            {paymentMethods.map((pm) => (
              <div className="stats-progress-row" key={pm.method}>
                <div className="stats-progress-head">
                  <span>{PAYMENT_LABELS[pm.method] || pm.method}</span>
                  <span>
                    <strong>{formatMoney(pm.revenue)}</strong> · {formatNumber(pm.orderCount)} đơn ({formatPercent(pm.sharePercent)})
                  </span>
                </div>
                <div className="stats-progress-track">
                  <div className="stats-progress-fill" style={{ width: `${Math.min(100, pm.sharePercent)}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function AfterSalesSection({ afterSales, validOrders }) {
  if (!afterSales) return null;

  const {
    totalRequests,
    returnRequests,
    exchangeRequests,
    warrantyRequests,
    pendingRequests,
    completedRequests,
    rejectedOrCancelledRequests,
    returnRatePercent,
    approvalRatePercent,
    refunds,
    exchanges,
    reasons,
    topProducts,
  } = afterSales;

  const decidedRequests = Number(completedRequests || 0) + Number(rejectedOrCancelledRequests || 0);
  const priceDiff = Number(exchanges?.totalPriceDifference || 0);
  const totalRefunded = Number(refunds?.totalRefundedAmount || 0);
  const pendingRefundCount = Number(refunds?.pendingCount || 0);
  const failedRefundCount = Number(refunds?.failedCount || 0);
  const successRefundCount = Number(refunds?.successCount || 0);

  return (
    <section className="stats-after-sales">
      <div className="stats-section-header">
        <div>
          <h2>Chính sách Đổi trả &amp; Hoàn tiền</h2>
          <p>Theo dõi tỷ lệ hoàn trả, lý do phát sinh, dòng tiền hoàn và hiệu quả xử lý hậu mãi.</p>
        </div>
        <div className="stats-quick-links">
          <Link to="/admin/after-sales" className="stats-link-btn">
            Quản lý trả hàng <IconArrowRight size={14} />
          </Link>
          <Link to="/admin/exchanges" className="stats-link-btn">
            Quản lý đổi hàng <IconArrowRight size={14} />
          </Link>
        </div>
      </div>

      <div className="stats-metrics stats-metrics-4">
        <article className="stats-metric">
          <div className="stats-metric-label">
            <span>Tổng phiếu hậu mãi</span>
            <IconRefresh size={17} stroke={1.5} />
          </div>
          <strong>{formatNumber(totalRequests)}</strong>
          <div className="stats-comparison neutral">
            <span>
              {formatNumber(returnRequests)} phiếu trả · {formatNumber(exchangeRequests)} phiếu đổi
              {warrantyRequests > 0 ? ` · ${formatNumber(warrantyRequests)} bảo hành` : ''}
            </span>
          </div>
        </article>

        <article className="stats-metric">
          <div className="stats-metric-label">
            <span>Tỷ lệ đổi / trả hàng</span>
            <IconAlertCircle size={17} stroke={1.5} />
          </div>
          <strong>{Number(returnRatePercent || 0).toFixed(2).replace('.', ',')}%</strong>
          <div className="stats-comparison neutral">
            <span>
              {formatNumber(Number(returnRequests || 0) + Number(exchangeRequests || 0))} phiếu đổi/trả ÷{' '}
              {formatNumber(validOrders || 0)} đơn hợp lệ
            </span>
          </div>
        </article>

        <article className="stats-metric">
          <div className="stats-metric-label">
            <span>Tỷ lệ hoàn tất / duyệt</span>
            <IconCheck size={17} stroke={1.5} />
          </div>
          <strong>{formatPercent(approvalRatePercent)}</strong>
          <div className="stats-comparison neutral">
            <span>
              {decidedRequests > 0
                ? `${formatNumber(completedRequests)} hoàn tất / ${formatNumber(decidedRequests)} phiếu đã xử lý (${formatNumber(pendingRequests)} đang chờ)`
                : `Chưa có phiếu đã xử lý (${formatNumber(pendingRequests)} đang chờ)`}
            </span>
          </div>
        </article>

        <article className="stats-metric">
          <div className="stats-metric-label">
            <span>Tổng tiền đã hoàn</span>
            <IconReceiptRefund size={17} stroke={1.5} />
          </div>
          <strong>{formatMoney(totalRefunded)}</strong>
          <div className="stats-comparison neutral">
            <span>
              {pendingRefundCount > 0
                ? `Đang chờ hoàn: ${formatMoney(refunds?.pendingRefundAmount)} (${formatNumber(pendingRefundCount)} phiếu)`
                : successRefundCount > 0
                  ? `Từ ${formatNumber(successRefundCount)} phiếu hoàn tiền thành công`
                  : 'Chưa phát sinh giao dịch hoàn tiền'}
            </span>
          </div>
        </article>
      </div>

      <div className="stats-three-col">
        <section className="stats-panel stats-subpanel">
          <div className="stats-panel-heading">
            <div>
              <h2>Lý do đổi / trả hàng</h2>
              <p>Phân loại theo nguyên nhân khách hàng gửi yêu cầu</p>
            </div>
          </div>
          {(!reasons || reasons.length === 0) ? (
            <p className="stats-empty-inline">Chưa có yêu cầu đổi trả nào trong kỳ.</p>
          ) : (
            <div className="stats-progress-list">
              {reasons.map((r) => (
                <div className="stats-progress-row" key={r.reasonCode}>
                  <div className="stats-progress-head">
                    <span>{REASON_LABELS[r.reasonCode] || r.reasonCode}</span>
                    <span>
                      <strong>{formatNumber(r.count)}</strong> ({formatPercent(r.sharePercent)})
                    </span>
                  </div>
                  <div className="stats-progress-track">
                    <div className="stats-progress-fill" style={{ width: `${Math.min(100, r.sharePercent)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="stats-panel stats-subpanel">
          <div className="stats-panel-heading">
            <div>
              <h2>Chi tiết hoàn tiền</h2>
              <p>
                Thành công: {formatNumber(successRefundCount)} · Chờ: {formatNumber(pendingRefundCount)} · Lỗi: {formatNumber(failedRefundCount)}
              </p>
            </div>
            <IconWallet size={18} className="stats-muted" />
          </div>
          {(!refunds?.byMethod || refunds.byMethod.length === 0) ? (
            <p className="stats-empty-inline">
              {pendingRefundCount > 0
                ? `Chưa có hoàn tiền thành công. Hiện có ${formatNumber(pendingRefundCount)} phiếu (${formatMoney(refunds?.pendingRefundAmount)}) đang chờ xử lý.`
                : failedRefundCount > 0
                  ? `Chưa có hoàn tiền thành công (${formatNumber(failedRefundCount)} phiếu thất bại).`
                  : 'Chưa phát sinh phiếu hoàn tiền nào trong kỳ báo cáo này.'}
            </p>
          ) : (
            <div className="stats-kv-list">
              {refunds.byMethod.map((m) => (
                <div className="stats-kv-row" key={m.method}>
                  <span>{REFUND_METHOD_LABELS[m.method] || m.method} ({formatNumber(m.count)} phiếu)</span>
                  <strong>{formatMoney(m.amount)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="stats-panel stats-subpanel">
          <div className="stats-panel-heading">
            <div>
              <h2>Thống kê đổi hàng</h2>
              <p>Không tính vào doanh thu đơn hàng</p>
            </div>
            <IconArrowsExchange size={18} className="stats-muted" />
          </div>
          <div className="stats-kv-list">
            <div className="stats-kv-row">
              <span>Tổng phiếu đổi hàng</span>
              <strong>{formatNumber(exchanges?.totalExchanges)}</strong>
            </div>
            <div className="stats-kv-row">
              <span>Đã hoàn tất đổi hàng</span>
              <strong>{formatNumber(exchanges?.completedExchanges)}</strong>
            </div>
            <div className="stats-kv-row">
              <span>
                {priceDiff > 0
                  ? 'Chênh lệch giá (khách bù thêm)'
                  : priceDiff < 0
                    ? 'Chênh lệch giá (shop hoàn lại)'
                    : 'Chênh lệch giá đổi hàng'}
              </span>
              <strong>
                {priceDiff > 0
                  ? `+${formatMoney(priceDiff)}`
                  : priceDiff < 0
                    ? `−${formatMoney(Math.abs(priceDiff))}`
                    : formatMoney(0)}
              </strong>
            </div>
            <div className="stats-kv-row">
              <span>Phí vận chuyển đổi hàng</span>
              <strong>{formatMoney(exchanges?.totalShippingFee)}</strong>
            </div>
          </div>
        </section>
      </div>

      {topProducts && topProducts.length > 0 && (
        <section className="stats-panel stats-products stats-after-sales-table">
          <div className="stats-products-heading">
            <div>
              <h2>Sản phẩm phát sinh đổi / trả nhiều nhất</h2>
              <p>So sánh số lượng đổi/trả với tổng lượng bán trong kỳ để phát hiện sớm lỗi sản phẩm</p>
            </div>
          </div>
          <div className="stats-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Sản phẩm</th>
                  <th className="stats-align-right">Phiếu trả</th>
                  <th className="stats-align-right">Phiếu đổi</th>
                  <th className="stats-align-right">SL đổi/trả</th>
                  <th className="stats-align-right">Đã bán (tỷ lệ)</th>
                  <th className="stats-align-right">Tiền đã hoàn</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, idx) => (
                  <tr key={p.productId}>
                    <td className={idx === 0 ? 'stats-rank-first' : 'stats-rank'}>
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td>
                      <div className="stats-product-cell">
                        <img src={p.imageUrl || fallbackImage} alt="" />
                        <span>
                          <strong>{p.productName}</strong>
                        </span>
                      </div>
                    </td>
                    <td className="stats-align-right">{formatNumber(p.returnCount)}</td>
                    <td className="stats-align-right">{formatNumber(p.exchangeCount)}</td>
                    <td className="stats-align-right stats-revenue-cell">{formatNumber(p.totalQuantity)}</td>
                    <td className="stats-align-right stats-muted">
                      {formatNumber(p.unitsSold)}{' '}
                      {p.issueRatePercent != null ? `(${formatPercent(p.issueRatePercent)})` : ''}
                    </td>
                    <td className="stats-align-right stats-revenue-cell">{formatMoney(p.refundedAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}

export default function AdminStatistics() {
  const today = useMemo(() => new Date(), []);
  const [preset, setPreset] = useState('7d');
  const [customFrom, setCustomFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return toIsoDate(d);
  });
  const [customTo, setCustomTo] = useState(() => toIsoDate(today));
  const [categoryId, setCategoryId] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = {
      categoryId: categoryId ? Number(categoryId) : null,
      signal: controller.signal,
    };
    if (preset === 'month') {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      params.fromDate = toIsoDate(firstDay);
      params.toDate = toIsoDate(now);
    } else if (preset === 'custom') {
      params.fromDate = customFrom;
      params.toDate = customTo;
    } else {
      const found = PERIOD_PRESETS.find((p) => p.key === preset);
      params.days = found?.days || 7;
    }

    adminStatisticsService
      .getStatistics(params)
      .then((res) => {
        if (!alive) return;
        setData(res);
      })
      .catch((err) => {
        if (!alive || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setError('Phiên đăng nhập quản trị đã hết hạn hoặc không có quyền truy cập. Vui lòng đăng nhập lại.');
        } else {
          setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu thống kê.');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [preset, customFrom, customTo, categoryId]);

  const topProducts = data?.topProducts || [];
  const categories = data?.categories || [];
  const maxProductShare = Math.max(1, ...topProducts.map((p) => Number(p.sharePercent) || 0));

  const exportReport = () => {
    if (!data) return;
    const rows = [
      ['BÁO CÁO THỐNG KÊ KINH DOANH - 8ThreadTech'],
      [`Kỳ báo cáo: ${formatFullDate(data.fromDate)} - ${formatFullDate(data.toDate)}`],
      [],
      ['CHỈ SỐ TỔNG QUAN', 'Giá trị', 'Kỳ trước', 'Thay đổi (%)'],
      ['Doanh thu tổng (không phí vận chuyển)', data.totalRevenueExclShipping?.value ?? 0, data.totalRevenueExclShipping?.previous ?? 0, data.totalRevenueExclShipping?.changePercent ?? '—'],
      ['Tổng phí vận chuyển', data.totalShippingFee?.value ?? 0, data.totalShippingFee?.previous ?? 0, data.totalShippingFee?.changePercent ?? '—'],
      ['Số sản phẩm đã bán', data.itemsSold?.value ?? 0, data.itemsSold?.previous ?? 0, data.itemsSold?.changePercent ?? '—'],
      ['Số tiền hoàn trả', data.refundedAmount?.value ?? 0, data.refundedAmount?.previous ?? 0, data.refundedAmount?.changePercent ?? '—'],
      ['Chênh lệch đổi trả', data.exchangePriceDifference?.value ?? 0, data.exchangePriceDifference?.previous ?? 0, data.exchangePriceDifference?.changePercent ?? '—'],
      ['Số đơn hàng hoàn trả', data.returnedOrderCount?.value ?? 0, data.returnedOrderCount?.previous ?? 0, data.returnedOrderCount?.changePercent ?? '—'],
      [],
      ['CHÍNH SÁCH ĐỔI TRẢ & HOÀN TIỀN'],
      ['Tổng yêu cầu hậu mãi', data.afterSales?.totalRequests ?? 0],
      ['Yêu cầu trả hàng', data.afterSales?.returnRequests ?? 0],
      ['Yêu cầu đổi hàng', data.afterSales?.exchangeRequests ?? 0],
      ['Tỷ lệ đổi/trả (%)', data.afterSales?.returnRatePercent ?? 0],
      ['Tỷ lệ duyệt/hoàn tất (%)', data.afterSales?.approvalRatePercent ?? 0],
      ['Tiền đã hoàn thành công', data.afterSales?.refunds?.totalRefundedAmount ?? 0],
      ['Tiền chờ hoàn', data.afterSales?.refunds?.pendingRefundAmount ?? 0],
      [],
      ['TOP SẢN PHẨM BÁN CHẠY', 'Danh mục', 'Đã bán', 'Giá bán TB', 'Doanh thu', 'Tỷ trọng (%)', 'So với kỳ trước (%)'],
      ...topProducts.map((p) => [
        p.name,
        p.categoryName,
        p.unitsSold,
        p.avgPrice,
        p.revenue,
        p.sharePercent,
        p.growthPercent ?? '—',
      ]),
    ];

    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `bao-cao-thong-ke-${data.fromDate}-${data.toDate}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="stats-dashboard">
      <AdminSidebar active="stats" />
      <main className="stats-main">
        <header className="stats-topbar">
          <span>8ThreadTech</span>
          <span className="stats-slash">/</span>
          <strong>Thống kê</strong>
        </header>

        <div className="stats-content">
          <section className="stats-report-overview">
            <div className="stats-title-row">
              <div>
                <h1>Thống kê kinh doanh</h1>
                <p>Phân tích doanh thu thuần, đơn hàng, sản phẩm bán chạy và chính sách đổi trả / hoàn tiền.</p>
              </div>
              <button className="stats-export" type="button" onClick={exportReport} disabled={!data}>
                <IconFileDownload size={16} />
                Xuất báo cáo
              </button>
            </div>

            <div className="stats-period-filter">
              <div className="stats-period-controls" role="group" aria-label="Chọn kỳ báo cáo">
                {PERIOD_PRESETS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={preset === item.key ? 'selected' : ''}
                    onClick={() => setPreset(item.key)}
                    aria-pressed={preset === item.key}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {preset === 'custom' ? (
                <div className="stats-custom-dates">
                  <input
                    type="date"
                    value={customFrom}
                    max={customTo}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    aria-label="Từ ngày"
                  />
                  <span>–</span>
                  <input
                    type="date"
                    value={customTo}
                    min={customFrom}
                    max={toIsoDate(today)}
                    onChange={(e) => setCustomTo(e.target.value)}
                    aria-label="Đến ngày"
                  />
                </div>
              ) : (
                <div className="stats-date-range">
                  <IconCalendar size={15} />
                  {data ? `${formatFullDate(data.fromDate)} – ${formatFullDate(data.toDate)}` : '...'}
                </div>
              )}

              <div className="stats-view-tabs" role="tablist" aria-label="Chế độ xem">
                {VIEW_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.key}
                    className={activeTab === tab.key ? 'selected' : ''}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="stats-period-compare">
                <IconArrowsLeftRight size={14} />
                {data
                  ? `So với ${formatFullDate(data.prevFromDate)} – ${formatFullDate(data.prevToDate)}`
                  : 'Đang tải...'}
              </span>
            </div>
          </section>

          {error && <div className="stats-error-banner">{error}</div>}

          {loading && !data ? (
            <div className="stats-loading">Đang tải dữ liệu thống kê...</div>
          ) : data ? (
            <>
              {(activeTab === 'all' || activeTab === 'business') && (
                <>
                  <section className="stats-metrics stats-metrics-6" aria-label="Chỉ số kinh doanh">
                    <MetricCard
                      label="Doanh thu tổng (không phí vận chuyển)"
                      value={formatMoney(data.totalRevenueExclShipping?.value)}
                      metric={data.totalRevenueExclShipping}
                      icon={IconWallet}
                      definition={METRIC_DEFINITIONS.totalRevenueExclShipping}
                    />
                    <MetricCard
                      label="Tổng phí vận chuyển"
                      value={formatMoney(data.totalShippingFee?.value)}
                      metric={data.totalShippingFee}
                      icon={IconTruck}
                      definition={METRIC_DEFINITIONS.totalShippingFee}
                    />
                    <MetricCard
                      label="Số sản phẩm đã bán"
                      value={formatNumber(data.itemsSold?.value)}
                      metric={data.itemsSold}
                      icon={IconPackage}
                      definition={METRIC_DEFINITIONS.itemsSold}
                    />
                    <MetricCard
                      label="Số tiền hoàn trả"
                      value={formatMoney(data.refundedAmount?.value)}
                      metric={data.refundedAmount}
                      icon={IconReceiptRefund}
                      definition={METRIC_DEFINITIONS.refundedAmount}
                      invertTrend
                    />
                    <MetricCard
                      label="Chênh lệch đổi trả"
                      value={(() => {
                        const diff = Number(data.exchangePriceDifference?.value ?? 0);
                        if (diff > 0) return `+${formatMoney(diff)}`;
                        if (diff < 0) return `−${formatMoney(Math.abs(diff))}`;
                        return formatMoney(0);
                      })()}
                      metric={data.exchangePriceDifference}
                      icon={IconArrowsExchange}
                      definition={METRIC_DEFINITIONS.exchangePriceDifference}
                    />
                    <MetricCard
                      label="Số đơn hàng hoàn trả"
                      value={formatNumber(data.returnedOrderCount?.value)}
                      metric={data.returnedOrderCount}
                      icon={IconShoppingBag}
                      definition={METRIC_DEFINITIONS.returnedOrderCount}
                      invertTrend
                    />
                  </section>

                  <div className="stats-analytics-grid">
                    <RevenueAndOrdersChart
                      dailyStats={data.dailyStats}
                      fromDate={data.fromDate}
                      toDate={data.toDate}
                    />
                    <CategoryChart
                      categories={data.categories}
                      grossRevenue={data.grossRevenue?.value}
                      revenueBreakdown={data.revenueBreakdown}
                    />
                  </div>

                  <OrderStatusAndPaymentSection
                    orderStatusSummary={data.orderStatusSummary}
                    paymentMethods={data.paymentMethods}
                  />

                  <section className="stats-panel stats-products">
                    <div className="stats-products-heading">
                      <div>
                        <h2>Sản phẩm bán chạy</h2>
                        <p>
                          Xếp hạng theo tiền hàng (tối đa 10 SP) • Hiển thị {formatNumber(topProducts.length)} mặt hàng có đơn trong kỳ
                        </p>
                      </div>
                      <label className="stats-category-select">
                        <span className="sr-only">Lọc theo danh mục</span>
                        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                          <option value="">Tất cả danh mục</option>
                          {categories.map((cat) => (
                            <option key={cat.categoryId} value={cat.categoryId}>
                              {cat.categoryName}
                            </option>
                          ))}
                        </select>
                        <IconChevronDown size={12} />
                      </label>
                    </div>

                    {topProducts.length === 0 ? (
                      <div className="stats-table-empty">Chưa có sản phẩm bán ra trong kỳ báo cáo này.</div>
                    ) : (
                      <div className="stats-table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Sản phẩm</th>
                              <th className="stats-align-right">Đã bán</th>
                              <th className="stats-align-right">Giá bán TB</th>
                              <th className="stats-align-right">Tiền hàng ↓</th>
                              <th className="stats-align-right">Tỷ trọng</th>
                              <th className="stats-align-right">So với kỳ trước</th>
                            </tr>
                          </thead>
                          <tbody>
                            {topProducts.map((product, index) => {
                              const g = product.growthPercent;
                              const isUnchanged = g === null || g === undefined || g === 0;
                              const isDown = g !== null && g !== undefined && g < 0;
                              return (
                                <tr key={product.productId}>
                                  <td className={index === 0 ? 'stats-rank-first' : 'stats-rank'}>
                                    {String(index + 1).padStart(2, '0')}
                                  </td>
                                  <td>
                                    <div className="stats-product-cell">
                                      <img src={product.imageUrl || fallbackImage} alt="" />
                                      <span>
                                        <strong>{product.name}</strong>
                                        <small>{product.categoryName}</small>
                                      </span>
                                    </div>
                                  </td>
                                  <td className="stats-align-right">{formatNumber(product.unitsSold)}</td>
                                  <td className="stats-align-right stats-muted">{formatMoney(product.avgPrice)}</td>
                                  <td className="stats-align-right stats-revenue-cell">{formatMoney(product.revenue)}</td>
                                  <td>
                                    <div className="stats-share">
                                      <span>{formatPercent(product.sharePercent)}</span>
                                      <i>
                                        <b style={{ width: `${(Number(product.sharePercent) / maxProductShare) * 100}%` }} />
                                      </i>
                                    </div>
                                  </td>
                                  <td className={`stats-growth${isUnchanged ? ' unchanged' : isDown ? ' down' : ''}`}>
                                    {isUnchanged ? (
                                      <IconMinus size={12} />
                                    ) : isDown ? (
                                      <IconTrendingDown size={12} />
                                    ) : (
                                      <IconTrendingUp size={12} />
                                    )}
                                    {g === null || g === undefined
                                      ? 'Chưa có dữ liệu'
                                      : `${g > 0 ? '+' : ''}${g.toFixed(1).replace('.', ',')}%`}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr>
                              <td colSpan="2">Tổng {topProducts.length} mặt hàng</td>
                              <td className="stats-align-right">
                                {formatNumber(topProducts.reduce((sum, p) => sum + Number(p.unitsSold || 0), 0))} đã bán
                              </td>
                              <td className="stats-align-right stats-muted">—</td>
                              <td className="stats-align-right stats-revenue-cell">
                                {formatMoney(topProducts.reduce((sum, p) => sum + Number(p.revenue || 0), 0))}
                              </td>
                              <td className="stats-share-total">
                                {formatPercent(
                                  (() => {
                                    const sumRev = topProducts.reduce((s, p) => s + Number(p.revenue || 0), 0);
                                    const allCatRev = categories.reduce((s, c) => s + Number(c.revenue || 0), 0);
                                    if (categoryId) return sumRev > 0 ? 100 : 0;
                                    if (allCatRev > 0) return (sumRev / allCatRev) * 100;
                                    return sumRev > 0 ? 100 : 0;
                                  })()
                                )}
                              </td>
                              <td className="stats-align-right stats-muted">—</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                    <div className="stats-table-note">
                      Bảng trên xếp hạng theo Tiền hàng (đơn giá × số lượng, chưa gồm giảm giá &amp; phí ship). Doanh thu gộp = Tiền hàng − Giảm giá + Phí ship; Doanh thu thuần = Doanh thu gộp − Tiền đã hoàn thành công.
                    </div>
                  </section>
                </>
              )}

              {(activeTab === 'all' || activeTab === 'after-sales') && (
                <AfterSalesSection afterSales={data.afterSales} validOrders={data.completedOrders?.value} />
              )}

              <footer className="stats-footer">
                <span>Cập nhật lúc {formatDateTime(data.generatedAt)} • Múi giờ Việt Nam (GMT+7)</span>
                <span>Đơn vị tiền tệ: VND</span>
              </footer>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
