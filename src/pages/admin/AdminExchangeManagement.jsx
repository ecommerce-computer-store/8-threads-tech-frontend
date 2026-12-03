import {
    Fragment,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    IconAlertCircle,
    IconAdjustments,
    IconChevronDown,
    IconChevronLeft,
    IconChevronRight,
    IconClockHour3,
    IconEye,
    IconLoader2,
    IconPackageImport,
    IconRefresh,
    IconReceipt2,
    IconX,
} from "@tabler/icons-react";

import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import { adminAfterSalesExchangeService } from "../../services/adminAfterSalesExchangeService";
import { productService } from "../../services/productService";

import "./AdminOrderManagement.css";
import "./AdminAfterSalesManagement.css";

const STATUS_LABELS = {
    PENDING: "Chờ duyệt",
    APPROVED: "Đã chấp nhận",
    REJECTED: "Đã từ chối",
    WAITING_RETURN: "Chờ gửi hàng",
    RECEIVED: "Đã nhận hàng",
    INSPECTING: "Đang kiểm tra",
    WAITING_EXCHANGE: "Chờ đổi hàng",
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
    WAITING_EXCHANGE: "pending",
    COMPLETED: "success",
    CANCELLED: "danger",
};

const STATUS_TABS = [
    { key: "all", label: "Tất cả" },
    { key: "PENDING", label: "Chờ duyệt" },
    { key: "APPROVED", label: "Đã chấp nhận" },
    { key: "WAITING_RETURN", label: "Chờ gửi hàng" },
    { key: "RECEIVED", label: "Đã nhận hàng" },
    { key: "INSPECTING", label: "Đang kiểm tra" },
    { key: "WAITING_EXCHANGE", label: "Chờ đổi hàng" },
    { key: "COMPLETED", label: "Hoàn tất" },
    { key: "CLOSED", label: "Từ chối / Hủy" },
];

const CLOSED_STATUSES = ["REJECTED", "CANCELLED"];
const PAGE_SIZE = 10;

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")} ₫`;

const formatDateTime = (iso) => {
    if (!iso) return "—";

    return new Date(iso).toLocaleString("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
    });
};

const getErrorMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Đã xảy ra lỗi. Vui lòng thử lại.";

const normalize = (value) =>
    String(value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();

const matchTab = (status, tab) =>
    tab === "all"
        ? true
        : tab === "CLOSED"
            ? CLOSED_STATUSES.includes(status)
            : status === tab;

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
            <strong>{value ?? "—"}</strong>
        </div>
    );
}

