import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    IconAdjustments, IconAlertCircle, IconChevronDown, IconChevronLeft, IconChevronRight,
    IconClockHour3, IconEye, IconFilter, IconLoader2, IconPackageImport, IconRefresh,
    IconReceipt2, IconX,
} from "@tabler/icons-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import { adminAfterSalesService } from "../../services/adminAfterSalesService";
import "./AdminOrderManagement.css";
import "./AdminAfterSalesManagement.css";

/* ─────────────────────────── Hằng số (khớp AfterSalesConstants ở BE) ─────────────────────────── */

const STATUS_LABELS = {
    PENDING: "Chờ duyệt",
    APPROVED: "Đã chấp nhận",
    REJECTED: "Đã từ chối",
    WAITING_RETURN: "Chờ gửi hàng",
    RECEIVED: "Đã nhận hàng",
    INSPECTING: "Đang kiểm tra",
    WAITING_REFUND_APPROVAL: "Chờ duyệt hoàn tiền",
    REFUND_REJECTED: "Từ chối hoàn tiền",
    COMPLETED: "Hoàn tất",
    CANCELLED: "Đã hủy",
};

const STATUS_CLASS = {
    PENDING: "pending",
    APPROVED: "success",
    REJECTED: "danger",
    WAITING_RETURN: "pending",
    RECEIVED: "info",
    INSPECTING: "info",
    WAITING_REFUND_APPROVAL: "pending",
    REFUND_REJECTED: "danger",
    COMPLETED: "success",
    CANCELLED: "danger",
};

const TYPE_LABELS = { RETURN: "Trả hàng", EXCHANGE: "Đổi hàng", WARRANTY: "Bảo hành" };

const REASON_LABELS = {
    DEFECTIVE: "Sản phẩm bị lỗi",
    WRONG_ITEM: "Giao sai sản phẩm",
    DAMAGED_IN_SHIPPING: "Hư hỏng khi vận chuyển",
    NOT_AS_DESCRIBED: "Không đúng mô tả",
};

/** Tab trạng thái, giống trang Đơn hàng */
const STATUS_TABS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ duyệt" },
    { key: "APPROVED", label: "Đã chấp nhận" },
    { key: "WAITING_RETURN", label: "Chờ gửi hàng" },
    { key: "RECEIVED", label: "Đã nhận hàng" },
    { key: "INSPECTING", label: "Đang kiểm tra" },
    { key: "WAITING_REFUND_APPROVAL", label: "Chờ hoàn tiền" },
    { key: "COMPLETED", label: "Hoàn tất" },
    { key: "CLOSED", label: "Từ chối / Hủy" }, // gộp REJECTED, REFUND_REJECTED, CANCELLED
];

const CLOSED_STATUSES = ["REJECTED", "REFUND_REJECTED", "CANCELLED"];
const TERMINAL_STATUSES = [...CLOSED_STATUSES, "COMPLETED", "WAITING_RETURN"];

const PAGE_SIZE = 10;

/* ─────────────────────────── Hàm phụ ─────────────────────────── */

const fmtDatetime = (iso) => {
    if (!iso) return { date: "—", time: "" };
    const d = new Date(iso);
    return {
        date: d.toLocaleDateString("vi-VN"),
        time: d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    };
};

