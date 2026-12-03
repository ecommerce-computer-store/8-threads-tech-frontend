import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconSearch,
  IconSparkles,
  IconX,
} from '@tabler/icons-react';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import MarkdownText from '../../components/common/MarkdownText.jsx';
import { adminAuditService } from '../../services/adminAuditService.js';
import './AdminJournal.css';

const STATUS_LABEL = { SUCCESS: 'Thành công', WARNING: 'Cảnh báo', FAILED: 'Thất bại' };
const STATUS_CLASS = { SUCCESS: 'success', WARNING: 'warning', FAILED: 'failure' };

const MODULE_LABEL = {
  AUTH: 'Xác thực',
  USER: 'Người dùng',
  PROFILE: 'Hồ sơ',
  PRODUCT: 'Sản phẩm',
  CATEGORY: 'Danh mục',
  BRAND: 'Thương hiệu',
  COUPON: 'Mã giảm giá',
  ORDER: 'Đơn hàng',
  PAYMENT: 'Thanh toán',
  SHIPPING: 'Vận chuyển',
  INVENTORY: 'Kho hàng',
  SETTINGS: 'Cài đặt',
};

const TABLE_LABEL = {
  users: 'Người dùng',
  user_addresses: 'Địa chỉ người dùng',
  roles: 'Vai trò',
  categories: 'Danh mục',
  brands: 'Thương hiệu',
  products: 'Sản phẩm',
  product_variants: 'Biến thể sản phẩm',
  product_images: 'Ảnh sản phẩm',
  product_reviews: 'Đánh giá sản phẩm',
  coupons: 'Mã giảm giá',
  coupon_usages: 'Lượt dùng mã',
  orders: 'Đơn hàng',
  order_items: 'Chi tiết đơn hàng',
  order_status_histories: 'Lịch sử đơn hàng',
  payments: 'Thanh toán',
  shipping_methods: 'Phương thức vận chuyển',
  inventory_receipts: 'Phiếu nhập kho',
  inventory_receipt_items: 'Chi tiết nhập kho',
  admin_notification_settings: 'Cài đặt thông báo',
};

const ROLE_LABEL = {
  ADMIN: 'Admin',
  CUSTOMER: 'Khách hàng',
  GUEST: 'Khách',
  SYSTEM: 'Hệ thống',
};

function formatDateTime(iso) {
  if (!iso) return { time: '--:--', date: '--/--/----' };
  const d = new Date(iso);
  return {
    time: d.toLocaleTimeString('vi-VN', { hour12: false }),
    date: d.toLocaleDateString('vi-VN'),
  };
}

