import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { IconArrowUpRight, IconEye, IconEyeOff, IconLock, IconMail, IconUser } from "@tabler/icons-react";
import { authService } from "../../services/authService";
import { validateEmail, validatePassword, validatePersonName } from "../../utils/validation";

export default function RegisterForm({ notice, onNotice }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();

  const validateField = (name, value, formEl) => {
    if (name === "name") return validatePersonName(value, "Họ và tên");
    if (name === "email") return validateEmail(value);
    if (name === "password") return validatePassword(value);
    if (name === "passwordConfirmation") {
      if (!value) return "Vui lòng nhập lại mật khẩu.";
      const pwd = formEl ? new FormData(formEl).get("password") : "";
      return value !== pwd ? "Mật khẩu nhập lại chưa khớp." : "";
    }
    return "";
  };

  const handleBlur = (event) => {
    const { name, value, form } = event.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value, form) }));
  };

  const clearErr = (name) => {
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const formData = new FormData(formEl);
    const fullName = formData.get("name")?.trim();
    const email = formData.get("email")?.trim();
    const password = formData.get("password");
    const passwordConfirmation = formData.get("passwordConfirmation");

    const nextErrors = {
      name: validateField("name", fullName, formEl),
      email: validateField("email", email, formEl),
      password: validateField("password", password, formEl),
      passwordConfirmation: validateField("passwordConfirmation", passwordConfirmation, formEl),
    };
    setErrors(nextErrors);
    const firstErr = Object.values(nextErrors).find(Boolean);
    if (firstErr) {
      onNotice(firstErr);
      return;
    }

    if (!agreedTerms) {
      onNotice("Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật trước khi đăng ký.");
      return;
    }

    setIsLoading(true);
    onNotice("");

    try {
      const response = await authService.register({ fullName, email, password });
      sessionStorage.setItem("pending_otp_email", email);
      onNotice(response?.message || "Đăng ký thành công! Đang chuyển đến trang xác thực OTP...");
      setTimeout(() => {
        navigate("/xac-thuc-otp", { state: { email } });
      }, 1000);
    } catch (err) {
      onNotice(err.message || "Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    onNotice("Đăng ký bằng Google đang phát triển.");
  };

  return (
    <section className="login-card register-card" aria-labelledby="register-heading" data-node-id="3:661">
      <div className="login-card-heading" data-node-id="3:662">
        <h2 id="register-heading" data-node-id="3:663">ĐĂNG KÍ</h2>
        <p data-node-id="3:664">Chào mừng bạn trở lại. Hãy tiếp tục nhịp gõ của riêng mình.</p>
      </div>
      
      <form className="login-form register-form" onSubmit={handleSubmit} noValidate data-node-id="3:665">
        <div className="login-field" data-node-id="3:666">
          <label htmlFor="register-name" data-node-id="3:667">Họ và tên</label>
          <div className={`login-input-wrap${errors.name ? " tt-field-invalid" : ""}`} data-node-id="3:668">
            <IconUser size={17} aria-hidden="true" data-node-id="3:669" />
            <input 
              id="register-name" 
              name="name" 
              type="text" 
              autoComplete="name" 
              placeholder="Nhập họ và tên" 
              maxLength={150}
              onBlur={handleBlur}
              onChange={() => clearErr("name")}
              required 
              data-node-id="3:671" 
            />
          </div>
          {errors.name && <span className="tt-field-error">{errors.name}</span>}
        </div>
        
        <div className="login-field" data-node-id="3:672">
          <label htmlFor="register-email" data-node-id="3:673">Email</label>
          <div className={`login-input-wrap${errors.email ? " tt-field-invalid" : ""}`} data-node-id="3:674">
            <IconMail size={17} aria-hidden="true" data-node-id="3:675" />
            <input 
              id="register-email" 
              name="email" 
              type="email" 
              autoComplete="email" 
              placeholder="Nhập địa chỉ email của bạn" 
              maxLength={190}
              onBlur={handleBlur}
              onChange={() => clearErr("email")}
              required 
              data-node-id="3:677" 
            />
          </div>
          {errors.email && <span className="tt-field-error">{errors.email}</span>}
        </div>
        
        <div className="login-field" data-node-id="3:678">
          <label htmlFor="register-password" data-node-id="3:679">Mật khẩu</label>
          <div className={`login-input-wrap${errors.password ? " tt-field-invalid" : ""}`} data-node-id="3:680">
            <IconLock size={17} aria-hidden="true" data-node-id="3:681" />
            <input 
              id="register-password" 
              name="password" 
              type={showPassword ? "text" : "password"} 
              autoComplete="new-password" 
              minLength={8} 
              placeholder="Nhập mật khẩu" 
              onBlur={handleBlur}
              onChange={() => clearErr("password")}
              required 
              data-node-id="3:683" 
            />
            <button 
              className="login-password-toggle" 
              type="button" 
              onClick={() => setShowPassword((shown) => !shown)} 
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} 
              data-node-id="3:684"
            >
              {showPassword ? <IconEyeOff size={17} /> : <IconEye size={17} />}
            </button>
          </div>
          {errors.password && <span className="tt-field-error">{errors.password}</span>}
        </div>
        
        <div className="login-field" data-node-id="3:686">
          <label htmlFor="register-password-confirmation" data-node-id="3:687">Nhập lại mật khẩu</label>
          <div className={`login-input-wrap${errors.passwordConfirmation ? " tt-field-invalid" : ""}`} data-node-id="3:688">
            <IconLock size={17} aria-hidden="true" data-node-id="3:689" />
            <input 
              id="register-password-confirmation" 
              name="passwordConfirmation" 
              type={showConfirmation ? "text" : "password"} 
              autoComplete="new-password" 
              minLength={8} 
              placeholder="Nhập mật khẩu" 
              onBlur={handleBlur}
              onChange={() => clearErr("passwordConfirmation")}
              required 
              data-node-id="3:691" 
            />
            <button 
              className="login-password-toggle" 
              type="button" 
              onClick={() => setShowConfirmation((shown) => !shown)} 
              aria-label={showConfirmation ? "Ẩn mật khẩu nhập lại" : "Hiện mật khẩu nhập lại"} 
              data-node-id="3:692"
            >
              {showConfirmation ? <IconEyeOff size={17} /> : <IconEye size={17} />}
            </button>
          </div>
          {errors.passwordConfirmation && <span className="tt-field-error">{errors.passwordConfirmation}</span>}
        </div>
        
        <button className="login-submit" type="submit" disabled={isLoading} data-node-id="3:694">
          <span data-node-id="3:695">{isLoading ? "ĐANG TẠO TÀI KHOẢN..." : "ĐĂNG KÍ"}</span>
          <IconArrowUpRight size={19} data-node-id="3:696" />
        </button>

        {/* Checkbox đồng ý điều khoản */}
        <label className="register-terms-label">
          <input
            type="checkbox"
            className="register-terms-check"
            checked={agreedTerms}
            onChange={(e) => setAgreedTerms(e.target.checked)}
          />
          <span>
            Tôi đã đọc và đồng ý với{' '}
            <Link to="/chinh-sach/dieu-khoan-su-dung" target="_blank" rel="noopener noreferrer" className="register-terms-link" onClick={(e) => e.stopPropagation()}>
              Điều khoản sử dụng
            </Link>
            {' '}và{' '}
            <Link to="/chinh-sach/chinh-sach-bao-mat" target="_blank" rel="noopener noreferrer" className="register-terms-link" onClick={(e) => e.stopPropagation()}>
              Chính sách bảo mật
            </Link>
            {' '}của 8ThreadTech
          </span>
        </label>

        {notice && <p className="register-notice" role="status" aria-live="polite">{notice}</p>}
      </form>
      
      <div className="login-divider" data-node-id="3:698">
        <span data-node-id="3:700" />
        <small data-node-id="3:701">hoặc tiếp tục với</small>
        <span data-node-id="3:702" />
      </div>
      
      <button className="login-google" type="button" onClick={handleGoogleSignup} data-node-id="3:703">
        <strong data-node-id="3:704">G</strong>
        <span data-node-id="3:705">Google</span>
      </button>
      
      <p className="login-signup register-login-link" data-node-id="3:706">
        <span data-node-id="3:707">Đã có tài khoản? </span>
        <a href="/dang-nhap">
          Đăng nhập ngay <IconArrowUpRight size={13} />
        </a>
      </p>
    </section>
  );
}
