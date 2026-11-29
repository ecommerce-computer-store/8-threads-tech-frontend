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
import { adminAuditService } from '../../services/adminAuditService.js';
import './AdminJournal.css';

const STATUS_LABEL = { SUCCESS: 'Thành công', WARNING: 'Cảnh báo', FAILED: 'Thất bại' };
const STATUS_CLASS = { SUCCESS: 'success', WARNING: 'warning', FAILED: 'failure' };
const MODULE_LABEL = { AUTH: 'Tài khoản', ORDER: 'Đơn hàng', PAYMENT: 'Thanh toán', PROFILE: 'Hồ sơ' };

function formatDateTime(iso) {
  if (!iso) return { time: '--:--', date: '--/--/----' };
  const d = new Date(iso);
  return {
    time: d.toLocaleTimeString('vi-VN', { hour12: false }),
    date: d.toLocaleDateString('vi-VN'),
  };
}

function saveCsv(rows) {
  const columns = ['Thời gian', 'Khách hàng', 'Email', 'Phân hệ', 'Hành động', 'Trạng thái', 'Bất thường', 'Chi tiết', 'Giải thích AI'];
  const csv = [
    columns,
    ...rows.map((r) => [
      r.createdAt, r.actorName || '', r.actorEmail || '', r.module, r.action,
      STATUS_LABEL[r.status] || r.status, r.suspicious ? 'Có' : 'Không', r.details || '', r.aiExplanation || '',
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
              <p>Theo dõi hoạt động khách hàng, cảnh báo bất thường và phân tích bằng AI.</p>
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
              <p>{summary}</p>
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
                <input value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} placeholder="Tìm theo khách hàng, email, hành động, chi tiết..." />
              </label>
              <label className="journal-chip-toggle">
                <input type="checkbox" checked={suspiciousOnly} onChange={(e) => { setSuspiciousOnly(e.target.checked); setPage(0); }} />
                <span>Chỉ hiện bất thường</span>
              </label>
              <button className="journal-filter-button" type="submit">Lọc kết quả</button>
            </form>
            <div className="journal-filter-bottom">
              <label className="journal-select journal-chip">
                <span>Phân hệ:</span>
                <select value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(0); }}>
                  <option value="ALL">Tất cả</option>
                  {Object.entries(MODULE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <IconChevronDown size={12} />
              </label>
              <label className="journal-select journal-chip">
                <span>Trạng thái:</span>
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
                  <option value="ALL">Tất cả</option>
                  <option value="SUCCESS">Thành công</option>
                  <option value="WARNING">Cảnh báo</option>
                  <option value="FAILED">Thất bại</option>
                </select>
                <IconChevronDown size={12} />
              </label>
              <button className="journal-reset" type="button" onClick={resetFilters}>Đặt lại bộ lọc</button>
            </div>
          </section>

          <section className="journal-activity" aria-label="Lịch sử hoạt động">
            <div className="journal-list-heading">
              <div><h2>Lịch sử hoạt động</h2><p>{totalElements} bản ghi • Sắp xếp theo thời gian mới nhất</p></div>
              <span className="journal-recording"><i />Đang ghi nhận hoạt động</span>
            </div>
            <div className="journal-table-scroll">
              <table>
                <thead><tr><th>Thời gian ↓</th><th>Khách hàng</th><th>Phân hệ</th><th>Hành động</th><th>Trạng thái</th><th>AI</th><th>Chi tiết</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="journal-empty" colSpan="7">Đang tải dữ liệu...</td></tr>
                  ) : logs.length ? logs.map((item) => {
                    const { time, date } = formatDateTime(item.createdAt);
                    const expanded = expandedId === item.id;
                    return (
                      <Fragment key={item.id}>
                        <tr className={item.status === 'FAILED' ? 'journal-failed-row' : ''}>
                          <td><span className="journal-primary">{time}</span><small>{date}</small></td>
                          <td><span className="journal-primary">{item.actorName || 'Khách'}</span><small>{item.actorEmail || '—'}</small></td>
                          <td className="journal-module">{MODULE_LABEL[item.module] || item.module}</td>
                          <td><span className="journal-primary">{item.action}</span><small>{item.details}</small></td>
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
                            <button className="journal-detail-button" type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : item.id)}>
                              {expanded ? 'Ẩn' : 'Xem'}
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="journal-detail-row">
                            <td colSpan="7">
                              <strong>Chi tiết hoạt động</strong>
                              <span>{item.details || 'Không có mô tả thêm.'}</span>
                              {item.aiExplanation && (
                                <div className="journal-ai-box">
                                  <strong><IconSparkles size={13} /> Phân tích của AI</strong>
                                  <p>{item.aiExplanation}</p>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  }) : <tr><td className="journal-empty" colSpan="7">Không tìm thấy hoạt động phù hợp với bộ lọc.</td></tr>}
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
