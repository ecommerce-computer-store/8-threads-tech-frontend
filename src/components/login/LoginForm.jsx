
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IconArrowUpRight,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
} from "@tabler/icons-react";
import { authService } from "../../services/authService";
import { GoogleLogin } from "@react-oauth/google";
import { validateEmail } from "../../utils/validation";

export default function LoginForm({ notice, onNotice }) {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [lockInfo, setLockInfo] = useState(null); // { reason, supportEmail }
  const [errors, setErrors] = useState({});

  const validateField = (name, value) => {
    if (name === "email") return validateEmail(value);
    if (name === "password") return !value ? "Vui lòng nhập mật khẩu." : "";
    return "";
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const clearErr = (name) => {
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const navigate = useNavigate();

  // Lấy role của user
  const getUserRole = (user) => {
    if (
      user?.roles?.includes("ADMIN") ||
      user?.role === "ADMIN" ||
      user?.roleName === "ADMIN"
    ) {
      return "ADMIN";
    }

    return "CUSTOMER";
  };

  // Điều hướng theo role
  const navigateByRole = (user) => {
    if (getUserRole(user) === "ADMIN") {
      navigate("/admin", { replace: true });
    } else {
      navigate("/ban-phim", { replace: true });
    }
  };

  // Nếu đã đăng nhập thì không cần vào trang đăng nhập
  useEffect(() => {
    const token = authService.getToken();
    const user = authService.getCurrentUser();

    if (token && user) {
      navigateByRole(user);
    }
  }, [navigate]);

  // Lỗi 403 có data.code = ACCOUNT_LOCKED thì hiện hộp lý do khóa
  const showLockedIfAny = (err) => {
    const data = err.response?.data?.data;
    if (data?.code !== "ACCOUNT_LOCKED") return false;
    setLockInfo({ reason: data.reason, supportEmail: data.supportEmail });
    onNotice("");
    return true;
  };

  // Đăng nhập bằng email và mật khẩu
  const handleSubmit = async (event) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    const nextErrors = {
      email: validateField("email", email),
      password: validateField("password", password),
    };
    setErrors(nextErrors);
    const firstErr = Object.values(nextErrors).find(Boolean);
    if (firstErr) {
      onNotice(firstErr);
      return;
    }

    setIsLoading(true);
    onNotice("");
    setLockInfo(null);
    setUnverifiedEmail("");

    try {
      const response = await authService.login({
        email,
        password,
      });

      onNotice(response?.message || "Đăng nhập thành công!");

      const user = response?.data?.user;

      setTimeout(() => {
        navigateByRole(user);
      }, 800);
    } catch (err) {
      if (showLockedIfAny(err)) return;
      const msg =
        err.message || "Đăng nhập thất bại. Vui lòng thử lại.";

      onNotice(msg);

      if (
        msg.toLowerCase().includes("kích hoạt") ||
        msg.toLowerCase().includes("otp")
      ) {
        setUnverifiedEmail(email);
        sessionStorage.setItem("pending_otp_email", email);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Đăng nhập bằng Google
  const handleGoogleLogin = async (credentialResponse) => {
    const idToken = credentialResponse?.credential;

    if (!idToken) {
      onNotice("Không lấy được Google ID Token.");
      return;
    }

    setIsLoading(true);
    onNotice("");
    setLockInfo(null);

    try {
      const response = await authService.googleLogin(idToken);

      onNotice(
        response?.message || "Đăng nhập Google thành công!"
      );

      const user = response?.data?.user;

      setTimeout(() => {
        navigateByRole(user);
      }, 800);
    } catch (err) {
      if (showLockedIfAny(err)) return;
      console.error("[Google] Lỗi đăng nhập:", err);
      console.error("[Google] Response lỗi:", err.response?.data);

      onNotice(
        err.response?.data?.message ||
        err.message ||
        "Đăng nhập Google thất bại."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      className="login-card"
      aria-labelledby="login-heading"
      data-node-id="3:593"
    >
      <div className="login-card-heading" data-node-id="3:594">
        <h2 id="login-heading" data-node-id="3:595">
          ĐĂNG NHẬP
        </h2>

        <p data-node-id="3:596">
          Chào mừng bạn trở lại. Hãy tiếp tục nhịp gõ của riêng mình.
        </p>
      </div>

      <form
        className="login-form"
        onSubmit={handleSubmit}
        noValidate
        data-node-id="3:597"
      >
        <div className="login-field" data-node-id="3:598">
          <label htmlFor="login-email" data-node-id="3:599">
            Email
          </label>

          <div className={`login-input-wrap${errors.email ? " tt-field-invalid" : ""}`} data-node-id="3:600">
            <IconMail size={17} aria-hidden="true" />

            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Nhập địa chỉ email của bạn"
              onBlur={handleBlur}
              onChange={() => clearErr("email")}
              required
              data-node-id="3:603"
            />
          </div>
          {errors.email && <span className="tt-field-error">{errors.email}</span>}
        </div>

        <div className="login-field" data-node-id="3:604">
          <label htmlFor="login-password" data-node-id="3:605">
            Mật khẩu
          </label>

          <div className={`login-input-wrap${errors.password ? " tt-field-invalid" : ""}`} data-node-id="3:606">
            <IconLock size={17} aria-hidden="true" />

            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              onBlur={handleBlur}
              onChange={() => clearErr("password")}
              required
              data-node-id="3:609"
            />

            <button
              className="login-password-toggle"
              type="button"
              onClick={() =>
                setShowPassword((shown) => !shown)
              }
              aria-label={
                showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
              }
              data-node-id="3:610"
            >
              {showPassword ? (
                <IconEyeOff size={17} />
              ) : (
                <IconEye size={17} />
              )}
            </button>
          </div>
          {errors.password && <span className="tt-field-error">{errors.password}</span>}
        </div>

        <div className="login-options" data-node-id="3:612">
          <label className="login-remember" data-node-id="3:613">
            <input
              type="checkbox"
              defaultChecked
              data-node-id="3:614"
            />

            <span data-node-id="3:617">
              Ghi nhớ đăng nhập
            </span>
          </label>

          <Link to="/quen-mat-khau" data-node-id="3:618">
            Quên mật khẩu?
          </Link>
        </div>

        <button
          className="login-submit"
          type="submit"
          disabled={isLoading}
          data-node-id="3:619"
        >
          <span data-node-id="3:620">
            {isLoading ? "ĐANG ĐĂNG NHẬP..." : "ĐĂNG NHẬP"}
          </span>

          <IconArrowUpRight size={19} />
        </button>

        <p
          className="login-notice"
          role="status"
          aria-live="polite"
        >
          {notice}
        </p>
        {lockInfo && (
          <div className="login-locked" role="alert">
            <strong>Tài khoản của bạn đã bị khóa</strong>
            <p>
              Lý do: {lockInfo.reason || "Không có lý do cụ thể."}
            </p>
            <small>
              Nếu bạn cho rằng đây là nhầm lẫn, vui lòng liên hệ{" "}
              <a href={`mailto:${lockInfo.supportEmail}?subject=Yêu cầu mở khóa tài khoản`}>
                {lockInfo.supportEmail}
              </a>
            </small>
          </div>
        )}

        {unverifiedEmail && (
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="login-submit"
              style={{
                background: "transparent",
                border: "1px solid var(--accent, #3b82f6)",
                color: "var(--accent, #3b82f6)",
                cursor: "pointer",
              }}
              onClick={() =>
                navigate("/xac-thuc-otp", {
                  state: { email: unverifiedEmail },
                })
              }
            >
              <span>XÁC THỰC MÃ OTP NGAY</span>
              <IconArrowUpRight size={18} />
            </button>
          </div>
        )}
      </form>

      <div className="login-divider" data-node-id="3:623">
        <span data-node-id="3:625" />
        <small data-node-id="3:626">
          hoặc tiếp tục với
        </small>
        <span data-node-id="3:627" />
      </div>

      <div className="login-google">
        <GoogleLogin
          onSuccess={handleGoogleLogin}
          onError={() =>
            onNotice("Không thể đăng nhập bằng Google.")
          }
          theme="outline"
          size="large"
          text="signin_with"
          shape="rectangular"
          width="300"
        />
      </div>

      <p className="login-signup" data-node-id="3:631">
        <span data-node-id="3:632">
          Chưa có tài khoản?{" "}
        </span>

        <Link to="/dang-ky">
          Đăng ký ngay <IconArrowUpRight size={13} />
        </Link>
      </p>
    </section>
  );
}
