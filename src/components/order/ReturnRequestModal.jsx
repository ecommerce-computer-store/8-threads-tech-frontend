import { useEffect, useMemo, useState } from "react";
import {
    IconCheck,
    IconMinus,
    IconPhotoPlus,
    IconPlus,
    IconX,
} from "@tabler/icons-react";
import { afterSalesService } from "../../services/afterSalesService";
import { authService } from "../../services/authService";

const REASONS = [
    { value: "DEFECTIVE", label: "Sản phẩm bị lỗi" },
    { value: "WRONG_ITEM", label: "Giao sai sản phẩm" },
    { value: "DAMAGED_IN_SHIPPING", label: "Sản phẩm bị hư hỏng khi vận chuyển" },
    { value: "NOT_AS_DESCRIBED", label: "Sản phẩm không đúng mô tả" },
];

const MAX_IMAGES = 5;

export default function ReturnRequestModal({
    order,
    requestType = "RETURN",
    onClose,
    onSuccess,
}) {
    const isExchange = requestType === "EXCHANGE";

    const products = order?.products || [];

    const [selectedProductId, setSelectedProductId] = useState(
        products[0]?.id ? String(products[0].id) : ""
    );
    const [quantity, setQuantity] = useState(1);
    const [reasonCode, setReasonCode] = useState("DEFECTIVE");
    const [description, setDescription] = useState("");
    const [images, setImages] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [generalError, setGeneralError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [successData, setSuccessData] = useState(null);

    const selectedProduct = products.find(
        (product) => String(product.id) === selectedProductId
    );

    const handleProductChange = (productId) => {
        setSelectedProductId(String(productId));
        setQuantity(1);
        setFieldErrors({});
        setGeneralError("");
    };

    const handleImageChange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);

        setFieldErrors((prev) => ({ ...prev, images: "" }));
        setGeneralError("");

        if (images.length + selectedFiles.length > MAX_IMAGES) {
            setFieldErrors((prev) => ({
                ...prev,
                images: `Chỉ được tải tối đa ${MAX_IMAGES} ảnh.`,
            }));
            e.target.value = "";
            return;
        }

        const invalidFile = selectedFiles.find(
            (file) => !file.type.startsWith("image/")
        );

        if (invalidFile) {
            setFieldErrors((prev) => ({
                ...prev,
                images: "Chỉ chấp nhận tệp hình ảnh.",
            }));
            e.target.value = "";
            return;
        }

        setImages((prev) => [...prev, ...selectedFiles]);
        // Cho phép chọn lại đúng tệp vừa xóa
        e.target.value = "";
    };

    // Ảnh xem trước; thu hồi URL tạm khi danh sách ảnh đổi hoặc đóng modal
    const previews = useMemo(
        () => images.map((file) => URL.createObjectURL(file)),
        [images]
    );

    useEffect(
        () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
        [previews]
    );

    const maxQuantity = Number(selectedProduct?.quantity || 1);

    const changeQuantity = (delta) => {
        setQuantity((prev) =>
            Math.min(maxQuantity, Math.max(1, Number(prev || 1) + delta))
        );
        setFieldErrors((prev) => ({ ...prev, quantity: "" }));
    };

    const validate = () => {
        const errors = {};

        if (!order?.orderCode) {
            setGeneralError("Không tìm thấy mã đơn hàng. Vui lòng tải lại trang.");
            return false;
        }

        if (!selectedProduct || !selectedProduct.id) {
            errors.orderItemId = "Vui lòng chọn sản phẩm cần xử lý.";
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 1 ||
            Number(quantity) > Number(selectedProduct?.quantity || 0)
        ) {
            errors.quantity = "Số lượng không hợp lệ.";
        }

        if (!reasonCode) {
            errors.reasonCode = "Vui lòng chọn lý do.";
        }

        if (!description.trim()) {
            errors.description = "Vui lòng mô tả tình trạng sản phẩm.";
        }

        if (description.trim().length > 2000) {
            errors.description = "Mô tả không được vượt quá 2000 ký tự.";
        }

        if (images.length === 0) {
            errors.images = "Vui lòng tải lên ít nhất một ảnh minh chứng.";
        }

        if (images.length > MAX_IMAGES) {
            errors.images = `Chỉ được tải tối đa ${MAX_IMAGES} ảnh.`;
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (submitting || successData) return;

        setGeneralError("");

        if (!authService.getToken()) {
            window.location.href = "/dang-nhap";
            return;
        }

        if (!validate()) return;

        setSubmitting(true);

        try {
            const payload = {
                orderCode: order.orderCode,
                orderItemId: selectedProduct.id,
                quantity: Number(quantity),
                reasonCode,
                description: description.trim(),
                images,
            };

            const response = isExchange
                ? await afterSalesService.createExchangeRequest(payload)
                : await afterSalesService.createReturnRequest(payload);

            if (!response?.success) {
                throw new Error(
                    response?.message ||
                    `Không thể tạo yêu cầu ${isExchange ? "đổi" : "trả"} hàng.`
                );
            }

            setSuccessData(response.data);
            onSuccess?.(response.data, response.message);
        } catch (error) {
            const status = error?.response?.status;
            const responseData = error?.response?.data;
            const message =
                responseData?.message ||
                error?.message ||
                `Không thể tạo yêu cầu ${isExchange ? "đổi" : "trả"} hàng.`;

            if (status === 401) {
                authService.logout("/dang-nhap");
                return;
            }

            if (
                status === 400 &&
                responseData?.data &&
                typeof responseData.data === "object"
            ) {
                setFieldErrors(responseData.data);
            }

            setGeneralError(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (!order) return null;

    const actionLabel = isExchange ? "đổi hàng" : "trả hàng";
    const titleLabel = isExchange ? "YÊU CẦU ĐỔI HÀNG" : "YÊU CẦU TRẢ HÀNG";

    return (
        <div
            className="review-modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !submitting) {
                    onClose();
                }
            }}
        >
            <section
                className="review-modal return-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="return-modal-title"
            >
                <header className="review-modal-header">
                    <div>
                        <span>{titleLabel}</span>
                        <h2 id="return-modal-title">Đơn #{order.orderCode}</h2>
                    </div>

                    <button
                        type="button"
                        className="review-modal-close"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Đóng"
                    >
                        <IconX size={18} />
                    </button>
                </header>

                {successData ? (
                    <div className="review-modal-body">
                        <div className="return-success" role="status">
                            <span className="return-success-icon">
                                <IconCheck />
                            </span>
                            <h3>Đã gửi yêu cầu {actionLabel}</h3>
                            <p>
                                8Threads sẽ xem xét và phản hồi sớm. Bạn theo dõi tiến độ
                                bằng nút trên đơn hàng này.
                            </p>
                        </div>

                        <div className="return-success-meta">
                            <div>
                                <span>Mã yêu cầu</span>
                                <strong>{successData.requestCode}</strong>
                            </div>
                            <div>
                                <span>Loại</span>
                                <strong>{isExchange ? "Đổi hàng" : "Trả hàng"}</strong>
                            </div>
                            <div>
                                <span>Trạng thái</span>
                                <strong className="is-pending">Chờ cửa hàng duyệt</strong>
                            </div>
                        </div>

                        <footer className="review-modal-footer">
                            <button
                                type="button"
                                className="order-button order-button--primary"
                                onClick={onClose}
                            >
                                ĐÓNG
                            </button>
                        </footer>
                    </div>
                ) : (
                    <form className="review-modal-body" onSubmit={handleSubmit} noValidate>
                        {/* 1. Sản phẩm */}
                        <fieldset className="return-field">
                            <legend>
                                <b>1</b> Sản phẩm cần {actionLabel}
                            </legend>

                            <div className="return-product-list" role="radiogroup">
                                {products.map((product) => {
                                    const checked = String(product.id) === selectedProductId;

                                    return (
                                        <button
                                            key={product.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={checked}
                                            className={`return-product-option ${checked ? "is-selected" : ""}`}
                                            onClick={() => handleProductChange(product.id)}
                                            disabled={submitting}
                                        >
                                            <span className="return-product-thumb">
                                                {product.image ? (
                                                    <img src={product.image} alt="" />
                                                ) : (
                                                    <span>8T</span>
                                                )}
                                            </span>
                                            <span className="return-product-copy">
                                                <strong>{product.name}</strong>
                                                <small>
                                                    {[product.variant, `Đã mua: ${product.quantity}`]
                                                        .filter(Boolean)
                                                        .join(" · ")}
                                                </small>
                                            </span>
                                            <span className="return-radio" aria-hidden="true" />
                                        </button>
                                    );
                                })}
                            </div>

                            {fieldErrors.orderItemId && (
                                <p className="review-field-error">{fieldErrors.orderItemId}</p>
                            )}
                        </fieldset>

                        {/* 2. Số lượng */}
                        <fieldset className="return-field">
                            <legend>
                                <b>2</b> Số lượng
                            </legend>

                            <div className="return-quantity-row">
                                <div className="return-stepper">
                                    <button
                                        type="button"
                                        onClick={() => changeQuantity(-1)}
                                        disabled={submitting || Number(quantity) <= 1}
                                        aria-label="Giảm số lượng"
                                    >
                                        <IconMinus size={14} />
                                    </button>
                                    <input
                                        id="return-quantity"
                                        type="number"
                                        min="1"
                                        max={maxQuantity}
                                        step="1"
                                        value={quantity}
                                        onChange={(e) => {
                                            setQuantity(e.target.value);
                                            setFieldErrors((prev) => ({ ...prev, quantity: "" }));
                                        }}
                                        disabled={submitting}
                                        aria-label={`Số lượng muốn ${actionLabel}`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => changeQuantity(1)}
                                        disabled={submitting || Number(quantity) >= maxQuantity}
                                        aria-label="Tăng số lượng"
                                    >
                                        <IconPlus size={14} />
                                    </button>
                                </div>
                                <span>Tối đa {maxQuantity} sản phẩm</span>
                            </div>

                            {fieldErrors.quantity && (
                                <p className="review-field-error">{fieldErrors.quantity}</p>
                            )}
                        </fieldset>

                        {/* 3. Lý do */}
                        <fieldset className="return-field">
                            <legend>
                                <b>3</b> Lý do {actionLabel}
                            </legend>

                            <div className="review-tag-suggestions" role="radiogroup">
                                {REASONS.map((reason) => (
                                    <button
                                        key={reason.value}
                                        type="button"
                                        role="radio"
                                        aria-checked={reasonCode === reason.value}
                                        className={`review-tag-chip ${reasonCode === reason.value ? "is-selected" : ""}`}
                                        onClick={() => {
                                            setReasonCode(reason.value);
                                            setFieldErrors((prev) => ({ ...prev, reasonCode: "" }));
                                        }}
                                        disabled={submitting}
                                    >
                                        {reasonCode === reason.value && <IconCheck size={12} />}
                                        {reason.label}
                                    </button>
                                ))}
                            </div>

                            {fieldErrors.reasonCode && (
                                <p className="review-field-error">{fieldErrors.reasonCode}</p>
                            )}
                        </fieldset>

                        {/* 4. Mô tả */}
                        <fieldset className="return-field">
                            <legend>
                                <b>4</b> Mô tả tình trạng
                                <span className="return-counter">{description.length}/2000</span>
                            </legend>

                            <textarea
                                id="return-description"
                                className="return-textarea"
                                rows={4}
                                maxLength={2000}
                                placeholder="Ví dụ: phím Enter không nhận sau 2 ngày sử dụng, đã thử cắm cổng USB khác..."
                                value={description}
                                onChange={(e) => {
                                    setDescription(e.target.value);
                                    setFieldErrors((prev) => ({ ...prev, description: "" }));
                                }}
                                disabled={submitting}
                            />

                            {fieldErrors.description && (
                                <p className="review-field-error">{fieldErrors.description}</p>
                            )}
                        </fieldset>

                        {/* 5. Ảnh */}
                        <fieldset className="return-field">
                            <legend>
                                <b>5</b> Ảnh minh chứng
                                <span className="return-counter">
                                    {images.length}/{MAX_IMAGES}
                                </span>
                            </legend>

                            <div className="return-image-grid">
                                {previews.map((url, index) => (
                                    <div className="return-image-thumb" key={url}>
                                        <img src={url} alt={images[index]?.name || ""} />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setImages((prev) => prev.filter((_, i) => i !== index))
                                            }
                                            disabled={submitting}
                                            aria-label={`Xóa ảnh ${images[index]?.name || index + 1}`}
                                        >
                                            <IconX size={12} />
                                        </button>
                                    </div>
                                ))}

                                {images.length < MAX_IMAGES && (
                                    <label
                                        htmlFor="return-images"
                                        className={`return-image-add ${images.length === 0 ? "is-empty" : ""}`}
                                    >
                                        <IconPhotoPlus size={20} />
                                        <span>{images.length === 0 ? "Tải ảnh lên" : "Thêm"}</span>
                                        {images.length === 0 && (
                                            <small>Chụp rõ lỗi, tem và hộp sản phẩm</small>
                                        )}
                                    </label>
                                )}
                            </div>

                            <input
                                id="return-images"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageChange}
                                disabled={submitting}
                                hidden
                            />

                            {fieldErrors.images && (
                                <p className="review-field-error">{fieldErrors.images}</p>
                            )}
                        </fieldset>

                        {generalError && (
                            <div className="review-error-banner" role="alert">
                                {generalError}
                            </div>
                        )}

                        <footer className="review-modal-footer">
                            <button
                                type="button"
                                className="order-button order-button--secondary"
                                onClick={onClose}
                                disabled={submitting}
                            >
                                HỦY
                            </button>

                            <button
                                type="submit"
                                className="order-button order-button--primary"
                                disabled={submitting}
                            >
                                {submitting ? "ĐANG GỬI..." : "GỬI YÊU CẦU"}
                            </button>
                        </footer>
                    </form>
                )}
            </section>
        </div>
    );
}
