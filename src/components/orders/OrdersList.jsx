import { useState } from "react";
import CancelReasonForm from "../order/CancelReasonForm";
import ReviewModal from "./ReviewModal";
import ReturnRequestModal from "../order/ReturnRequestModal";
import ReturnProgressModal from "./ReturnProgressModal";
import {
  IconArrowBackUp,
  IconArrowUpRight,
  IconArrowsExchange,
  IconCheck,
  IconChevronRight,
  IconPackage,
  IconStar,
  IconTimeline,
  IconX,
} from "@tabler/icons-react";

const formatPrice = (price) => `${Number(price || 0).toLocaleString("vi-VN")} ₫`;

// Yêu cầu đã kết thúc theo hướng "không xử lý": cho phép gửi yêu cầu mới
const CLOSED_WITHOUT_PROCESSING = ["REJECTED", "CANCELLED"];

const TYPE_SHORT = { RETURN: "Trả hàng", EXCHANGE: "Đổi hàng", WARRANTY: "Bảo hành" };

function OrderCard({ order, afterSales = [], onCancel, onPay, onConfirmReceived, onOpenReview, onOpenReturn, onOpenProgress }) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmingReceipt, setConfirmingReceipt] = useState(false);
  const [receiving, setReceiving] = useState(false);

  const detailHref = `/don-hang/${order.orderCode}`;
  const itemCount = order.products.reduce((sum, p) => sum + p.quantity, 0);
  const isDelivered = order.rawStatus === "DELIVERED" || (!order.rawStatus && order.status === "delivered");
  // Shop đã giao nhưng khách chưa bấm "Đã nhận hàng" (hệ thống tự xác nhận sau 3 ngày)
  const awaitingReceipt = isDelivered && Boolean(order.canConfirmReceived);
  // Chỉ khi đã nhận mới được đánh giá, đổi / trả hàng, mua lại
  const isReceived = isDelivered && !awaitingReceipt;

  const handleConfirmReceived = async () => {
    setReceiving(true);
    try {
      await onConfirmReceived(order.orderCode);
    } finally {
      setReceiving(false);
      setConfirmingReceipt(false);
    }
  };

  // Yêu cầu đổi/trả của đơn này (BE đã sắp mới nhất trước)
  const liveRequests = afterSales.filter((r) => !CLOSED_WITHOUT_PROCESSING.includes(r.status));
  const approvedRequests = liveRequests.filter((r) => r.status !== "PENDING");
  const pendingRequests = liveRequests.filter((r) => r.status === "PENDING");
  // Yêu cầu mới nhất của từng sản phẩm, để hiện dòng trạng thái dưới sản phẩm
  const latestByItem = {};
  afterSales.forEach((r) => {
    if (!latestByItem[r.orderItemId]) latestByItem[r.orderItemId] = r;
  });

  const openProgress = (requests) =>
    onOpenProgress({ orderCode: order.orderCode, requests });

  const handlePay = async () => {
    setPaying(true);
    await onPay(order.orderCode);
    setPaying(false);
  };

  return (
    <article className={`order-card order-card--${order.status}`} data-node-id={order.nodeId}>
      <header className="order-card-header" data-node-id="12:799">
        <div className="order-number">
          <strong data-node-id="12:801">{order.id}</strong>
          <span data-node-id="12:802">Ngày đặt: {order.date}</span>
        </div>
        <div className="order-status-block">
          <span className="order-overline">TRẠNG THÁI ĐƠN HÀNG</span>
          <span className={`order-status order-status--${order.status}`}>{order.statusLabel}</span>
        </div>
        <div className="order-payment">
          <span className="order-overline">THANH TOÁN</span>
          <span>{order.payment}</span>
        </div>
      </header>

      <div className="order-products">
        {order.products.map((product, index) => (
          <div className="order-product" key={product.id || `${order.id}-${index}`} data-node-id="12:811">
            <div className="order-product-image"><img src={product.image} alt={product.name} /></div>
            <div className="order-product-info">
              <strong>{product.name}</strong>
              {product.variant && <span>{product.variant}</span>}
              {isReceived && (
                <div className="order-item-review-inline">
                  {product.reviewed ? (
                    <span className="order-reviewed-badge">
                      <IconCheck size={12} /> Đã đánh giá
                    </span>
                  ) : (
                    product.id &&
                    product.productId && (
                      <button
                        type="button"
                        className="order-button order-button--secondary order-item-review-btn"
                        onClick={() =>
                          onOpenReview({
                            orderItemId: product.id,
                            productId: product.productId,
                            name: product.name,
                            variant: product.variant,
                            image: product.image,
                            orderCode: order.orderCode,
                          })
                        }
                      >
                        <IconStar size={13} /> ĐÁNH GIÁ
                      </button>
                    )
                  )}
                </div>
              )}
              {latestByItem[product.id] && (
                <button
                  type="button"
                  className={`after-sales-badge is-${latestByItem[product.id].status.toLowerCase()}`}
                  onClick={() => openProgress([latestByItem[product.id]])}
                >
                  {TYPE_SHORT[latestByItem[product.id].type] || "Hậu mãi"}: {latestByItem[product.id].statusLabel}
                </button>
              )}
            </div>
            <span className="order-product-quantity">× {product.quantity}</span>
            <strong className="order-product-price">{formatPrice(product.price * product.quantity)}</strong>
          </div>
        ))}
      </div>

      <footer className="order-card-footer">
        <div className="order-total">
          <div><span>{itemCount} sản phẩm · Tổng tiền</span><strong>{formatPrice(order.total)}</strong></div>
          <small>{order.delivery}</small>
        </div>
        <div className="order-actions">
          {/* Shop đã giao: khách xác nhận đã nhận thì mới mở đánh giá / đổi trả */}
          {awaitingReceipt && !confirmingReceipt && (
            <button className="order-button order-button--primary" onClick={() => setConfirmingReceipt(true)}>
              <IconPackage size={16} /> ĐÃ NHẬN HÀNG
            </button>
          )}
          {awaitingReceipt && confirmingReceipt && (
            <div className="order-receive-confirm" role="group" aria-label="Xác nhận đã nhận hàng">
              <span>Bạn đã nhận đủ và đúng sản phẩm?</span>
              <button className="order-button order-button--secondary" onClick={() => setConfirmingReceipt(false)} disabled={receiving}>
                CHƯA
              </button>
              <button className="order-button order-button--primary" onClick={handleConfirmReceived} disabled={receiving}>
                {receiving ? "ĐANG XÁC NHẬN..." : "ĐÚNG, ĐÃ NHẬN"}
              </button>
            </div>
          )}
          {order.canPay && (
            <button className="order-button order-button--primary" onClick={handlePay} disabled={paying}>
              {paying ? "ĐANG CHUYỂN..." : "THANH TOÁN"} <IconArrowUpRight />
            </button>
          )}
          {order.canCancel && !confirmCancel && (
            <button className="order-button order-button--secondary" onClick={() => setConfirmCancel(true)}>HỦY ĐƠN HÀNG</button>
          )}
          {order.canCancel && confirmCancel && (
            <CancelReasonForm
              onConfirm={(reason) => onCancel(order.orderCode, reason)}
              onClose={() => setConfirmCancel(false)}
            />
          )}
          {order.status !== "delivered" && order.status !== "cancelled" ? (
            <a className="order-button order-button--secondary" href={detailHref}>XEM CHI TIẾT</a>
          ) : (
            <button className="order-button order-button--secondary" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((open) => !open)}>
              {detailsOpen ? "ĐÓNG CHI TIẾT" : "XEM CHI TIẾT"}
            </button>
          )}
          {/* Đã duyệt -> xem tiến độ; chờ duyệt -> báo đang chờ; chưa có -> gửi yêu cầu */}
          {isReceived && approvedRequests.length > 0 && (
            <button
              type="button"
              className="order-button order-button--primary"
              onClick={() => openProgress([...approvedRequests, ...pendingRequests])}
            >
              <IconTimeline size={16} />
              {approvedRequests[0].type === "EXCHANGE" ? "TIẾN ĐỘ ĐỔI HÀNG" : "TIẾN ĐỘ TRẢ HÀNG"}
              <span className="order-button-progress">{approvedRequests[0].progressPercent}%</span>
            </button>
          )}
          {isReceived && approvedRequests.length === 0 && pendingRequests.length > 0 && (
            <button
              type="button"
              className="order-button order-button--secondary order-button--waiting"
              onClick={() => openProgress(pendingRequests)}
            >
              ĐÃ GỬI YÊU CẦU · CHỜ DUYỆT
            </button>
          )}
          {isReceived && liveRequests.length === 0 && (
            <button
              type="button"
              className="order-button order-button--secondary"
              onClick={() =>
                onOpenReturn({
                  orderCode: order.orderCode,
                  products: order.products,
                })
              }
            >
              YÊU CẦU TRẢ HÀNG/ĐỔI HÀNG
            </button>
          )}
          {order.status === "shipping" && <a className="order-button order-button--primary" href={detailHref}>THEO DÕI ĐƠN <IconArrowUpRight /></a>}
          {(isReceived || order.status === "cancelled") && <a className="order-button order-button--primary" href="/san-pham">MUA LẠI <IconArrowUpRight /></a>}
        </div>
      </footer>

      {detailsOpen && (
        <div className="order-details" data-node-id="12:836">
          <div><span>MÃ ĐƠN HÀNG</span><strong>{order.id}</strong></div>
          <div><span>ĐỊA CHỈ GIAO HÀNG</span><strong>{order.deliveryAddress || order.delivery || "Theo địa chỉ đặt hàng"}</strong></div>
          <div><span>PHƯƠNG THỨC THANH TOÁN</span><strong>{order.payment}</strong></div>
        </div>
      )}
    </article>
  );
}

