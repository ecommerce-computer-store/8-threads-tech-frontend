import { IconRefresh, IconShieldCheck } from "@tabler/icons-react";

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString("vi-VN") : "");

/**
 * Dòng thông tin hậu mãi dưới mỗi sản phẩm của đơn đã giao.
 * Bước 2 chỉ HIỂN THỊ hạn; nút gửi yêu cầu (onRequest) nối ở bước 3.
 */
export default function AfterSalesItemInfo({ eligibility, onRequest }) {
  if (!eligibility) return null;

  const {
    canExchange,
    canExchangeChangeOfMind,
    exchangeDeadline,
    changeOfMindDeadline,
    exchangeBlockedReason,
    remainingExchangeQuantity,
    canWarranty,
    warrantyUntil,
    warrantyBlockedReason,
  } = eligibility;

  return (
    <div className="after-sales-info">
      <div className={`after-sales-line ${canExchange ? "" : "is-off"}`}>
        <IconRefresh size={13} />
        {canExchange ? (
          <span>
            Đổi hàng đến {formatDate(exchangeDeadline)}
            {canExchangeChangeOfMind && ` · đổi màu/switch theo ý thích đến ${formatDate(changeOfMindDeadline)}`}
            {remainingExchangeQuantity > 0 && ` · còn ${remainingExchangeQuantity} sản phẩm`}
          </span>
        ) : (
          <span>{exchangeBlockedReason}</span>
        )}
        {canExchange && onRequest && (
          <button type="button" className="after-sales-link" onClick={() => onRequest("EXCHANGE")}>
            Đổi hàng
          </button>
        )}
      </div>

      <div className={`after-sales-line ${canWarranty ? "" : "is-off"}`}>
        <IconShieldCheck size={13} />
        {canWarranty ? (
          <span>Bảo hành đến {formatDate(warrantyUntil)}</span>
        ) : (
          <span>
            {warrantyBlockedReason}
            {warrantyUntil && ` (${formatDate(warrantyUntil)})`}
          </span>
        )}
        {canWarranty && onRequest && (
          <button type="button" className="after-sales-link" onClick={() => onRequest("WARRANTY")}>
            Yêu cầu bảo hành
          </button>
        )}
      </div>
    </div>
  );
}