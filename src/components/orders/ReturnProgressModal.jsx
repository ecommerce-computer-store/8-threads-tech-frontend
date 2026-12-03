import { useEffect, useState } from "react";
import { IconCheck, IconX, IconClock, IconBan } from "@tabler/icons-react";
import { afterSalesService } from "../../services/afterSalesService";

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

const formatPrice = (price) => `${Number(price || 0).toLocaleString("vi-VN")} ₫`;

const TYPE_LABEL = { RETURN: "trả hàng", EXCHANGE: "đổi hàng", WARRANTY: "bảo hành" };

function StepIcon({ state, index }) {
  if (state === "DONE") return <IconCheck size={14} />;
  if (state === "FAILED") return <IconX size={14} />;
  if (state === "CANCELLED") return <IconBan size={14} />;
  if (state === "CURRENT") return <IconClock size={14} />;
  return <span>{index + 1}</span>;
}

/**
 * Tiến độ xử lý yêu cầu đổi/trả.
 * requests: các yêu cầu của cùng một đơn (từ GET /api/after-sales/requests).
 * Có nhiều yêu cầu thì hiện tab để chọn.
 */
export default function ReturnProgressModal({ orderCode, requests, onClose }) {
  const [selectedId, setSelectedId] = useState(requests?.[0]?.id ?? null);
  const [timeline, setTimeline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedId) return undefined;
    let alive = true;

    setLoading(true);
    setError("");

    afterSalesService
      .getTimeline(selectedId)
      .then((data) => {
        if (alive) setTimeline(data);
      })
      .catch((err) => {
        if (alive) {
          setError(
            err?.response?.data?.message || err?.message || "Không tải được tiến độ."
          );
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [selectedId]);

  const typeText = TYPE_LABEL[timeline?.type] || "đổi/trả";

  return (
    <div
      className="review-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="review-modal return-progress-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="return-progress-title"
      >
        <header className="review-modal-header">
          <div>
            <span>TIẾN ĐỘ {typeText.toUpperCase()}</span>
            <h2 id="return-progress-title">Đơn #{orderCode}</h2>
          </div>
          <button type="button" className="review-modal-close" onClick={onClose} aria-label="Đóng">
            <IconX size={18} />
          </button>
        </header>

        <div className="review-modal-body">
          {requests.length > 1 && (
            <div className="return-progress-tabs" role="tablist">
              {requests.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={r.id === selectedId}
                  className={r.id === selectedId ? "is-active" : ""}
                  onClick={() => setSelectedId(r.id)}
                >
                  {r.requestCode}
                  <small>{r.productName}</small>
                </button>
              ))}
            </div>
          )}

          {loading && <p className="return-progress-muted">Đang tải tiến độ...</p>}

          {!loading && error && (
            <div className="review-error-banner" role="alert">{error}</div>
          )}

          {!loading && !error && timeline && (
            <>
              <div className="return-progress-summary">
                <div>
                  <span>Mã yêu cầu</span>
                  <strong>{timeline.requestCode}</strong>
                </div>
                <div>
                  <span>Sản phẩm</span>
                  <strong>
                    {timeline.productName} × {timeline.quantity}
                  </strong>
                </div>
                <div>
                  <span>Trạng thái</span>
                  <strong className={`return-progress-status is-${timeline.finished ? "done" : "open"}`}>
                    {timeline.currentStatusLabel}
                  </strong>
                </div>
              </div>

              <div className="return-progress-bar" aria-label={`Tiến độ ${timeline.progressPercent}%`}>
                <div style={{ width: `${timeline.progressPercent}%` }} />
              </div>

              {timeline.nextAction && (
                <p className="return-progress-next">{timeline.nextAction}</p>
              )}

              {timeline.rejectReason && (
                <div className="review-error-banner" role="status">
                  Lý do từ chối: {timeline.rejectReason}
                </div>
              )}

              <ol className="return-progress-steps">
                {timeline.steps.map((step, index) => (
                  <li key={step.key} className={`is-${step.state.toLowerCase()}`}>
                    <span className="return-progress-dot">
                      <StepIcon state={step.state} index={index} />
                    </span>
                    <div>
                      <strong>{step.title}</strong>
                      <small>{step.description}</small>
                      {step.completedAt && <time>{formatDateTime(step.completedAt)}</time>}
                    </div>
                  </li>
                ))}
              </ol>

              {timeline.refund && (
                <div className="return-progress-summary">
                  <div>
                    <span>Hoàn tiền</span>
                    <strong>{timeline.refund.statusLabel}</strong>
                  </div>
                  {timeline.refund.amount != null && (
                    <div>
                      <span>Số tiền</span>
                      <strong>{formatPrice(timeline.refund.amount)}</strong>
                    </div>
                  )}
                </div>
              )}

              {timeline.history?.length > 0 && (
                <details className="return-progress-history">
                  <summary>Lịch sử xử lý ({timeline.history.length})</summary>
                  <ul>
                    {[...timeline.history].reverse().map((item, i) => (
                      <li key={`${item.createdAt}-${i}`}>
                        <time>{formatDateTime(item.createdAt)}</time>
                        <strong>{item.label}</strong>
                        {item.note && <span>{item.note}</span>}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}

          <footer className="review-modal-footer">
            <button type="button" className="order-button order-button--primary" onClick={onClose}>
              ĐÓNG
            </button>
          </footer>
        </div>
      </section>
    </div>
  );
}