export default function OrdersList({
  orders,
  afterSalesByOrder = {},
  onCancel,
  onConfirmReceived,
  onPay,
  onReviewSuccess,
  onAlreadyReviewed,
  onReloadOrders,
}) {
  const [reviewTarget, setReviewTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [requestType, setRequestType] = useState(null);
  const [progressTarget, setProgressTarget] = useState(null);

  return (
    <div className="orders-list" data-node-id="12:788">
      {orders.map((order, index) => (
        <OrderCard
          key={order.id}
          order={{ ...order, nodeId: `12:${790 + index * 10}` }}
          onCancel={onCancel}
          onConfirmReceived={onConfirmReceived}
          onPay={onPay}
          onOpenReview={setReviewTarget}
          afterSales={afterSalesByOrder[order.orderCode]}
          onOpenReturn={setReturnTarget}
          onOpenProgress={setProgressTarget}
        />
      ))}
      {orders.length === 0 && <p className="orders-empty">Không có đơn hàng nào phù hợp.</p>}

      {reviewTarget && (
        <ReviewModal
          item={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSuccess={(orderItemId, _data, msg) => {
            setReviewTarget(null);
            onReviewSuccess?.(orderItemId, msg);
          }}
          onAlreadyReviewed={(orderItemId, msg) => {
            onAlreadyReviewed?.(orderItemId, msg);
          }}
          onReloadOrder={onReloadOrders}
        />
      )}
      {returnTarget && !requestType && (
        <div
          className="review-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReturnTarget(null);
          }}
        >
          <section
            className="review-modal return-type-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="return-type-title"
          >
            <header className="review-modal-header">
              <div>
                <span>HỖ TRỢ SAU MUA</span>
                <h2 id="return-type-title">Đơn #{returnTarget.orderCode}</h2>
              </div>
              <button
                type="button"
                className="review-modal-close"
                onClick={() => setReturnTarget(null)}
                aria-label="Đóng"
              >
                <IconX size={18} />
              </button>
            </header>

            <div className="review-modal-body">
              <div className="return-type-intro">
                <strong>Bạn muốn thực hiện yêu cầu nào?</strong>
                <p>Chọn hình thức xử lý cho sản phẩm trong đơn hàng.</p>
              </div>

              <div className="return-type-options">
                <button
                  type="button"
                  className="return-type-option"
                  onClick={() => setRequestType("RETURN")}
                >
                  <span className="return-type-icon"><IconArrowBackUp size={20} /></span>
                  <span className="return-type-copy">
                    <strong>Trả hàng / Hoàn tiền</strong>
                    <small>Gửi sản phẩm về cửa hàng và nhận lại tiền.</small>
                  </span>
                  <IconChevronRight size={16} className="return-type-arrow" />
                </button>

                <button
                  type="button"
                  className="return-type-option"
                  onClick={() => setRequestType("EXCHANGE")}
                >
                  <span className="return-type-icon"><IconArrowsExchange size={20} /></span>
                  <span className="return-type-copy">
                    <strong>Đổi hàng</strong>
                    <small>Gửi sản phẩm về cửa hàng và đổi sang sản phẩm khác.</small>
                  </span>
                  <IconChevronRight size={16} className="return-type-arrow" />
                </button>
              </div>

              <footer className="review-modal-footer">
                <button
                  type="button"
                  className="order-button order-button--secondary"
                  onClick={() => setReturnTarget(null)}
                >
                  HỦY
                </button>
              </footer>
            </div>
          </section>
        </div>
      )}

      {progressTarget && (
        <ReturnProgressModal
          orderCode={progressTarget.orderCode}
          requests={progressTarget.requests}
          onClose={() => setProgressTarget(null)}
        />
      )}

      {returnTarget && requestType && (
        <ReturnRequestModal
          order={returnTarget}
          requestType={requestType}
          onClose={() => {
            setReturnTarget(null);
            setRequestType(null);
          }}
          // Giữ modal mở để khách thấy mã yêu cầu; nút trên đơn đổi sang "CHỜ DUYỆT" ngay
          onSuccess={() => onReloadOrders?.()}
        />
      )}
    </div>
  );
}