const formatDateTime = (iso) => {
    const { date, time } = fmtDatetime(iso);
    return time ? `${date} · ${time}` : date;
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Đã xảy ra lỗi. Vui lòng thử lại.";

/** Bỏ dấu tiếng Việt để tìm "nguyen" ra "Nguyễn" */
const normalize = (s) =>
    String(s ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();

const matchTab = (status, tab) =>
    tab === "all" ? true : tab === "CLOSED" ? CLOSED_STATUSES.includes(status) : status === tab;

function StatusBadge({ status }) {
    return (
        <span className={`om-badge ${STATUS_CLASS[status] || "pending"}`}>
            <i />
            {STATUS_LABELS[status] || status || "Không xác định"}
        </span>
    );
}

function InfoRow({ label, value }) {
    return (
        <div className="om-info-row">
            <span>{label}</span>
            <strong>{value || "—"}</strong>
        </div>
    );
}

/* ─────────────────────────── Trang chính ─────────────────────────── */

export default function AdminAfterSalesManagement() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState("");

    // Lọc / tìm kiếm / sắp xếp / phân trang (làm ở FE vì API trả cả danh sách)
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [sort, setSort] = useState("newest");
    const [pageNumber, setPageNumber] = useState(0);
    const debounceRef = useRef(null);

    // Chi tiết + thao tác
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");

    const [adminNote, setAdminNote] = useState("");
    const [rejectReason, setRejectReason] = useState("");
    const [returnTrackingCode, setReturnTrackingCode] = useState("");
    const [inspectionNote, setInspectionNote] = useState("");

    /* ── tải danh sách: lấy tất cả 1 lần, lọc ở FE ── */
    const loadRequests = useCallback(async () => {
        try {
            setLoading(true);
            setFetchError("");
            const data = await adminAfterSalesService.getReturns({ status: "all" });
            setRequests(Array.isArray(data) ? data : []);
        } catch (err) {
            setFetchError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    /* ── tìm kiếm có debounce 300ms giống trang Đơn hàng ── */
    useEffect(() => {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => setDebouncedQuery(query), query ? 300 : 0);
        return () => clearTimeout(debounceRef.current);
    }, [query]);

    /* đổi bộ lọc thì về trang 1 */
    useEffect(() => {
        setPageNumber(0);
    }, [debouncedQuery, activeTab, sort]);

    /* ── số lượng theo tab (sau khi lọc loại + từ khóa, trước khi lọc tab) ── */
    const baseFiltered = useMemo(() => {
        const q = normalize(debouncedQuery.trim());

        return requests.filter((r) => {
            if (!q) return true;

            return [
                r.requestCode,
                r.orderCode,
                r.productName,
                r.customerName,
                r.customerEmail,
                r.customerPhone,
            ].some((field) => normalize(field).includes(q));
        });
    }, [requests, debouncedQuery]);

    const tabCounts = useMemo(
        () => Object.fromEntries(STATUS_TABS.map((t) => [t.key, baseFiltered.filter((r) => matchTab(r.status, t.key)).length])),
        [baseFiltered]
    );

    const filtered = useMemo(() => {
        const list = baseFiltered.filter((r) => matchTab(r.status, activeTab));
        const time = (r) => new Date(r.createdAt || 0).getTime();
        return [...list].sort((a, b) => (sort === "oldest" ? time(a) - time(b) : time(b) - time(a)));
    }, [baseFiltered, activeTab, sort]);

    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
    const pageItems = filtered.slice(pageNumber * PAGE_SIZE, (pageNumber + 1) * PAGE_SIZE);

    const pageButtons = () => {
        const all = Array.from({ length: totalPages }, (_, p) => p);
        if (totalPages <= 7) return all;
        const visible = new Set([0, totalPages - 1, pageNumber - 1, pageNumber, pageNumber + 1].filter((p) => p >= 0 && p < totalPages));
        return [...visible].sort((a, b) => a - b);
    };

    /* ── thẻ thống kê (trên toàn bộ dữ liệu, không theo bộ lọc) ── */
    const stats = useMemo(() => {
        const count = (statuses) => requests.filter((r) => statuses.includes(r.status)).length;
        return [
            { label: "Tổng yêu cầu", value: requests.length, note: "Tất cả loại", Icon: IconReceipt2 },
            { label: "Chờ duyệt", value: count(["PENDING"]), note: "Cần xử lý sớm", Icon: IconClockHour3, alert: true },
            { label: "Đang xử lý", value: count(["APPROVED", "WAITING_RETURN", "RECEIVED", "INSPECTING"]), note: "Chờ hàng về / đang kiểm tra", Icon: IconPackageImport },
            { label: "Chờ hoàn tiền", value: count(["WAITING_REFUND_APPROVAL"]), note: "Chờ quản lý quyết định", Icon: IconRefresh },
        ];
    }, [requests]);

    /* ── chi tiết ── */
    const resetActionForms = () => {
        setAdminNote("");
        setRejectReason("");
        setReturnTrackingCode("");
        setInspectionNote("");
        setActionError("");
    };

    const openDetail = async (request) => {
        try {
            setDetailLoading(true);
            resetActionForms();
            setSelectedRequest(request);
            const detail = await adminAfterSalesService.getReturnDetail(request.id);
            setSelectedRequest(detail || request);
        } catch (err) {
            setActionError(getErrorMessage(err));
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetail = () => {
        if (submitting) return;
        setSelectedRequest(null);
        resetActionForms();
    };

    const executeAction = async (action, successMessage) => {
        if (!selectedRequest || submitting) return;
        try {
            setSubmitting(true);
            setActionError("");
            await action();
            setNotice(successMessage);
            resetActionForms();
            const [detail] = await Promise.all([
                adminAfterSalesService.getReturnDetail(selectedRequest.id),
                loadRequests(),
            ]);
            setSelectedRequest(detail);
        } catch (err) {
            setActionError(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const handleApprove = () =>
        executeAction(() => adminAfterSalesService.approveReturn(selectedRequest.id, adminNote), "Đã chấp nhận yêu cầu.");

    const handleReject = () => {
        if (!rejectReason.trim()) {
            setActionError("Vui lòng nhập lý do từ chối.");
            return;
        }
        executeAction(() => adminAfterSalesService.rejectReturn(selectedRequest.id, rejectReason), "Đã từ chối yêu cầu.");
    };

    const handleReceive = () =>
        executeAction(
            () => adminAfterSalesService.receiveReturn(selectedRequest.id, { returnTrackingCode, adminNote }),
            "Đã xác nhận nhận hàng."
        );

    const handleInspect = () =>
        executeAction(() => adminAfterSalesService.inspectReturn(selectedRequest.id, inspectionNote), "Đã bắt đầu kiểm tra sản phẩm.");

    const handleCompleteInspection = () => {
        if (!inspectionNote.trim()) {
            setActionError("Vui lòng nhập kết luận kiểm tra sản phẩm.");
            return;
        }
        executeAction(
            () => adminAfterSalesService.completeInspection(selectedRequest.id, inspectionNote),
            "Đã hoàn tất kiểm tra. Yêu cầu đang chờ quản lý quyết định hoàn tiền."
        );
    };

    /* ─────────────────────────── Giao diện ─────────────────────────── */

    return (
        <div className="om-dashboard asm-page">
            <AdminSidebar active="after-sales" />
            <main className="om-main">
                <header className="om-topbar">
                    <span>8ThreadTech</span>
                    <span className="om-slash">/</span>
                    <strong>Hậu mãi</strong>
                </header>

                <div className="om-content">
                    {/* Tổng quan */}
                    <section className="om-overview">
                        <div className="om-title-row">
                            <div>
                                <h1>Quản lý đổi trả & bảo hành</h1>
                                <p className="asm-subtitle">Tiếp nhận và xử lý yêu cầu trả hàng, đổi hàng, bảo hành của khách hàng.</p>
                            </div>
                            <button className="om-button" onClick={loadRequests} disabled={loading}>
                                {loading ? <IconLoader2 size={16} className="om-spin" /> : <IconRefresh size={16} />}
                                Làm mới
                            </button>
                        </div>

                        <div className="om-stats">
                            {stats.map(({ label, value, note, Icon, alert }) => (
                                <article className="om-stat" key={label}>
                                    <div className="om-stat-label"><span>{label}</span><Icon size={17} stroke={1.5} /></div>
                                    <strong>{loading ? "—" : value}</strong>
                                    <small className={alert && value > 0 ? "alert" : ""}>{note}</small>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* Bảng */}
                    <section className="om-table-panel" aria-label="Danh sách yêu cầu hậu mãi">
                        {/* Tab trạng thái */}
                        <div className="om-tabs" role="tablist" aria-label="Lọc theo trạng thái">
                            {STATUS_TABS.map(({ key, label }) => (
                                <button
                                    key={key}
                                    role="tab"
                                    aria-selected={activeTab === key}
                                    className={activeTab === key ? "selected" : ""}
                                    onClick={() => setActiveTab(key)}
                                >
                                    {label}
                                    {tabCounts[key] > 0 && <span>{tabCounts[key]}</span>}
                                </button>
                            ))}
                        </div>

                        {/* Tìm kiếm + bộ lọc */}
                        <div className="om-filters">
                            <label className="om-search">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                                </svg>
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Tìm mã yêu cầu, mã đơn, sản phẩm, tên/email/SĐT khách..."
                                    aria-label="Tìm yêu cầu"
                                />
                                {query && (
                                    <button className="asm-clear" onClick={() => setQuery("")} aria-label="Xóa tìm kiếm">
                                        <IconX size={14} />
                                    </button>
                                )}
                            </label>

                            <label>
                                <span className="sr-only">Sắp xếp</span>
                                <IconAdjustments size={15} />
                                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                                    <option value="newest">Mới nhất</option>
                                    <option value="oldest">Cũ nhất</option>
                                </select>
                                <IconChevronDown size={14} />
                            </label>
                        </div>

                        {fetchError && (
                            <div className="om-fetch-error">
                                <IconAlertCircle size={16} />
                                <span>{fetchError}</span>
                                <button onClick={loadRequests}>Thử lại</button>
                            </div>
                        )}

                        <div className="om-table-scroll">
                            <table className="om-table">
                                <thead>
                                    <tr>
                                        <th>Mã yêu cầu</th>
                                        <th>Sản phẩm</th>
                                        <th>Khách hàng</th>
                                        <th>Loại</th>
                                        <th>Lý do</th>
                                        <th>Trạng thái</th>
                                        <th>Ngày tạo</th>
                                        <th className="align-right">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading && (
                                        <tr>
                                            <td colSpan="8" className="om-empty">
                                                <IconLoader2 size={20} className="om-spin" style={{ marginRight: "0.5rem" }} />
                                                Đang tải...
                                            </td>
                                        </tr>
                                    )}
                                    {!loading && pageItems.length === 0 && !fetchError && (
                                        <tr>
                                            <td colSpan="8" className="om-empty">Không tìm thấy yêu cầu phù hợp.</td>
                                        </tr>
                                    )}
                                    {!loading && pageItems.map((r) => {
                                        const { date, time } = fmtDatetime(r.createdAt);
                                        return (
                                            <tr key={r.id}>
                                                <td>
                                                    <div className="om-order-cell">
                                                        <strong>{r.requestCode}</strong>
                                                        <small>Đơn: {r.orderCode}</small>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="om-order-cell">
                                                        <strong>{r.productName || "—"}</strong>
                                                        <small>Số lượng: {r.quantity}</small>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="om-customer-cell">
                                                        <span>{r.customerName || "—"}</span>
                                                        <small>{r.customerEmail || r.customerPhone || "—"}</small>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={`asm-type asm-type--${String(r.type || "").toLowerCase()}`}>
                                                        {TYPE_LABELS[r.type] || r.type || "—"}
                                                    </span>
                                                </td>
                                                <td>{REASON_LABELS[r.reasonCode] || r.reasonCode}</td>
                                                <td><StatusBadge status={r.status} /></td>
                                                <td>
                                                    <div className="om-date-cell">
                                                        <span>{date}</span>
                                                        <small>{time}</small>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="om-row-actions">
                                                        <button
                                                            className="om-icon-button"
                                                            aria-label={`Xem yêu cầu ${r.requestCode}`}
                                                            onClick={() => openDetail(r)}
                                                        >
                                                            <IconEye size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Phân trang */}
                        <div className="om-pagination">
                            <span>
                                {totalElements > 0
                                    ? `Hiển thị ${pageNumber * PAGE_SIZE + 1}–${Math.min((pageNumber + 1) * PAGE_SIZE, totalElements)} trong ${totalElements} yêu cầu`
                                    : "0 yêu cầu"}
                            </span>
                            <div>
                                <button aria-label="Trang trước" disabled={pageNumber === 0} onClick={() => setPageNumber(pageNumber - 1)}>
                                    <IconChevronLeft size={15} />
                                </button>
                                {pageButtons().map((p, i, arr) => (
                                    <Fragment key={p}>
                                        {i > 0 && arr[i] - arr[i - 1] > 1 && <button disabled className="om-ellipsis">…</button>}
                                        <button
                                            onClick={() => setPageNumber(p)}
                                            className={p === pageNumber ? "current" : ""}
                                            aria-current={p === pageNumber ? "page" : undefined}
                                        >
                                            {p + 1}
                                        </button>
                                    </Fragment>
                                ))}
                                <button
                                    disabled={pageNumber >= totalPages - 1}
                                    onClick={() => setPageNumber(pageNumber + 1)}
                                    className="om-next"
                                    aria-label="Trang sau"
                                >
                                    Trang sau <IconChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    </section>

                    <p className="om-updated">Dữ liệu trực tiếp từ API · Múi giờ Việt Nam (GMT+7)</p>
                </div>
            </main>

            {/* ─────────────── Dialog chi tiết ─────────────── */}
            {selectedRequest && (
                <div className="om-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDetail(); }}>
                    <section className="om-dialog" role="dialog" aria-modal="true" aria-labelledby="asm-dialog-title">
                        <div className="om-dialog-heading">
                            <div className="om-dialog-id">
                                <span>{TYPE_LABELS[selectedRequest.type] || "Yêu cầu"}</span>
                                <h2 id="asm-dialog-title">{selectedRequest.requestCode}</h2>
                            </div>
                            <div className="om-dialog-head-right">
                                <div className="om-dialog-statuses">
                                    <StatusBadge status={selectedRequest.status} />
                                </div>
                                <button className="om-icon-button" onClick={closeDetail} disabled={submitting} aria-label="Đóng">
                                    <IconX size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="om-dialog-meta">
                            <span>Đơn hàng: {selectedRequest.orderCode}</span>
                            <span className="om-dot" />
                            <span>{formatDateTime(selectedRequest.createdAt)}</span>
                        </div>

                        {detailLoading ? (
                            <div className="om-dialog-loading">
                                <IconLoader2 size={28} className="om-spin" />
                                <span>Đang tải...</span>
                            </div>
                        ) : (
                            <>
                                <div className="om-dialog-body">
                                    {actionError && (
                                        <div className="om-inline-error">
                                            <IconAlertCircle size={14} />
                                            <span>{actionError}</span>
                                        </div>
                                    )}

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Thông tin yêu cầu</p>
                                        <div className="om-info-rows">
                                            <InfoRow label="Loại" value={TYPE_LABELS[selectedRequest.type] || selectedRequest.type} />
                                            <InfoRow label="Sản phẩm" value={selectedRequest.productName} />
                                            <InfoRow label="Số lượng" value={selectedRequest.quantity} />
                                            <InfoRow label="Lý do" value={REASON_LABELS[selectedRequest.reasonCode] || selectedRequest.reasonCode} />
                                        </div>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Mô tả của khách hàng</p>
                                        <p className="asm-description">{selectedRequest.description || "Không có mô tả."}</p>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Khách hàng</p>
                                        <div className="om-info-rows">
                                            <InfoRow label="Họ tên" value={selectedRequest.customerName} />
                                            <InfoRow label="Email" value={selectedRequest.customerEmail} />
                                            <InfoRow label="Số điện thoại" value={selectedRequest.customerPhone} />
                                        </div>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Ảnh minh chứng</p>
                                        {selectedRequest.imageUrls?.length > 0 ? (
                                            <div className="asm-evidence">
                                                {selectedRequest.imageUrls.map((url, index) => (
                                                    <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">
                                                        <img src={url} alt={`Ảnh minh chứng ${index + 1}`} />
                                                    </a>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="om-empty-inline">Không có ảnh minh chứng.</p>
                                        )}
                                    </div>

                                    {(selectedRequest.rejectReason || selectedRequest.adminNote) && (
                                        <div className="om-dialog-section">
                                            <p className="om-section-label">Ghi chú xử lý</p>
                                            <div className="om-info-rows">
                                                {selectedRequest.rejectReason && <InfoRow label="Lý do từ chối" value={selectedRequest.rejectReason} />}
                                                {selectedRequest.adminNote && <InfoRow label="Ghi chú ADMIN" value={selectedRequest.adminNote} />}
                                            </div>
                                        </div>
                                    )}

                                    {/* Thao tác theo trạng thái */}
                                    <div className="om-status-panel">
                                        <p className="om-section-label">Thao tác xử lý</p>

                                        {selectedRequest.status === "PENDING" && (
                                            <div className="after-sales-action-form">
                                                <label htmlFor="asm-note">Ghi chú ADMIN (không bắt buộc)</label>
                                                <textarea id="asm-note" className="om-textarea" rows={3} value={adminNote}
                                                    onChange={(e) => setAdminNote(e.target.value)} placeholder="Nhập ghi chú nếu cần..." />
                                                <div className="om-status-actions">
                                                    <button className="om-button" onClick={handleApprove} disabled={submitting}>
                                                        {submitting && <IconLoader2 size={14} className="om-spin" />}Chấp nhận yêu cầu
                                                    </button>
                                                </div>

                                                <label htmlFor="asm-reject">Lý do từ chối</label>
                                                <textarea id="asm-reject" className="om-textarea" rows={3} value={rejectReason}
                                                    onChange={(e) => setRejectReason(e.target.value)} placeholder="Nhập lý do từ chối..." />
                                                <div className="om-status-actions">
                                                    <button className="om-button om-button--danger" onClick={handleReject} disabled={submitting || !rejectReason.trim()}>
                                                        Từ chối yêu cầu
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "APPROVED" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">Chỉ xác nhận khi cửa hàng thực tế đã nhận được sản phẩm khách gửi về.</p>
                                                <label htmlFor="asm-tracking">Mã vận đơn khách gửi về (nếu có)</label>
                                                <input id="asm-tracking" className="om-textarea asm-input" value={returnTrackingCode}
                                                    onChange={(e) => setReturnTrackingCode(e.target.value)} placeholder="Nhập mã vận đơn..." />
                                                <label htmlFor="asm-receive-note">Ghi chú tiếp nhận (không bắt buộc)</label>
                                                <textarea id="asm-receive-note" className="om-textarea" rows={3} value={adminNote}
                                                    onChange={(e) => setAdminNote(e.target.value)} placeholder="Tình trạng kiện hàng khi tiếp nhận..." />
                                                <div className="om-status-actions">
                                                    <button className="om-button" onClick={handleReceive} disabled={submitting}>
                                                        {submitting && <IconLoader2 size={14} className="om-spin" />}Xác nhận đã nhận hàng
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "RECEIVED" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">Cửa hàng đã nhận hàng. Bắt đầu kiểm tra sản phẩm.</p>
                                                <label htmlFor="asm-inspect">Ghi chú kiểm tra ban đầu (không bắt buộc)</label>
                                                <textarea id="asm-inspect" className="om-textarea" rows={3} value={inspectionNote}
                                                    onChange={(e) => setInspectionNote(e.target.value)} placeholder="Nhập ghi chú kiểm tra ban đầu..." />
                                                <div className="om-status-actions">
                                                    <button className="om-button" onClick={handleInspect} disabled={submitting}>
                                                        {submitting && <IconLoader2 size={14} className="om-spin" />}Bắt đầu kiểm tra
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "INSPECTING" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">Nhập kết luận kiểm tra. Sau đó yêu cầu chuyển sang chờ quản lý quyết định hoàn tiền.</p>
                                                <label htmlFor="asm-conclusion">Kết luận kiểm tra</label>
                                                <textarea id="asm-conclusion" className="om-textarea" rows={4} value={inspectionNote}
                                                    onChange={(e) => setInspectionNote(e.target.value)} placeholder="Nhập kết quả kiểm tra sản phẩm..." />
                                                <div className="om-status-actions">
                                                    <button className="om-button" onClick={handleCompleteInspection} disabled={submitting || !inspectionNote.trim()}>
                                                        {submitting && <IconLoader2 size={14} className="om-spin" />}Hoàn tất kiểm tra
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "WAITING_REFUND_APPROVAL" && (
                                            <div className="asm-waiting">
                                                <strong>Đang chờ quản lý quyết định hoàn tiền</strong>
                                                <p>Kết quả kiểm tra đã được gửi đến quản lý qua Telegram. ADMIN không quyết định hoàn tiền tại trang này.</p>
                                            </div>
                                        )}

                                        {TERMINAL_STATUSES.includes(selectedRequest.status) && (
                                            <p className="om-status-terminal">Không có thao tác ADMIN khả dụng ở trạng thái này.</p>
                                        )}
                                    </div>
                                </div>

                                <div className="om-dialog-actions">
                                    <button className="om-button" onClick={closeDetail} disabled={submitting}>Đóng</button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}

            {/* Toast giống trang Đơn hàng */}
            {notice && (
                <div className="om-toast" role="status">
                    {notice}
                    <button onClick={() => setNotice("")} aria-label="Đóng thông báo"><IconX size={15} /></button>
                </div>
            )}
        </div>
    );
}
