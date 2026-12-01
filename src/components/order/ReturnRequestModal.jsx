import { useState } from "react";
import { IconX, IconUpload, IconCheck } from "@tabler/icons-react";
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
    onClose,
    onSuccess,
}) {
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

    const handleProductChange = (e) => {
        setSelectedProductId(e.target.value);
        setQuantity(1);
        setFieldErrors({});
        setGeneralError("");
    };

    const handleImageChange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);

        setFieldErrors((prev) => ({ ...prev, images: "" }));
        setGeneralError("");

        if (selectedFiles.length > MAX_IMAGES) {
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

        setImages(selectedFiles);
    };

    const validate = () => {
        const errors = {};

        if (!order?.orderCode) {
            setGeneralError("Không tìm thấy mã đơn hàng. Vui lòng tải lại trang.");
            return false;
        }

        if (!selectedProduct || !selectedProduct.id) {
            errors.orderItemId = "Vui lòng chọn sản phẩm cần trả.";
        }

        if (
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 1 ||
            Number(quantity) > Number(selectedProduct?.quantity || 0)
        ) {
            errors.quantity = "Số lượng trả không hợp lệ.";
        }

        if (!reasonCode) {
            errors.reasonCode = "Vui lòng chọn lý do trả hàng.";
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
            const response = await afterSalesService.createReturnRequest({
                orderCode: order.orderCode,
                orderItemId: selectedProduct.id,
                quantity: Number(quantity),
                reasonCode,
                description: description.trim(),
                images,
            });

            if (!response?.success) {
                throw new Error(response?.message || "Không thể tạo yêu cầu trả hàng.");
            }

            setSuccessData(response.data);
            onSuccess?.(response.data, response.message);
        } catch (error) {
            const status = error?.response?.status;
            const responseData = error?.response?.data;
            const message =
                responseData?.message ||
                error?.message ||
                "Không thể tạo yêu cầu trả hàng.";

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

    return (
        <div
            className="review-modal-backdrop"
            onMouseDown={(e) => {
                if (
                    e.target === e.currentTarget &&
                    !submitting
                ) {
                    onClose();
                }
            }}
        >
            <section
                className="review-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="return-modal-title"
            >
                <header className="review-modal-header">
                    <div>
                        <span>YÊU CẦU TRẢ HÀNG</span>
                        <h2 id="return-modal-title">
                            Đơn #{order.orderCode}
                        </h2>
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
                        <div className="review-success-banner" role="status">
                            <IconCheck size={24} />
                            <strong>Tạo yêu cầu trả hàng thành công!</strong>
                        </div>

                        <div className="review-product">
                            <div>
                                <strong>Mã yêu cầu</strong>
                                <span>{successData.requestCode}</span>
                            </div>
                        </div>

                        <div className="review-product">
                            <div>
                                <strong>Trạng thái</strong>
                                <span>{successData.status || "PENDING"}</span>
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
                    <form
                        className="review-modal-body"
                        onSubmit={handleSubmit}
                    >
                        <div className="review-field-group">
                            <label htmlFor="return-product">
                                Sản phẩm cần trả *
                            </label>

                            <select
                                id="return-product"
                                className="review-comment"
                                value={selectedProductId}
                                onChange={handleProductChange}
                                disabled={submitting}
                            >
                                {products.map((product) => (
                                    <option
                                        key={product.id}
                                        value={product.id}
                                    >
                                        {product.name} (Đã mua: {product.quantity})
                                    </option>
                                ))}
                            </select>

                            {fieldErrors.orderItemId && (
                                <p className="review-field-error">
                                    {fieldErrors.orderItemId}
                                </p>
                            )}
                        </div>

                        {selectedProduct && (
                            <div className="review-product">
                                <div className="review-product-image">
                                    <img
                                        src={selectedProduct.image}
                                        alt={selectedProduct.name}
                                    />
                                </div>

                                <div>
                                    <strong>{selectedProduct.name}</strong>
                                    {selectedProduct.variant && (
                                        <span>{selectedProduct.variant}</span>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="review-field-group">
                            <label htmlFor="return-quantity">
                                Số lượng muốn trả *
                            </label>

                            <input
                                id="return-quantity"
                                className="review-comment"
                                type="number"
                                min="1"
                                max={selectedProduct?.quantity || 1}
                                value={quantity}
                                onChange={(e) => {
                                    setQuantity(e.target.value);
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        quantity: "",
                                    }));
                                }}
                                disabled={submitting}
                            />

                            {fieldErrors.quantity && (
                                <p className="review-field-error">
                                    {fieldErrors.quantity}
                                </p>
                            )}
                        </div>

                        <div className="review-field-group">
                            <label htmlFor="return-reason">
                                Lý do trả hàng *
                            </label>

                            <select
                                id="return-reason"
                                className="review-comment"
                                value={reasonCode}
                                onChange={(e) => setReasonCode(e.target.value)}
                                disabled={submitting}
                            >
                                {REASONS.map((reason) => (
                                    <option
                                        key={reason.value}
                                        value={reason.value}
                                    >
                                        {reason.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="review-field-group">
                            <div className="review-field-head">
                                <label htmlFor="return-description">
                                    Mô tả tình trạng sản phẩm *
                                </label>
                                <span>{description.length}/2000</span>
                            </div>

                            <textarea
                                id="return-description"
                                className="review-comment"
                                rows={4}
                                maxLength={2000}
                                placeholder="Mô tả chi tiết lỗi hoặc vấn đề của sản phẩm..."
                                value={description}
                                onChange={(e) => {
                                    setDescription(e.target.value);
                                    setFieldErrors((prev) => ({
                                        ...prev,
                                        description: "",
                                    }));
                                }}
                                disabled={submitting}
                            />

                            {fieldErrors.description && (
                                <p className="review-field-error">
                                    {fieldErrors.description}
                                </p>
                            )}
                        </div>

                        <div className="review-field-group">
                            <label htmlFor="return-images">
                                Ảnh minh chứng * (tối đa {MAX_IMAGES} ảnh)
                            </label>

                            <label
                                htmlFor="return-images"
                                className="order-button order-button--secondary"
                            >
                                <IconUpload size={16} />
                                CHỌN ẢNH
                            </label>

                            <input
                                id="return-images"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageChange}
                                disabled={submitting}
                                style={{ display: "none" }}
                            />

                            {images.length > 0 && (
                                <div className="review-selected-tags">
                                    {images.map((image, index) => (
                                        <span
                                            className="review-selected-tag"
                                            key={`${image.name}-${index}`}
                                        >
                                            {image.name}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setImages((prev) =>
                                                        prev.filter((_, i) => i !== index)
                                                    )
                                                }
                                                disabled={submitting}
                                                aria-label={`Xóa ảnh ${image.name}`}
                                            >
                                                <IconX size={12} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {fieldErrors.images && (
                                <p className="review-field-error">
                                    {fieldErrors.images}
                                </p>
                            )}
                        </div>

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
                                ĐÓNG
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