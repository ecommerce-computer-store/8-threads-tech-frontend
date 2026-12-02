import { useEffect, useRef, useState } from 'react';
import { IconBrandTelegram, IconMail, IconPlus, IconTrash } from '@tabler/icons-react';
import AdminSidebar from '../../components/admin/AdminSidebar.jsx';
import { authService } from '../../services/authService.js';
import { adminSettingsService } from '../../services/adminSettingsService.js';
import './AdminSettings.css';

const storageKey = '8threadtech-admin-settings';

function createDefaultSettings() {
  const adminEmail = authService.getCurrentUser()?.email || '';
  return {
    notifyNewOrders: true,
    notifyLowStock: true,
    lowStockThreshold: 5,
    notifyDailyReport: false,
    dailyReportTime: '22:00',
    notifySuspiciousAudit: true,
    notifyAuditLogs: false,
    recipients: [{ type: 'EMAIL', target: adminEmail, enabled: true }],
  };
}

function normalizeSettings(raw) {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;
  const recipients = Array.isArray(raw.recipients) && raw.recipients.length > 0
    ? raw.recipients.map(r => ({
        type: r?.type === 'TELEGRAM' ? 'TELEGRAM' : 'EMAIL',
        target: typeof r?.target === 'string' ? r.target : '',
        enabled: r?.enabled !== false,
      }))
    : defaults.recipients;

  return {
    notifyNewOrders: raw.notifyNewOrders ?? defaults.notifyNewOrders,
    notifyLowStock: raw.notifyLowStock ?? defaults.notifyLowStock,
    lowStockThreshold: Math.max(1, Number(raw.lowStockThreshold) || defaults.lowStockThreshold),
    notifyDailyReport: raw.notifyDailyReport ?? defaults.notifyDailyReport,
    dailyReportTime: /^\d{2}:\d{2}$/.test(raw.dailyReportTime || '') ? raw.dailyReportTime : defaults.dailyReportTime,
    notifySuspiciousAudit: raw.notifySuspiciousAudit ?? defaults.notifySuspiciousAudit,
    notifyAuditLogs: raw.notifyAuditLogs ?? defaults.notifyAuditLogs,
    recipients,
  };
}

function readLocalSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return normalizeSettings(saved);
  } catch {
    return createDefaultSettings();
  }
}