export default function AdminExchangeManagement() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState("");

    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [activeTab, setActiveTab] = useState("all");
    const [sort, setSort] = useState("newest");
    const [pageNumber, setPageNumber] = useState(0);

    const debounceRef = useRef(null);

    const [selectedRequest, setSelectedRequest] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");

    const [adminNote, setAdminNote] = useState("");
    const [rejectReason, setRejectReason] = useState("");
    const [returnTrackingCode, setReturnTrackingCode] = useState("");
    const [inspectionNote, setInspectionNote] = useState("");
    const [acceptedQuantity, setAcceptedQuantity] = useState(1);
    const [outboundTrackingCode, setOutboundTrackingCode] = useState("");

    const [pricePreview, setPricePreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    // Tìm kiếm và chọn sản phẩm đổi
    const [productKeyword, setProductKeyword] = useState("");
    const [products, setProducts] = useState([]);
    const [productLoading, setProductLoading] = useState(false);
    const [productSearchError, setProductSearchError] = useState("");

    const [selectedProductId, setSelectedProductId] = useState("");
    const [selectedProductName, setSelectedProductName] = useState("");

    const [variants, setVariants] = useState([]);
    const [variantLoading, setVariantLoading] = useState(false);
    const [selectedTargetVariantId, setSelectedTargetVariantId] = useState("");

    useEffect(() => {
        setPricePreview(null);
        setPreviewError("");
    }, [selectedRequest?.id, acceptedQuantity]);

    const handleSearchProducts = async () => {
        try {
            setProductLoading(true);
            setProductSearchError("");
            setProducts([]);

            const result = await productService.getProducts({
                search: productKeyword.trim(),
                pageNumber: 0,
                pageSize: 20,
            });

            if (!result.isLive) {
                setProductSearchError(
                    result.error || "Không thể tải danh sách sản phẩm."
                );
                return;
            }

            setProducts(result.products || []);

            if (!result.products?.length) {
                setProductSearchError("Không tìm thấy sản phẩm phù hợp.");
            }
        } catch (error) {
            setProductSearchError(getErrorMessage(error));
        } finally {
            setProductLoading(false);
        }
    };

    const handleSelectProduct = async (product) => {
        try {
            setVariantLoading(true);
            setProductSearchError("");

            setSelectedProductId(String(product.numericId));
            setSelectedProductName(product.name);

            // Xóa lựa chọn và kết quả xem trước cũ
            setSelectedTargetVariantId("");
            setVariants([]);
            setPricePreview(null);
            setPreviewError("");

            const detail = await productService.getProductById(
                product.numericId
            );

            if (!detail) {
                throw new Error("Không thể tải chi tiết sản phẩm.");
            }

            const productVariants = Array.isArray(detail.variants)
                ? detail.variants
                : [];

            setVariants(productVariants);

            if (productVariants.length === 0) {
                setProductSearchError(
                    "Sản phẩm này chưa có biến thể."
                );
            }
        } catch (error) {
            setProductSearchError(getErrorMessage(error));
        } finally {
            setVariantLoading(false);
        }
    };

    const handlePreviewExchangePrice = async () => {
        try {
            const quantity = Number(acceptedQuantity);

            if (!selectedTargetVariantId) {
                setPreviewError("Vui lòng chọn biến thể sản phẩm mới.");
                return;
            }

            if (
                !Number.isInteger(quantity) ||
                quantity <= 0 ||
                quantity > Number(selectedRequest.quantity)
            ) {
                setPreviewError("Số lượng được chấp nhận không hợp lệ.");
                return;
            }

            setPreviewLoading(true);
            setPreviewError("");
            setPricePreview(null);

            const result =
                await adminAfterSalesExchangeService.previewExchangePrice(
                    selectedRequest.id,
                    quantity,
                    Number(selectedTargetVariantId)
                );

            setPricePreview(result);
        } catch (error) {
            console.error("Preview exchange price error:", error);

            setPreviewError(getErrorMessage(error));
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleSelectTargetVariant = (variantId) => {
        setSelectedTargetVariantId(String(variantId));

        // Giá xem trước cũ không còn hợp lệ
        setPricePreview(null);
        setPreviewError("");
    };

    // Tải danh sách EXCHANGE
    const loadRequests = useCallback(async () => {
        try {
            setLoading(true);
            setFetchError("");

            const data =
                await adminAfterSalesExchangeService.getExchanges({
                    status: "all",
                });

            setRequests(Array.isArray(data) ? data : []);
        } catch (error) {
            setFetchError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    // Debounce tìm kiếm
    useEffect(() => {
        clearTimeout(debounceRef.current);

        debounceRef.current = setTimeout(
            () => setDebouncedQuery(query),
            query ? 300 : 0
        );

        return () => clearTimeout(debounceRef.current);
    }, [query]);

    useEffect(() => {
        setPageNumber(0);
    }, [debouncedQuery, activeTab, sort]);

    const baseFiltered = useMemo(() => {
        const q = normalize(debouncedQuery.trim());

        return requests.filter((request) => {
            if (!q) return true;

            return [
                request.requestCode,
                request.orderCode,
                request.productName,
                request.customerName,
                request.customerEmail,
                request.customerPhone,
                request.targetVariantName,
                request.targetVariantSku,
            ].some((field) => normalize(field).includes(q));
        });
    }, [requests, debouncedQuery]);

    const tabCounts = useMemo(
        () =>
            Object.fromEntries(
                STATUS_TABS.map((tab) => [
                    tab.key,
                    baseFiltered.filter((request) =>
                        matchTab(request.status, tab.key)
                    ).length,
                ])
            ),
        [baseFiltered]
    );

    const filtered = useMemo(() => {
        const list = baseFiltered.filter((request) =>
            matchTab(request.status, activeTab)
        );

        const getTime = (request) =>
            new Date(request.createdAt || 0).getTime();

        return [...list].sort((a, b) =>
            sort === "oldest"
                ? getTime(a) - getTime(b)
                : getTime(b) - getTime(a)
        );
    }, [baseFiltered, activeTab, sort]);

    const totalElements = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

    const pageItems = filtered.slice(
        pageNumber * PAGE_SIZE,
        (pageNumber + 1) * PAGE_SIZE
    );

    const pageButtons = () => {
        const all = Array.from({ length: totalPages }, (_, index) => index);

        if (totalPages <= 7) return all;

        const visible = new Set([
            0,
            totalPages - 1,
            pageNumber - 1,
            pageNumber,
            pageNumber + 1,
        ].filter((page) => page >= 0 && page < totalPages));

        return [...visible].sort((a, b) => a - b);
    };

    const stats = useMemo(() => {
        const count = (statuses) =>
            requests.filter((request) =>
                statuses.includes(request.status)
            ).length;

        return [
            {
                label: "Tổng yêu cầu đổi hàng",
                value: requests.length,
                note: "Tất cả yêu cầu",
                Icon: IconReceipt2,
            },
            {
                label: "Chờ duyệt",
                value: count(["PENDING"]),
                note: "Cần xử lý sớm",
                Icon: IconClockHour3,
                alert: true,
            },
            {
                label: "Đang xử lý",
                value: count([
                    "APPROVED",
                    "WAITING_RETURN",
                    "RECEIVED",
                    "INSPECTING",
                ]),
                note: "Chờ hàng về / kiểm tra",
                Icon: IconPackageImport,
            },
            {
                label: "Chờ đổi hàng",
                value: count(["WAITING_EXCHANGE"]),
                note: "Chờ thanh toán hoặc giao hàng",
                Icon: IconRefresh,
            },
        ];
    }, [requests]);

    const resetActionForms = () => {
        setAdminNote("");
        setRejectReason("");
        setReturnTrackingCode("");
        setInspectionNote("");
        setAcceptedQuantity(1);
        setOutboundTrackingCode("");
        setActionError("");
    };

    const openDetail = async (request) => {
        try {
            setDetailLoading(true);
            resetActionForms();
            setSelectedRequest(request);

            const detail =
                await adminAfterSalesExchangeService.getExchangeDetail(
                    request.id
                );

            setSelectedRequest(detail || request);

            if (detail?.quantity) {
                setAcceptedQuantity(detail.quantity);
            }
        } catch (error) {
            setActionError(getErrorMessage(error));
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
                adminAfterSalesExchangeService.getExchangeDetail(
                    selectedRequest.id
                ),
                loadRequests(),
            ]);

            setSelectedRequest(detail || null);
        } catch (error) {
            setActionError(getErrorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    const handleApprove = () =>
        executeAction(
            () =>
                adminAfterSalesExchangeService.approveExchange(
                    selectedRequest.id,
                    adminNote
                ),
            "Đã chấp nhận yêu cầu đổi hàng."
        );

    const handleReject = () => {
        if (!rejectReason.trim()) {
            setActionError("Vui lòng nhập lý do từ chối.");
            return;
        }

        executeAction(
            () =>
                adminAfterSalesExchangeService.rejectExchange(
                    selectedRequest.id,
                    rejectReason
                ),
            "Đã từ chối yêu cầu đổi hàng."
        );
    };

    const handleReceive = () =>
        executeAction(
            () =>
                adminAfterSalesExchangeService.receiveExchange(
                    selectedRequest.id,
                    { returnTrackingCode, adminNote }
                ),
            "Đã xác nhận nhận sản phẩm khách gửi về."
        );

    const handleInspect = () =>
        executeAction(
            () =>
                adminAfterSalesExchangeService.inspectExchange(
                    selectedRequest.id,
                    inspectionNote
                ),
            "Đã bắt đầu kiểm tra sản phẩm."
        );

    const handleCompleteInspection = () => {
        const quantity = Number(acceptedQuantity);
        const targetVariantId = Number(selectedTargetVariantId);

        if (!Number.isInteger(quantity) || quantity < 1) {
            setActionError("Số lượng được chấp nhận phải lớn hơn 0.");
            return;
        }

        if (quantity > Number(selectedRequest.quantity || 0)) {
            setActionError(
                "Số lượng được chấp nhận không được vượt quá số lượng yêu cầu."
            );
            return;
        }

        if (!inspectionNote.trim()) {
            setActionError("Vui lòng nhập kết luận kiểm tra.");
            return;
        }

        if (!Number.isInteger(targetVariantId) || targetVariantId <= 0) {
            setActionError("Vui lòng chọn biến thể sản phẩm mới.");
            return;
        }

        if (!pricePreview) {
            setActionError("Vui lòng xem trước giá đổi trước khi hoàn tất kiểm tra.");
            return;
        }

        executeAction(
            () =>
                adminAfterSalesExchangeService.completeExchangeInspection(
                    selectedRequest.id,
                    {
                        inspectionNote: inspectionNote.trim(),
                        acceptedQuantity: quantity,
                        targetVariantId: targetVariantId,
                    }
                ),
            "Đã hoàn tất kiểm tra và tính tiền chênh lệch đổi hàng."
        );
    };

    const handleConfirmPayment = () =>
        executeAction(
            () =>
                adminAfterSalesExchangeService.confirmExchangePayment(
                    selectedRequest.id
                ),
            "Đã xác nhận khách hàng thanh toán tiền chênh lệch."
        );

    const handleComplete = () => {
        if (!outboundTrackingCode.trim()) {
            setActionError("Vui lòng nhập mã vận đơn giao sản phẩm mới.");
            return;
        }

        executeAction(
            () =>
                adminAfterSalesExchangeService.completeExchange(
                    selectedRequest.id,
                    // Service tự bọc thành { outboundTrackingCode }: chỉ truyền chuỗi
                    outboundTrackingCode.trim()
                ),
            "Đã hoàn tất yêu cầu đổi hàng."
        );
    };

    const paymentStatus = selectedRequest?.paymentStatus;
    const priceDifference = Number(
        selectedRequest?.priceDifference ?? 0
    );

    const isPaymentCompleted = selectedRequest
        ? priceDifference <= 0
            ? paymentStatus === "NOT_REQUIRED"
            : paymentStatus === "PAID"
        : false;

    const canCompleteExchange =
        selectedRequest?.status === "WAITING_EXCHANGE" &&
        isPaymentCompleted;

    return (
        <div className="om-dashboard asm-page">
            <AdminSidebar active="exchanges" />

            <main className="om-main">
                <header className="om-topbar">
                    <span>8ThreadTech</span>
                    <span className="om-slash">/</span>
                    <strong>Quản lý đổi hàng</strong>
                </header>

                <div className="om-content">
                    <section className="om-overview">
                        <div className="om-title-row">
                            <div>
                                <h1>Quản lý yêu cầu đổi hàng</h1>
                                <p className="asm-subtitle">
                                    Tiếp nhận, kiểm tra, xác nhận thanh toán và giao sản phẩm đổi
                                    cho khách hàng.
                                </p>
                            </div>

                            <button
                                className="om-button"
                                onClick={loadRequests}
                                disabled={loading}
                            >
                                {loading ? (
                                    <IconLoader2 size={16} className="om-spin" />
                                ) : (
                                    <IconRefresh size={16} />
                                )}
                                Làm mới
                            </button>
                        </div>

                        <div className="om-stats">
                            {stats.map(({ label, value, note, Icon, alert }) => (
                                <article className="om-stat" key={label}>
                                    <div className="om-stat-label">
                                        <span>{label}</span>
                                        <Icon size={17} stroke={1.5} />
                                    </div>
                                    <strong>{loading ? "—" : value}</strong>
                                    <small className={alert && value > 0 ? "alert" : ""}>
                                        {note}
                                    </small>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section
                        className="om-table-panel"
                        aria-label="Danh sách yêu cầu đổi hàng"
                    >
                        <div className="om-tabs" role="tablist">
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

                        <div className="om-filters">
                            <label className="om-search">
                                <input
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Tìm mã yêu cầu, mã đơn, sản phẩm, khách hàng..."
                                    aria-label="Tìm yêu cầu đổi hàng"
                                />

                                {query && (
                                    <button
                                        className="asm-clear"
                                        onClick={() => setQuery("")}
                                        aria-label="Xóa tìm kiếm"
                                    >
                                        <IconX size={14} />
                                    </button>
                                )}
                            </label>

                            <label>
                                <IconAdjustments size={15} />
                                <select
                                    value={sort}
                                    onChange={(event) => setSort(event.target.value)}
                                >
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
                                        <th>Sản phẩm đổi</th>
                                        <th>Trạng thái</th>
                                        <th>Ngày tạo</th>
                                        <th className="align-right">Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading && (
                                        <tr>
                                            <td colSpan="7" className="om-empty">
                                                <IconLoader2
                                                    size={20}
                                                    className="om-spin"
                                                    style={{ marginRight: "0.5rem" }}
                                                />
                                                Đang tải...
                                            </td>
                                        </tr>
                                    )}

                                    {!loading && pageItems.length === 0 && !fetchError && (
                                        <tr>
                                            <td colSpan="7" className="om-empty">
                                                Không tìm thấy yêu cầu đổi hàng.
                                            </td>
                                        </tr>
                                    )}

                                    {!loading &&
                                        pageItems.map((request) => (
                                            <tr key={request.id}>
                                                <td>
                                                    <div className="om-order-cell">
                                                        <strong>{request.requestCode}</strong>
                                                        <small>Đơn: {request.orderCode}</small>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="om-order-cell">
                                                        <strong>{request.productName || "—"}</strong>
                                                        <small>Số lượng: {request.quantity}</small>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="om-customer-cell">
                                                        <span>{request.customerName || "—"}</span>
                                                        <small>
                                                            {request.customerEmail ||
                                                                request.customerPhone ||
                                                                "—"}
                                                        </small>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="om-order-cell">
                                                        <strong>
                                                            {request.targetVariantName || "—"}
                                                        </strong>
                                                        <small>{request.targetVariantSku || "—"}</small>
                                                    </div>
                                                </td>

                                                <td>
                                                    <StatusBadge status={request.status} />
                                                </td>

                                                <td>
                                                    <div className="om-date-cell">
                                                        <span>{formatDateTime(request.createdAt)}</span>
                                                    </div>
                                                </td>

                                                <td>
                                                    <div className="om-row-actions">
                                                        <button
                                                            className="om-icon-button"
                                                            aria-label={`Xem ${request.requestCode}`}
                                                            onClick={() => openDetail(request)}
                                                        >
                                                            <IconEye size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="om-pagination">
                            <span>
                                {totalElements > 0
                                    ? `Hiển thị ${pageNumber * PAGE_SIZE + 1}–${Math.min(
                                        (pageNumber + 1) * PAGE_SIZE,
                                        totalElements
                                    )} trong ${totalElements} yêu cầu`
                                    : "0 yêu cầu"}
                            </span>

                            <div>
                                <button
                                    aria-label="Trang trước"
                                    disabled={pageNumber === 0}
                                    onClick={() => setPageNumber(pageNumber - 1)}
                                >
                                    <IconChevronLeft size={15} />
                                </button>

                                {pageButtons().map((page, index, pages) => (
                                    <Fragment key={page}>
                                        {index > 0 && page - pages[index - 1] > 1 && (
                                            <button disabled className="om-ellipsis">
                                                …
                                            </button>
                                        )}

                                        <button
                                            onClick={() => setPageNumber(page)}
                                            className={page === pageNumber ? "current" : ""}
                                            aria-current={page === pageNumber ? "page" : undefined}
                                        >
                                            {page + 1}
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

                    <p className="om-updated">
                        Dữ liệu trực tiếp từ API · Múi giờ Việt Nam (GMT+7)
                    </p>
                </div>
            </main>

            {selectedRequest && (
                <div
                    className="om-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeDetail();
                    }}
                >
                    <section
                        className="om-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="exchange-dialog-title"
                    >
                        <div className="om-dialog-heading">
                            <div className="om-dialog-id">
                                <span>Yêu cầu đổi hàng</span>
                                <h2 id="exchange-dialog-title">
                                    {selectedRequest.requestCode}
                                </h2>
                            </div>

                            <div className="om-dialog-head-right">
                                <div className="om-dialog-statuses">
                                    <StatusBadge status={selectedRequest.status} />
                                </div>

                                <button
                                    className="om-icon-button"
                                    onClick={closeDetail}
                                    disabled={submitting}
                                    aria-label="Đóng"
                                >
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
                                            <InfoRow
                                                label="Sản phẩm khách gửi"
                                                value={selectedRequest.productName}
                                            />
                                            <InfoRow
                                                label="Số lượng yêu cầu"
                                                value={selectedRequest.quantity}
                                            />
                                            <InfoRow
                                                label="Lý do"
                                                value={selectedRequest.reasonCode}
                                            />
                                            <InfoRow
                                                label="Mô tả"
                                                value={selectedRequest.description}
                                            />
                                        </div>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Sản phẩm khách muốn đổi</p>
                                        <div className="om-info-rows">
                                            <InfoRow
                                                label="Tên biến thể"
                                                value={selectedRequest.targetVariantName}
                                            />
                                            <InfoRow
                                                label="SKU"
                                                value={selectedRequest.targetVariantSku}
                                            />
                                            <InfoRow
                                                label="ID biến thể"
                                                value={selectedRequest.targetVariantId}
                                            />
                                        </div>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Khách hàng</p>
                                        <div className="om-info-rows">
                                            <InfoRow
                                                label="Họ tên"
                                                value={selectedRequest.customerName}
                                            />
                                            <InfoRow
                                                label="Email"
                                                value={selectedRequest.customerEmail}
                                            />
                                            <InfoRow
                                                label="Số điện thoại"
                                                value={selectedRequest.customerPhone}
                                            />
                                        </div>
                                    </div>

                                    <div className="om-dialog-section">
                                        <p className="om-section-label">Ảnh minh chứng</p>

                                        {selectedRequest.imageUrls?.length > 0 ? (
                                            <div className="asm-evidence">
                                                {selectedRequest.imageUrls.map((url, index) => (
                                                    <a
                                                        key={`${url}-${index}`}
                                                        href={url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        <img
                                                            src={url}
                                                            alt={`Ảnh minh chứng ${index + 1}`}
                                                        />
                                                    </a>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="om-empty-inline">
                                                Không có ảnh minh chứng.
                                            </p>
                                        )}
                                    </div>

                                    {selectedRequest.status === "WAITING_EXCHANGE" && (
                                        <div className="om-dialog-section">
                                            <p className="om-section-label">
                                                Chi tiết tiền chênh lệch
                                            </p>

                                            <div className="om-info-rows">
                                                <InfoRow
                                                    label="Tiền sản phẩm cũ"
                                                    value={formatMoney(selectedRequest.oldProductAmount)}
                                                />
                                                <InfoRow
                                                    label="Voucher phân bổ"
                                                    value={formatMoney(selectedRequest.oldVoucherDiscount)}
                                                />
                                                <InfoRow
                                                    label="Giá trị thực tế sản phẩm cũ"
                                                    value={formatMoney(selectedRequest.oldNetAmount)}
                                                />
                                                <InfoRow
                                                    label="Giá sản phẩm mới"
                                                    value={formatMoney(selectedRequest.newProductAmount)}
                                                />
                                                <InfoRow
                                                    label="Phí vận chuyển"
                                                    value={formatMoney(selectedRequest.shippingFee)}
                                                />
                                                <InfoRow
                                                    label="Khách cần thanh toán thêm"
                                                    value={formatMoney(selectedRequest.priceDifference)}
                                                />
                                                <InfoRow
                                                    label="Trạng thái thanh toán"
                                                    value={selectedRequest.paymentStatus}
                                                />
                                                <InfoRow
                                                    label="Thời điểm xác nhận"
                                                    value={formatDateTime(
                                                        selectedRequest.paymentConfirmedAt
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {selectedRequest.outboundTrackingCode && (
                                        <div className="om-dialog-section">
                                            <p className="om-section-label">Vận chuyển sản phẩm mới</p>
                                            <InfoRow
                                                label="Mã vận đơn"
                                                value={selectedRequest.outboundTrackingCode}
                                            />
                                        </div>
                                    )}

                                    <div className="om-status-panel">
                                        <p className="om-section-label">Thao tác xử lý</p>

                                        {selectedRequest.status === "PENDING" && (
                                            <div className="after-sales-action-form">
                                                <label htmlFor="exchange-admin-note">
                                                    Ghi chú ADMIN (không bắt buộc)
                                                </label>
                                                <textarea
                                                    id="exchange-admin-note"
                                                    className="om-textarea"
                                                    rows={3}
                                                    value={adminNote}
                                                    onChange={(event) =>
                                                        setAdminNote(event.target.value)
                                                    }
                                                    placeholder="Nhập ghi chú..."
                                                />

                                                <div className="om-status-actions">
                                                    <button
                                                        className="om-button"
                                                        onClick={handleApprove}
                                                        disabled={submitting}
                                                    >
                                                        Chấp nhận yêu cầu
                                                    </button>
                                                </div>

                                                <label htmlFor="exchange-reject-reason">
                                                    Lý do từ chối
                                                </label>
                                                <textarea
                                                    id="exchange-reject-reason"
                                                    className="om-textarea"
                                                    rows={3}
                                                    value={rejectReason}
                                                    onChange={(event) =>
                                                        setRejectReason(event.target.value)
                                                    }
                                                    placeholder="Nhập lý do từ chối..."
                                                />

                                                <div className="om-status-actions">
                                                    <button
                                                        className="om-button om-button--danger"
                                                        onClick={handleReject}
                                                        disabled={submitting || !rejectReason.trim()}
                                                    >
                                                        Từ chối yêu cầu
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "APPROVED" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">
                                                    Chỉ xác nhận khi cửa hàng thực tế đã nhận được sản
                                                    phẩm khách gửi về.
                                                </p>

                                                <label htmlFor="exchange-return-tracking">
                                                    Mã vận đơn khách gửi về
                                                </label>
                                                <input
                                                    id="exchange-return-tracking"
                                                    className="om-textarea asm-input"
                                                    value={returnTrackingCode}
                                                    onChange={(event) =>
                                                        setReturnTrackingCode(event.target.value)
                                                    }
                                                    placeholder="Nhập mã vận đơn..."
                                                />

                                                <label htmlFor="exchange-receive-note">
                                                    Ghi chú tiếp nhận
                                                </label>
                                                <textarea
                                                    id="exchange-receive-note"
                                                    className="om-textarea"
                                                    rows={3}
                                                    value={adminNote}
                                                    onChange={(event) =>
                                                        setAdminNote(event.target.value)
                                                    }
                                                    placeholder="Tình trạng kiện hàng..."
                                                />

                                                <div className="om-status-actions">
                                                    <button
                                                        className="om-button"
                                                        onClick={handleReceive}
                                                        disabled={submitting}
                                                    >
                                                        Xác nhận đã nhận hàng
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "RECEIVED" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">
                                                    Cửa hàng đã nhận hàng. Bắt đầu kiểm tra sản phẩm.
                                                </p>

                                                <label htmlFor="exchange-inspect-note">
                                                    Ghi chú kiểm tra ban đầu
                                                </label>
                                                <textarea
                                                    id="exchange-inspect-note"
                                                    className="om-textarea"
                                                    rows={3}
                                                    value={inspectionNote}
                                                    onChange={(event) =>
                                                        setInspectionNote(event.target.value)
                                                    }
                                                    placeholder="Nhập ghi chú kiểm tra..."
                                                />

                                                <div className="om-status-actions">
                                                    <button
                                                        className="om-button"
                                                        onClick={handleInspect}
                                                        disabled={submitting}
                                                    >
                                                        Bắt đầu kiểm tra
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "INSPECTING" && (
                                            <div className="after-sales-action-form">
                                                <p className="om-status-terminal">
                                                    Kiểm tra tình trạng sản phẩm và nhập số lượng thực
                                                    tế được chấp nhận để đổi.
                                                </p>

                                                <label htmlFor="exchange-accepted-quantity">
                                                    Số lượng được chấp nhận
                                                </label>

                                                {/* SẢN PHẨM KHÁCH ĐỀ XUẤT BAN ĐẦU */}
                                                <div className="om-dialog-section">
                                                    <p className="om-section-label">
                                                        Sản phẩm khách đề xuất ban đầu
                                                    </p>

                                                    <div className="om-info-rows">
                                                        <InfoRow
                                                            label="Tên biến thể"
                                                            value={selectedRequest.targetVariantName}
                                                        />
                                                        <InfoRow
                                                            label="SKU"
                                                            value={selectedRequest.targetVariantSku}
                                                        />
                                                    </div>
                                                </div>

                                                {/* TÌM KIẾM SẢN PHẨM MỚI */}
                                                <label htmlFor="exchange-product-search">
                                                    Tìm sản phẩm thay thế
                                                </label>

                                                <div className="om-status-actions">
                                                    <input
                                                        id="exchange-product-search"
                                                        className="om-textarea asm-input"
                                                        value={productKeyword}
                                                        onChange={(event) =>
                                                            setProductKeyword(event.target.value)
                                                        }
                                                        onKeyDown={(event) => {
                                                            if (event.key === "Enter") {
                                                                event.preventDefault();
                                                                handleSearchProducts();
                                                            }
                                                        }}
                                                        placeholder="Nhập tên sản phẩm..."
                                                    />

                                                    <button
                                                        type="button"
                                                        className="om-button"
                                                        onClick={handleSearchProducts}
                                                        disabled={productLoading}
                                                    >
                                                        {productLoading ? (
                                                            <IconLoader2 size={16} className="om-spin" />
                                                        ) : (
                                                            "Tìm kiếm"
                                                        )}
                                                    </button>
                                                </div>

                                                {productSearchError && (
                                                    <div className="om-inline-error">
                                                        <IconAlertCircle size={14} />
                                                        <span>{productSearchError}</span>
                                                    </div>
                                                )}

                                                {/* DANH SÁCH SẢN PHẨM */}
                                                {products.length > 0 && (
                                                    <div className="om-dialog-section">
                                                        <p className="om-section-label">
                                                            Kết quả tìm kiếm sản phẩm
                                                        </p>

                                                        <div className="om-info-rows">
                                                            {products.map((product) => (
                                                                <button
                                                                    type="button"
                                                                    key={product.numericId}
                                                                    className="om-button"
                                                                    style={{
                                                                        justifyContent: "space-between",
                                                                        width: "100%",
                                                                        marginBottom: "8px",
                                                                        background:
                                                                            String(product.numericId) === selectedProductId
                                                                                ? "#e8f5e9"
                                                                                : undefined,
                                                                        color:
                                                                            String(product.numericId) === selectedProductId
                                                                                ? "#166534"
                                                                                : undefined,
                                                                    }}
                                                                    onClick={() => handleSelectProduct(product)}
                                                                    disabled={variantLoading}
                                                                >
                                                                    <span>{product.name}</span>

                                                                    {String(product.numericId) === selectedProductId
                                                                        ? "Đã chọn"
                                                                        : "Chọn"}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* SẢN PHẨM ĐANG CHỌN */}
                                                {selectedProductId && (
                                                    <>
                                                        <div className="om-dialog-section">
                                                            <p className="om-section-label">
                                                                Sản phẩm thay thế đã chọn
                                                            </p>

                                                            <InfoRow
                                                                label="Tên sản phẩm"
                                                                value={selectedProductName}
                                                            />
                                                        </div>

                                                        <label htmlFor="exchange-target-variant">
                                                            Chọn biến thể sản phẩm mới
                                                        </label>

                                                        {variantLoading ? (
                                                            <p className="om-status-terminal">
                                                                <IconLoader2
                                                                    size={16}
                                                                    className="om-spin"
                                                                />
                                                                {" "}Đang tải biến thể...
                                                            </p>
                                                        ) : (
                                                            <select
                                                                id="exchange-target-variant"
                                                                className="om-textarea asm-input"
                                                                value={selectedTargetVariantId}
                                                                onChange={(event) =>
                                                                    handleSelectTargetVariant(event.target.value)
                                                                }
                                                            >
                                                                <option value="">
                                                                    -- Chọn biến thể --
                                                                </option>

                                                                {variants.map((variant) => (
                                                                    <option
                                                                        key={variant.id}
                                                                        value={variant.id}
                                                                    >
                                                                        {[
                                                                            variant.name,
                                                                            variant.sku,
                                                                            variant.price != null
                                                                                ? formatMoney(variant.price)
                                                                                : null,
                                                                        ]
                                                                            .filter(Boolean)
                                                                            .join(" - ")}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        )}
                                                    </>
                                                )}

                                                <input
                                                    id="exchange-accepted-quantity"
                                                    className="om-textarea asm-input"
                                                    type="number"
                                                    min="1"
                                                    max={selectedRequest.quantity}
                                                    value={acceptedQuantity}
                                                    onChange={(event) => {
                                                        setAcceptedQuantity(event.target.value);
                                                        setPricePreview(null);
                                                        setPreviewError("");
                                                    }}
                                                />

                                                {/* NÚT XEM TRƯỚC GIÁ */}
                                                <div className="om-status-actions">
                                                    <button
                                                        type="button"
                                                        className="om-button"
                                                        onClick={handlePreviewExchangePrice}
                                                        disabled={previewLoading || !acceptedQuantity}
                                                    >
                                                        {previewLoading ? (
                                                            <>
                                                                <IconLoader2 size={16} className="om-spin" />
                                                                Đang tính giá...
                                                            </>
                                                        ) : (
                                                            "Xem trước giá đổi"
                                                        )}
                                                    </button>
                                                </div>

                                                {/* LỖI XEM TRƯỚC */}
                                                {previewError && (
                                                    <div className="om-inline-error">
                                                        <IconAlertCircle size={14} />
                                                        <span>{previewError}</span>
                                                    </div>
                                                )}

                                                {/* KẾT QUẢ XEM TRƯỚC */}
                                                {pricePreview && (
                                                    <div className="om-dialog-section">
                                                        <p className="om-section-label">
                                                            Kết quả xem trước giá đổi hàng
                                                        </p>

                                                        <div className="om-info-rows">
                                                            <InfoRow
                                                                label="Sản phẩm đổi"
                                                                value={pricePreview.targetVariantName}
                                                            />

                                                            <InfoRow
                                                                label="SKU"
                                                                value={pricePreview.targetVariantSku
                                                                    || "—"}
                                                            />

                                                            <InfoRow
                                                                label="Số lượng chấp nhận"
                                                                value={pricePreview.acceptedQuantity}
                                                            />

                                                            <InfoRow
                                                                label="Đơn giá sản phẩm cũ"
                                                                value={formatMoney(pricePreview.oldUnitPrice)}
                                                            />

                                                            <InfoRow
                                                                label="Tổng tiền sản phẩm cũ"
                                                                value={formatMoney(pricePreview.oldProductAmount)}
                                                            />

                                                            <InfoRow
                                                                label="Voucher phân bổ"
                                                                value={`-${formatMoney(pricePreview.oldVoucherDiscount)}`}
                                                            />

                                                            <InfoRow
                                                                label="Giá trị thực tế sản phẩm cũ"
                                                                value={formatMoney(pricePreview.oldNetAmount)}
                                                            />

                                                            <InfoRow
                                                                label="Đơn giá sản phẩm mới"
                                                                value={formatMoney(pricePreview.newUnitPrice)}
                                                            />

                                                            <InfoRow
                                                                label="Tổng tiền sản phẩm mới"
                                                                value={formatMoney(pricePreview.newProductAmount)}
                                                            />

                                                            <InfoRow
                                                                label="Phí vận chuyển"
                                                                value={formatMoney(pricePreview.shippingFee)}
                                                            />

                                                            <InfoRow
                                                                label="Tồn kho hiện tại"
                                                                value={pricePreview.availableStock}
                                                            />

                                                            <InfoRow
                                                                label="Trạng thái biến thể"
                                                                value={pricePreview.targetVariantStatus}
                                                            />
                                                        </div>

                                                        <div className="asm-waiting">
                                                            <strong>
                                                                Khách cần thanh toán thêm
                                                            </strong>

                                                            <p>
                                                                <strong>
                                                                    {formatMoney(pricePreview.priceDifference)}
                                                                </strong>
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* KẾT LUẬN KIỂM TRA */}
                                                <label htmlFor="exchange-inspection-conclusion">
                                                    Kết luận kiểm tra
                                                </label>

                                                <textarea
                                                    id="exchange-inspection-conclusion"
                                                    className="om-textarea"
                                                    rows={4}
                                                    value={inspectionNote}
                                                    onChange={(event) =>
                                                        setInspectionNote(event.target.value)
                                                    }
                                                    placeholder="Nhập kết luận kiểm tra sản phẩm..."
                                                />

                                                {/* HOÀN TẤT KIỂM TRA */}
                                                <div className="om-status-actions">
                                                    <button
                                                        className="om-button"
                                                        onClick={handleCompleteInspection}
                                                        disabled={
                                                            submitting ||
                                                            !inspectionNote.trim() ||
                                                            !acceptedQuantity
                                                        }
                                                    >
                                                        Hoàn tất kiểm tra
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedRequest.status === "WAITING_EXCHANGE" && (
                                            <div className="after-sales-action-form">
                                                {priceDifference > 0 &&
                                                    paymentStatus !== "CONFIRMED" &&
                                                    paymentStatus !== "PAID" ? (
                                                    <>
                                                        <div className="asm-waiting">
                                                            <strong>Đang chờ khách thanh toán</strong>
                                                            <p>
                                                                Khách cần thanh toán thêm{" "}
                                                                <strong>
                                                                    {formatMoney(priceDifference)}
                                                                </strong>
                                                                . Chỉ xác nhận sau khi đã kiểm tra giao dịch
                                                                Zalo thực tế.
                                                            </p>
                                                        </div>

                                                        <div className="om-status-actions">
                                                            <button
                                                                className="om-button"
                                                                onClick={handleConfirmPayment}
                                                                disabled={submitting}
                                                            >
                                                                Xác nhận đã nhận thanh toán
                                                            </button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="asm-waiting">
                                                            <strong>Đã đủ điều kiện giao sản phẩm mới</strong>
                                                            <p>
                                                                {priceDifference <= 0
                                                                    ? "Không phát sinh tiền khách cần thanh toán thêm."
                                                                    : "Đã xác nhận khách thanh toán tiền chênh lệch."}
                                                                {" "}Nhập mã vận đơn sau khi bàn giao sản phẩm
                                                                cho đơn vị vận chuyển.
                                                            </p>
                                                        </div>

                                                        <label htmlFor="exchange-outbound-tracking">
                                                            Mã vận đơn giao sản phẩm mới
                                                        </label>
                                                        <input
                                                            id="exchange-outbound-tracking"
                                                            className="om-textarea asm-input"
                                                            value={outboundTrackingCode}
                                                            onChange={(event) =>
                                                                setOutboundTrackingCode(event.target.value)
                                                            }
                                                            placeholder="Nhập mã vận đơn..."
                                                        />

                                                        <div className="om-status-actions">
                                                            <button
                                                                className="om-button"
                                                                onClick={handleComplete}
                                                                disabled={
                                                                    submitting ||
                                                                    !outboundTrackingCode.trim()
                                                                }
                                                            >
                                                                Hoàn tất đổi hàng
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        )}

                                        {["REJECTED", "CANCELLED", "COMPLETED"].includes(
                                            selectedRequest.status
                                        ) && (
                                                <p className="om-status-terminal">
                                                    Không có thao tác ADMIN khả dụng ở trạng thái này.
                                                </p>
                                            )}
                                    </div>
                                </div>

                                <div className="om-dialog-actions">
                                    <button
                                        className="om-button"
                                        onClick={closeDetail}
                                        disabled={submitting}
                                    >
                                        Đóng
                                    </button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}

            {notice && (
                <div className="om-toast" role="status">
                    {notice}
                    <button
                        onClick={() => setNotice("")}
                        aria-label="Đóng thông báo"
                    >
                        <IconX size={15} />
                    </button>
                </div>
            )}
        </div>
    );
}
