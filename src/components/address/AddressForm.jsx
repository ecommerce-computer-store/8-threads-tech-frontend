import { useState, useEffect } from "react";
import { IconArrowUpRight, IconX, IconCheck } from "@tabler/icons-react";
import LocationPicker from "../common/LocationPicker";
import { validateAddressLine, validatePersonName, validatePhone } from "../../utils/validation";

const emptyForm = {
  label: "Nhà riêng",
  recipient: "",
  phone: "",
  provinceCode: "",
  wardCode: "",
  street: "",
  isDefault: false,
};

export default function AddressForm({ address, onClose, onSave }) {
  const [form, setForm] = useState(address ? { ...address } : emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  
  useEffect(() => {
    if (address) {
      setForm({ ...address });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
  }, [address]);

  const validateField = (name, currentForm = form) => {
    if (name === "recipient") return validatePersonName(currentForm.recipient, "Họ và tên người nhận");
    if (name === "phone") return validatePhone(currentForm.phone);
    if (name === "street") return validateAddressLine(currentForm.street);
    if (name === "provinceCode") return !currentForm.provinceCode ? "Vui lòng chọn tỉnh/thành phố." : "";
    if (name === "wardCode") return !currentForm.wardCode ? "Vui lòng chọn phường/xã." : "";
    return "";
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    const msg = validateField(name, { ...form, [name]: value });
    setErrors((prev) => ({ ...prev, [name]: msg }));
  };

  const update = (event) => {
    const { name, value, checked, type } = event.target;
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (name === "phone") {
      // Chỉ cho phép nhập ký tự số, tối đa 11 chữ số
      const digitsOnly = value.replace(/\D/g, "").slice(0, 11);
      setForm((current) => ({ ...current, phone: digitsOnly }));
      return;
    }
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const handlePhoneKeyDown = (e) => {
    // Cho phép các phím điều hướng và chỉnh sửa
    const allowedKeys = [
      "Backspace",
      "Delete",
      "ArrowLeft",
      "ArrowRight",
      "Tab",
      "Enter",
      "Home",
      "End",
    ];
    if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) {
      return;
    }
    // Chặn nếu không phải là ký tự số 0-9
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {
      recipient: validateField("recipient"),
      phone: validateField("phone"),
      provinceCode: validateField("provinceCode"),
      wardCode: validateField("wardCode"),
      street: validateField("street"),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    setSubmitting(true);
    try {
      await onSave(form);
    } catch {
      // Lỗi đã được xử lý hoặc hiển thị
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="address-modal-backdrop" onMouseDown={(event) => !submitting && event.target === event.currentTarget && onClose()}>
      <section className="address-modal" role="dialog" aria-modal="true" aria-labelledby="address-modal-title">
        <header className="address-modal-heading">
          <div>
            <span>THÔNG TIN GIAO HÀNG</span>
            <h2 id="address-modal-title">{address ? "CHỈNH SỬA ĐỊA CHỈ" : "THÊM ĐỊA CHỈ MỚI"}</h2>
          </div>
          <button type="button" className="address-icon-button" onClick={onClose} aria-label="Đóng" disabled={submitting}><IconX /></button>
        </header>
        <form onSubmit={handleSubmit} noValidate>
          <label className="address-form-field">
            Tên gợi nhớ
            <select name="label" value={form.label} onChange={update} disabled={submitting}>
              <option>Nhà riêng</option>
              <option>Văn phòng</option>
              <option>Khác</option>
            </select>
          </label>
          <label className="address-form-field">
            Họ và tên người nhận
            <input
              className={errors.recipient ? "tt-field-invalid" : undefined}
              name="recipient"
              value={form.recipient}
              onChange={update}
              onBlur={handleBlur}
              maxLength={150}
              required
              autoComplete="name"
              disabled={submitting}
            />
            {errors.recipient && <span className="tt-field-error">{errors.recipient}</span>}
          </label>
          <label className="address-form-field">
            Số điện thoại
            <input
              className={errors.phone ? "tt-field-invalid" : undefined}
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              value={form.phone}
              onChange={update}
              onBlur={handleBlur}
              onKeyDown={handlePhoneKeyDown}
              placeholder="VD: 0912345678 (chỉ nhập số)"
              maxLength={11}
              required
              autoComplete="tel"
              disabled={submitting}
            />
            {errors.phone && <span className="tt-field-error">{errors.phone}</span>}
          </label>
          {address?.legacy && (
            <p className="address-legacy-note" role="note">
              Địa chỉ cũ: {address.address}. Vui lòng chọn lại tỉnh/thành phố và phường/xã theo
              địa giới mới sau sáp nhập.
            </p>
          )}
          <LocationPicker
            idPrefix="address"
            provinceCode={form.provinceCode}
            wardCode={form.wardCode}
            disabled={submitting}
            onChange={(next) => {
              setErrors((prev) => ({ ...prev, provinceCode: "", wardCode: "" }));
              setForm((current) => ({ ...current, ...next }));
            }}
            renderField={(label, control, key) => (
              <label className="address-form-field" key={key}>
                {label}
                {control}
                {key === "province" && errors.provinceCode && <span className="tt-field-error">{errors.provinceCode}</span>}
                {key === "ward" && errors.wardCode && <span className="tt-field-error">{errors.wardCode}</span>}
              </label>
            )}
          />
          <label className="address-form-field">
            Số nhà, tên đường *
            <input
              className={errors.street ? "tt-field-invalid" : undefined}
              name="street"
              value={form.street}
              onChange={update}
              onBlur={handleBlur}
              required
              maxLength={255}
              autoComplete="street-address"
              placeholder="VD: 12 Nguyễn Huệ, tòa A, căn 1203"
              disabled={submitting}
            />
            {errors.street && <span className="tt-field-error">{errors.street}</span>}
          </label>
          <label className="address-default-option">
            <input
              type="checkbox"
              name="isDefault"
              checked={form.isDefault}
              onChange={update}
              disabled={submitting}
            />
            <span><IconCheck /></span>Đặt làm địa chỉ mặc định
          </label>
          <footer className="address-modal-actions">
            <button type="button" className="address-secondary-button" onClick={onClose} disabled={submitting}>HỦY</button>
            <button type="submit" className="address-primary-button" disabled={submitting}>
              {submitting ? "ĐANG LƯU..." : "LƯU ĐỊA CHỈ"}
              <IconArrowUpRight />
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}