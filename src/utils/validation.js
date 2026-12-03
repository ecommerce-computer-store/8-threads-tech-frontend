export function validatePhone(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Vui lòng nhập số điện thoại.";
  if (!/^(0\d{8,10}|\+84\d{8,10})$/.test(raw)) {
    return "Số điện thoại phải bắt đầu bằng 0 hoặc +84 và có 9–11 chữ số.";
  }
  return "";
}

export function validateEmail(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Vui lòng nhập email.";
  if (raw.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    return "Email không đúng định dạng (VD: ten@example.com).";
  }
  return "";
}

export function validatePersonName(value, label = "Họ và tên") {
  const raw = String(value ?? "").trim();
  if (!raw) return `Vui lòng nhập ${label.toLowerCase()}.`;
  if (raw.length < 2 || raw.length > 150) {
    return `${label} phải từ 2 đến 150 ký tự.`;
  }
  return "";
}

export function validateAddressLine(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Vui lòng nhập địa chỉ cụ thể.";
  if (raw.length < 4 || raw.length > 255) {
    return "Địa chỉ cụ thể phải từ 4 đến 255 ký tự.";
  }
  return "";
}

export function validateBirthday(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return "Ngày sinh phải có định dạng YYYY-MM-DD (VD: 2000-05-20).";
  }
  const [y, m, d] = raw.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return "Ngày sinh không phải ngày hợp lệ.";
  }
  if (dt > new Date()) {
    return "Ngày sinh không được ở trong tương lai.";
  }
  return "";
}

export function validatePassword(value) {
  const raw = String(value ?? "");
  if (!raw) return "Vui lòng nhập mật khẩu.";
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(raw)) {
    return "Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và số.";
  }
  return "";
}