function parseJsonSafe(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function formatDiffValue(val) {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function buildDiffRows(oldValues, newValues) {
  const oldObj = parseJsonSafe(oldValues);
  const newObj = parseJsonSafe(newValues);
  if (!oldObj && !newObj) return [];
  const keys = Array.from(new Set([
    ...(oldObj ? Object.keys(oldObj) : []),
    ...(newObj ? Object.keys(newObj) : []),
  ]));
  return keys.map((field) => ({
    field,
    before: oldObj && Object.prototype.hasOwnProperty.call(oldObj, field) ? oldObj[field] : null,
    after: newObj && Object.prototype.hasOwnProperty.call(newObj, field) ? newObj[field] : null,
  }));
}

function saveCsv(rows) {
  const columns = [
    'Thời gian', 'Người thực hiện', 'Vai trò', 'Email', 'Phân hệ', 'Hành động',
    'Bảng đối tượng', 'ID đối tượng', 'Trạng thái', 'Bất thường',
    'Chi tiết', 'Giá trị trước', 'Giá trị sau', 'Giải thích AI',
  ];
  const csv = [
    columns,
    ...rows.map((r) => [
      r.createdAt,
      r.actorName || '',
      r.actorRole || '',
      r.actorEmail || '',
      r.module,
      r.action,
      r.targetTable || '',
      r.targetId || '',
      STATUS_LABEL[r.status] || r.status,
      r.suspicious ? 'Có' : 'Không',
      r.details || '',
      r.oldValues || '',
      r.newValues || '',
      r.aiExplanation || '',
    ]),
  ]
    .map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
    .join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'nhat-ki-he-thong.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function AdminJournal() {
  const [searchDraft, setSearchDraft] = useState('');
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [logs, setLogs] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({ total: 0, success: 0, warning: 0, failed: 0, suspicious: 0 });
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [pageData, statsData] = await Promise.all([
        adminAuditService.getLogs({ page, size, search, module: moduleFilter, status: statusFilter, suspiciousOnly }),
        adminAuditService.getStats(),
      ]);
      setLogs(pageData.content);
      setTotalElements(pageData.totalElements);
      setTotalPages(Math.max(1, pageData.totalPages));
      setStats(statsData);
    } catch {
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, size, search, moduleFilter, statusFilter, suspiciousOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const text = await adminAuditService.summarize({ search, module: moduleFilter, status: statusFilter, suspiciousOnly });
      setSummary(text);
    } catch (e) {
      setSummary('Không thể tạo tóm tắt AI: ' + (e.message || 'Lỗi kết nối'));
    } finally {
      setSummarizing(false);
    }
  };

  const resetFilters = () => {
    setSearchDraft('');
    setSearch('');
    setModuleFilter('ALL');
    setStatusFilter('ALL');
    setSuspiciousOnly(false);
    setPage(0);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setSearch(searchDraft);
    setPage(0);
  };

  return (
    <div className="journal-dashboard">
      <AdminSidebar />
      <main className="journal-main">
        <header className="journal-topbar">
          <span>8ThreadTech</span><span className="journal-slash">/</span><strong>Nhật kí hệ thống</strong>
        </header>
        <div className="journal-content">
          <section className="journal-heading">
            <div>
              <h1>Nhật kí hệ thống</h1>
              <p>Theo dõi mọi thay đổi dữ liệu và hoạt động của cả người dùng lẫn quản trị viên.</p>
            </div>
            <div className="journal-heading-actions">
              <button className="journal-summarize" type="button" onClick={handleSummarize} disabled={summarizing}>
                <IconSparkles size={16} stroke={1.8} />
                {summarizing ? 'Đang tóm tắt...' : 'Tóm tắt AI'}
              </button>
              <button className="journal-export" type="button" onClick={() => saveCsv(logs)}>
                <IconDownload size={16} stroke={1.8} />Xuất nhật kí
              </button>
            </div>
          </section>

          {summary && (
            <section className="journal-ai-summary" aria-label="Tóm tắt AI">
              <div className="journal-ai-summary-head">
                <strong><IconSparkles size={15} /> Tóm tắt nhật kí bởi AI</strong>
                <button type="button" onClick={() => setSummary('')} aria-label="Đóng tóm tắt"><IconX size={15} /></button>
              </div>
              <MarkdownText content={summary} className="journal-ai-markdown" />
            </section>
          )}

          <section className="journal-metrics" aria-label="Chỉ số hoạt động">
            <article><span>Tổng hoạt động</span><strong>{stats.total}</strong><small>Toàn bộ nhật kí</small></article>
            <article><span>Thành công</span><strong className="journal-green">{stats.success}</strong><small>Hoạt động bình thường</small></article>
            <article><span>Bất thường</span><strong className="journal-amber">{stats.suspicious}</strong><small>Đánh dấu cần theo dõi</small></article>
            <article><span>Thất bại</span><strong className="journal-red">{stats.failed}</strong><small>Lỗi đăng nhập / thanh toán</small></article>
          </section>

          <section className="journal-filters" aria-label="Bộ lọc nhật kí">
            <form className="journal-filter-top" onSubmit={submitSearch}>
              <label className="journal-search">
                <IconSearch size={16} aria-hidden="true" />
                <span className="sr-only">Tìm kiếm nhật kí</span>
                <input value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} placeholder="Tìm theo người thực hiện, vai trò, hành động, bảng, ID..." />
              </label>
              <label className="journal-chip-toggle">
                <input type="checkbox" checked={suspiciousOnly} onChange={(e) => { setSuspiciousOnly(e.target.checked); setPage(0); }} />
                <span>Chỉ hiện bất thường</span>
              </label>
              <button className="journal-filter-button" type="submit">Lọc kết quả</button>
            </form>
            <div className="journal-filter-bottom">
              <div className="journal-filter-field">
                <label htmlFor="journal-module-filter">Phân hệ:</label>
                <div className="journal-select">
                  <select id="journal-module-filter" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(0); }}>
                    <option value="ALL">Tất cả</option>
                    {Object.entries(MODULE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <IconChevronDown size={12} />
                </div>
              </div>
              <div className="journal-filter-field">
                <label htmlFor="journal-status-filter">Trạng thái:</label>
                <div className="journal-select">
                  <select id="journal-status-filter" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
                    <option value="ALL">Tất cả</option>
                    <option value="SUCCESS">Thành công</option>
                    <option value="WARNING">Cảnh báo</option>
                    <option value="FAILED">Thất bại</option>
                  </select>
                  <IconChevronDown size={12} />
                </div>
              </div>
              <button className="journal-reset" type="button" onClick={resetFilters}>Đặt lại bộ lọc</button>
            </div>
          </section>

          <section className="journal-activity" aria-label="Lịch sử hoạt động">
            <div className="journal-list-heading">
              <div><h2>Lịch sử hoạt động</h2><p>{totalElements} bản ghi • Sắp xếp từ mới nhất đến cũ nhất</p></div>
              <span className="journal-recording"><i />Đang ghi nhận hoạt động</span>
            </div>
            <div className="journal-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Thời gian ↓</th>
                    <th>Người thực hiện</th>
                    <th>Phân hệ</th>
                    <th>Hành động</th>
                    <th>Đối tượng</th>
                    <th>Trạng thái</th>
                    <th>AI</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="journal-empty" colSpan="8">Đang tải dữ liệu...</td></tr>
                  ) : logs.length ? logs.map((item) => {
                    const { time, date } = formatDateTime(item.createdAt);
                    const expanded = expandedId === item.id;
                    const diffRows = expanded ? buildDiffRows(item.oldValues, item.newValues) : [];
                    const roleKey = (item.actorRole || 'GUEST').toUpperCase();
                    return (
                      <Fragment key={item.id}>
                        <tr className={item.status === 'FAILED' ? 'journal-failed-row' : ''}>
                          <td><span className="journal-primary">{time}</span><small>{date}</small></td>
                          <td>
                            <span className="journal-primary">
                              {item.actorName || 'Khách'}
                              <span className={`journal-role-badge role-${roleKey.toLowerCase()}`}>
                                {ROLE_LABEL[roleKey] || roleKey}
                              </span>
                            </span>
                            <small>{item.actorEmail || '—'}</small>
                          </td>
                          <td className="journal-module">{MODULE_LABEL[item.module] || item.module}</td>
                          <td>
                            <span className="journal-primary">{item.action}</span>
                            <small>{item.details}</small>
                          </td>
                          <td>
                            {item.targetTable ? (
                              <>
                                <span className="journal-primary">{TABLE_LABEL[item.targetTable] || item.targetTable}</span>
                                <small>{item.targetTable}{item.targetId ? ` #${item.targetId}` : ''}</small>
                              </>
                            ) : <span className="journal-module">—</span>}
                          </td>
                          <td>
                            <span className={`journal-status ${STATUS_CLASS[item.status] || 'success'}`}>
                              <i />{STATUS_LABEL[item.status] || item.status}
                            </span>
                          </td>
                          <td>
                            {item.aiExplanation ? (
                              <span className="journal-ai-badge"><IconSparkles size={12} /> Có giải thích</span>
                            ) : item.suspicious ? (
                              <span className="journal-suspicious-tag">Bất thường</span>
                            ) : '—'}
                          </td>
                          <td>
                            <button
                              className="journal-detail-button"
                              type="button"
                              aria-expanded={expanded}
                              onClick={() => setExpandedId(expanded ? null : item.id)}
                            >
                              {expanded ? 'Ẩn' : 'Xem'}
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="journal-detail-row">
                            <td colSpan="8">
                              <div className="journal-detail-meta">
                                <div>
                                  <strong>Chi tiết hoạt động</strong>
                                  <span>{item.details || 'Không có mô tả thêm.'}</span>
                                </div>
                                {item.targetTable && (
                                  <div>
                                    <strong>Đối tượng tác động</strong>
                                    <span>{TABLE_LABEL[item.targetTable] || item.targetTable} ({item.targetTable}{item.targetId ? ` #${item.targetId}` : ''})</span>
                                  </div>
                                )}
                              </div>

                              {diffRows.length > 0 && (
                                <div className="journal-diff-box">
                                  <strong>Thay đổi dữ liệu ({diffRows.length} trường)</strong>
                                  <table className="journal-diff-table">
                                    <thead>
                                      <tr>
                                        <th>Trường dữ liệu</th>
                                        <th>Giá trị TRƯỚC (Before)</th>
                                        <th>Giá trị SAU (After)</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {diffRows.map((d) => (
                                        <tr key={d.field}>
                                          <td className="journal-diff-field">{d.field}</td>
                                          <td className="journal-diff-before">{formatDiffValue(d.before)}</td>
                                          <td className="journal-diff-after">{formatDiffValue(d.after)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}

                              {item.aiExplanation && (
                                <div className="journal-ai-box">
                                  <strong><IconSparkles size={13} /> Phân tích của AI</strong>
                                  <MarkdownText content={item.aiExplanation} className="journal-ai-markdown" />
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  }) : <tr><td className="journal-empty" colSpan="8">Không tìm thấy hoạt động phù hợp với bộ lọc.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="journal-pagination">
              <span>Hiển thị {logs.length ? `${page * size + 1}–${page * size + logs.length}` : '0'} trong {totalElements} bản ghi</span>
              <div className="journal-page-controls" aria-label="Phân trang">
                <label className="journal-page-size">
                  <select aria-label="Số bản ghi mỗi trang" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(0); }}>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <IconChevronDown size={12} />
                </label>
                <button type="button" aria-label="Trang trước" disabled={page === 0} onClick={() => setPage(page - 1)}><IconChevronLeft size={14} /></button>
                <span style={{ padding: '0 8px' }}>{page + 1} / {totalPages}</span>
                <button type="button" aria-label="Trang sau" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}><IconChevronRight size={14} /></button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