export default function AdminSettings() {
  const [settings, setSettings] = useState(readLocalSettings);
  const [statusMessage, setStatusMessage] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    adminSettingsService
      .getSettings()
      .then(data => {
        if (!active || !data) return;
        const normalized = normalizeSettings(data);
        setSettings(normalized);
        try {
          localStorage.setItem(storageKey, JSON.stringify(normalized));
        } catch {
          // ignore storage quota errors
        }
      })
      .catch(() => {
        // Fallback to localStorage if backend is unavailable
      })
      .finally(() => {
        if (active) setHydrated(true);
      });

    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  function persistSettings(nextSettings, immediate = false) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextSettings));
    } catch {
      // ignore storage quota errors
    }

    if (!hydrated) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setStatusMessage('Đang tự động lưu...');

    const runSave = () => {
      adminSettingsService
        .updateSettings(nextSettings)
        .then(() => {
          setStatusMessage('Đã tự động lưu cài đặt.');
        })
        .catch(() => {
          setStatusMessage('Đã lưu trên trình duyệt (chưa đồng bộ máy chủ).');
        });
    };

    if (immediate) {
      runSave();
    } else {
      saveTimerRef.current = setTimeout(runSave, 400);
    }
  }

  function updateSettings(updater, immediate = false) {
    setSettings(current => {
      const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
      persistSettings(next, immediate);
      return next;
    });
  }

  function updateRecipient(index, patch, immediate = false) {
    updateSettings(
      current => ({
        ...current,
        recipients: current.recipients.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
      }),
      immediate
    );
  }

  function addRecipient(type) {
    updateSettings(
      current => ({
        ...current,
        recipients: [...current.recipients, { type, target: '', enabled: true }],
      }),
      true
    );
  }

  function removeRecipient(index) {
    updateSettings(
      current => ({
        ...current,
        recipients: current.recipients.filter((_, idx) => idx !== index),
      }),
      true
    );
  }

  async function handleSendDailyReportNow() {
    if (sendingReport) return;
    setSendingReport(true);
    setStatusMessage('Đang gửi báo cáo...');
    try {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await adminSettingsService.updateSettings(settings);
      const res = await adminSettingsService.sendDailyReportNow();
      setStatusMessage(res?.message || 'Đã gửi báo cáo ngay tới các kênh đang bật.');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể gửi báo cáo.';
      setStatusMessage(msg);
    } finally {
      setSendingReport(false);
    }
  }

  const notifications = [
    {
      key: 'notifyNewOrders',
      title: 'Đơn hàng mới',
      description: 'Gửi thông báo tới các kênh đã chọn khi có đơn hàng mới.',
      node: '216:437',
    },
    {
      key: 'notifyLowStock',
      title: 'Cảnh báo tồn kho',
      description: `Thông báo khi sản phẩm còn dưới ${settings.lowStockThreshold} sản phẩm.`,
      node: '216:443',
      extra: (
        <label className="settings-inline-control">
          <span>Ngưỡng cảnh báo</span>
          <input
            type="number"
            min={1}
            max={9999}
            value={settings.lowStockThreshold}
            onChange={e => {
              const parsed = Math.max(1, Number.parseInt(e.target.value, 10) || 1);
              updateSettings({ lowStockThreshold: parsed }, false);
            }}
            aria-label="Ngưỡng cảnh báo tồn kho"
          />
          <span>sản phẩm</span>
        </label>
      ),
    },
    {
      key: 'notifyDailyReport',
      title: 'Báo cáo hằng ngày',
      description: `Gửi tổng kết kinh doanh lúc ${settings.dailyReportTime}.`,
      node: '216:449',
      extra: (
        <div className="settings-inline-actions">
          <label className="settings-inline-control">
            <span>Giờ gửi</span>
            <input
              type="time"
              value={settings.dailyReportTime}
              onChange={e => updateSettings({ dailyReportTime: e.target.value || '22:00' }, true)}
              aria-label="Giờ gửi báo cáo hằng ngày"
            />
          </label>
          <button
            type="button"
            className="settings-send-now-btn"
            onClick={handleSendDailyReportNow}
            disabled={sendingReport}
          >
            {sendingReport ? 'Đang gửi...' : 'Gửi ngay'}
          </button>
        </div>
      ),
    },
    {
      key: 'notifySuspiciousAudit',
      title: 'Cảnh báo nhật ký bất thường',
      description: 'Gửi thông báo khi phát hiện hoạt động đáng ngờ trong nhật ký hệ thống.',
      node: '216:455',
    },
    {
      key: 'notifyAuditLogs',
      title: 'Gửi nhật ký hệ thống',
      description: 'Tự động gửi thông báo qua Email/Telegram mỗi khi có nhật ký hoạt động mới được ghi nhận.',
      node: '216:456',
    },
  ];

  return (
    <div className="settings-dashboard" data-node-id="216:2">
      <AdminSidebar />
      <main className="settings-main" data-node-id="216:61">
        <header className="settings-topbar" data-node-id="216:62">
          <span>8ThreadTech</span>
          <span>/</span>
          <strong>Cài đặt</strong>
        </header>
        <div className="settings-content" data-node-id="216:66">
          <div className="settings-heading" data-node-id="216:347">
            <div>
              <h1>Cài đặt</h1>
              <p>Tùy chỉnh thông báo và kênh nhận cảnh báo của cửa hàng.</p>
            </div>
          </div>

          <section className="settings-panel settings-notifications" data-node-id="216:354">
            <h2>Thông báo</h2>
            <p>Chọn những cập nhật bạn muốn nhận. Mọi thay đổi được lưu tự động.</p>
            <div className="settings-notification-list">
              {notifications.map(item => (
                <div className="settings-notification" key={item.key} data-node-id={item.node}>
                  <div className="settings-notification-info">
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                    {item.extra ? <div className="settings-notification-extra">{item.extra}</div> : null}
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={item.title}
                    aria-checked={settings[item.key]}
                    className={`settings-switch ${settings[item.key] ? 'on' : ''}`}
                    onClick={() => updateSettings({ [item.key]: !settings[item.key] }, true)}
                  >
                    <span />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="settings-panel settings-channels">
            <div className="settings-channels-header">
              <div>
                <h2>Kênh nhận thông báo</h2>
                <p>Mặc định sử dụng Email đăng nhập quản trị. Tích chọn vào ô bên cạnh để nhận thông báo qua Email hoặc Telegram.</p>
              </div>
              <div className="settings-channel-add-actions">
                <button type="button" className="settings-add-btn" onClick={() => addRecipient('EMAIL')}>
                  <IconPlus size={14} />
                  Thêm Email
                </button>
                <button type="button" className="settings-add-btn" onClick={() => addRecipient('TELEGRAM')}>
                  <IconPlus size={14} />
                  Thêm Telegram
                </button>
              </div>
            </div>

            <div className="settings-recipient-list">
              {settings.recipients.map((recipient, index) => {
                const isTelegram = recipient.type === 'TELEGRAM';
                return (
                  <div className="settings-recipient-row" key={`${recipient.type}-${index}`}>
                    <input
                      type="checkbox"
                      className="settings-recipient-checkbox"
                      checked={recipient.enabled}
                      onChange={e => updateRecipient(index, { enabled: e.target.checked }, true)}
                      aria-label={`Bật nhận thông báo cho ${isTelegram ? 'Telegram' : 'Email'} #${index + 1}`}
                    />
                    <span className={`settings-channel-badge ${isTelegram ? 'telegram' : 'email'}`}>
                      {isTelegram ? <IconBrandTelegram size={14} /> : <IconMail size={14} />}
                      {isTelegram ? 'Telegram' : 'Email'}
                    </span>
                    <input
                      type={isTelegram ? 'text' : 'email'}
                      className="settings-recipient-input"
                      value={recipient.target}
                      placeholder={isTelegram ? 'Chat ID (VD: 123456789) hoặc @channel' : 'example@gmail.com'}
                      onChange={e => updateRecipient(index, { target: e.target.value }, false)}
                      aria-label={isTelegram ? `Telegram #${index + 1}` : `Email #${index + 1}`}
                    />
                    {index > 0 ? (
                      <button
                        type="button"
                        className="settings-delete-btn"
                        onClick={() => removeRecipient(index)}
                        aria-label={`Xóa kênh nhận #${index + 1}`}
                        title="Xóa"
                      >
                        <IconTrash size={15} />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="settings-footer" data-node-id="216:358">
            <span>8ThreadTech · Cài đặt hệ thống</span>
            <span>Tự động lưu thay đổi</span>
          </div>
          <div className="settings-feedback" role="status" aria-live="polite">
            {statusMessage}
          </div>
        </div>
      </main>
    </div>
  );
}
