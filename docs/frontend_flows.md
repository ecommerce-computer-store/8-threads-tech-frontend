# Tài liệu phân tích luồng thao tác Frontend — 8ThreadTech

> Tài liệu này mô tả chính xác các luồng thao tác người dùng (click, nhập liệu, điều hướng), API gọi, validation và hằng số nghiệp vụ đang được cài đặt trong mã nguồn Frontend (`src/`). Mọi khẳng định đều gắn với `file:dòng` thực tế.

---

# BƯỚC 0: Tổng quan hệ thống Frontend

## 1. Công nghệ Frontend
- **Framework & Build:** React `^19.2.7` (`package.json:21`), Vite `^8.1.0` (`package.json:28`), `@vitejs/plugin-react` (`package.json:26`).
- **Router:** `react-router-dom` `^7.18.5` sử dụng `BrowserRouter`, `Routes`, `Route`, `Outlet`, `Link`, `Navigate` (`src/App.jsx:2`). Ngoài ra có `SpaNavigationHandler` bắt sự kiện click thẻ `<a href="/...">` nội bộ để điều hướng bằng `navigate(href)` (`src/components/common/SpaNavigationHandler.jsx:8-56`).
- **State Management:**
  - React local state (`useState`, `useEffect`, `useMemo`, `useRef`) và Context API (`CartProvider` / `useCart` trong `src/hooks/useCart.jsx`).
  - Server-state caching: `@tanstack/react-query` `^5.108.2` (`src/main.jsx:4,12,16`; dùng trong `src/hooks/useProducts.js:40-82`).
  - Lưu trữ trình duyệt: `localStorage` (`accessToken`, `tokenType`, `currentUser`, `parentCategories`, `cached_user_addresses`, `cached_user_orders`, `8threadtech-admin-settings`) và `sessionStorage` (`pending_otp_email`, `selected_cart_item_ids`, `pendingPaymentOrderCode`, `thread_chat_conversation_id`).
- **Thư viện UI & Animation:**
  - `@tabler/icons-react` `3.44.0` (`package.json:16`), CSS thuần theo từng trang/module (`src/styles/*.css`, `src/pages/admin/*.css`, `src/components/admin/AdminSidebar.css`), `@fontsource-variable/inter` (`package.json:13`).
  - `gsap` `^3.15.1` & `@gsap/react` `^2.1.2` (`package.json:14,20`).
- **Xác thực Google:** `@react-oauth/google` `^0.13.5` (`package.json:15`, `src/main.jsx:3,17`).
- **Thư viện gọi API:** `axios` `^1.21.1` (`package.json:18`, cấu hình tập trung tại `src/services/api.js:4-64`).

## 2. Bảng Route

| Đường dẫn | Component / Page | Actor được phép truy cập | Cơ chế chặn quyền (Guard) | file:dòng |
|---|---|---|---|---|
| `/admin/login` | `AdminLoginPage` | Guest / Admin | Không bọc guard; nếu đã có token & `user.role` là `ADMIN`/`ROLE_ADMIN` tự redirect `/admin` | `src/App.jsx:67`, `src/pages/admin/AdminLoginPage.jsx:42-48` |
| `/admin` | `AdminDashboard` | Admin | `<AdminRoute>`: kiểm tra `authService.getToken()` và `authService.isAdmin(user)`, sai redirect `/admin/login` | `src/App.jsx:68`, `src/components/admin/AdminRoute.jsx:8-17` |
| `/admin/dashboard` | `AdminDashboard` | Admin | `<AdminRoute>` | `src/App.jsx:69` |
| `/admin/products` | `AdminProductManagement` | Admin | `<AdminRoute>` | `src/App.jsx:70` |
| `/admin/categories` | `AdminCategoryManagement` | Admin | `<AdminRoute>` | `src/App.jsx:71` |
| `/admin/orders` | `AdminOrderManagement` | Admin | `<AdminRoute>` | `src/App.jsx:72` |
| `/admin/customers` | `AdminCustomerManagement` | Admin | `<AdminRoute>` | `src/App.jsx:73` |
| `/admin/promotions` | `AdminPromotionManagement` | Admin | `<AdminRoute>` | `src/App.jsx:74` |
| `/admin/statistics` | `AdminStatistics` | Admin | `<AdminRoute>` | `src/App.jsx:75` |
| `/admin/logs` | `AdminJournal` | Admin | `<AdminRoute>` | `src/App.jsx:76` |
| `/admin/settings` | `AdminSettings` | Admin | `<AdminRoute>` | `src/App.jsx:77` |
| `/admin/help` | `AdminHelp` | Admin | `<AdminRoute>` | `src/App.jsx:78` |
| `/admin/profile` | `AdminProfile` | Admin | `<AdminRoute>` | `src/App.jsx:79` |
| `/admin/after-sales` | `AdminAfterSalesManagement` | Admin | `<AdminRoute>` | `src/App.jsx:80` |
| `/` | `LandingPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:83-85` |
| `/ban-phim`, `/keycap`, `/phu-kien`, `/san-pham` | `ProductList` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:86-89` |
| `/ban-phim/:id`, `/keycap/:id`, `/phu-kien/:id`, `/san-pham/:id` | `ProductDetailPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:90-93` |
| `/dang-nhap` | `LoginPage` (trong `Layout`) | Guest (tự redirect nếu đã login) | Không có guard; `LoginForm` tự redirect theo role nếu đã có token & user | `src/App.jsx:96`, `src/components/login/LoginForm.jsx:45-52` |
| `/dang-ky` | `RegisterPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:97` |
| `/quen-mat-khau` | `ForgotPasswordPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:98` |
| `/xac-thuc-otp`, `/otp` | `OtpPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:99-100` |
| `/gio-hang` | `CartPage` (trong `Layout`) | Customer | `<CustomerRoute>`: thiếu token → `/dang-nhap`; `isAdminUser` → `/admin` | `src/App.jsx:103-104`, `src/components/common/CustomerRoute.jsx:9-21` |
| `/thanh-toan` | `CheckoutPage` (trong `Layout`) | Customer | `<CustomerRoute>` + `useEffect` check `authService.getToken()` | `src/App.jsx:105`, `src/pages/CheckoutPage.jsx:49-53` |
| `/hoan-tat` | `OrderCompletePage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:106` |
| `/don-hang` | `OrdersPage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:107` |
| `/don-hang/:id` | `OrderDetailPage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:108` |
| `/ho-so` | `ProfilePage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:109` |
| `/so-dia-chi` | `AddressBookPage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:110` |
| `/doi-mat-khau` | `ChangePasswordPage` (trong `Layout`) | Customer | `<CustomerRoute>` | `src/App.jsx:111` |
| `/ve-8threads-team` | `TeamPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:114` |
| `/chinh-sach`, `/chinh-sach/:slug` | `PoliciesPage`, `PolicyDetailPage` (trong `Layout`) | Guest / Customer / Admin | Không có guard (công khai) | `src/App.jsx:115-116` |

## 3. Cách xử lý đăng nhập, token và lỗi xác thực
- **Nơi lưu token:** `localStorage` lưu 3 key: `accessToken`, `tokenType` (mặc định `"Bearer"`), `currentUser` (JSON) (`src/services/authService.js:57-70, 128-141`). Mỗi request qua `api` interceptor tự gắn header `Authorization: ${tokenType} ${token}` (`src/services/api.js:13-20`).
- **Đồng bộ phiên khi mở app:** `App.jsx:47-57` kiểm tra `authService.getToken()`, gọi `userService.getMyProfile()` (`GET /api/users/me`) để cập nhật `localStorage.currentUser` và phát sự kiện `"auth:state-change"`.
- **Hành vi khi token hết hạn / API trả 401 hoặc 403:**
  - Interceptor `src/services/api.js:32-62` **không** có cơ chế tự động refresh token hoặc tự động logout khi nhận 401/403; chỉ chuẩn hóa `error.message` từ `responseData.message || responseData.error`.
  - Chỉ có 2 component riêng lẻ tự kiểm tra `error?.response?.status === 401` để gọi `authService.logout("/dang-nhap")`: `ReturnRequestModal.jsx:160-163` và `ReviewModal.jsx:125-128`.
- **Hành vi khi tài khoản bị khóa:**
  - Trong `LoginForm.jsx:55-61, 90, 134`: khi `POST /api/auth/login` hoặc `POST /api/auth/google` trả về `err.response?.data?.data?.code === "ACCOUNT_LOCKED"`, giao diện hiển thị hộp thông báo `"Tài khoản của bạn đã bị khóa"`, `"Lý do: {lockInfo.reason || 'Không có lý do cụ thể.'}"` và link `mailto:{lockInfo.supportEmail}` (`LoginForm.jsx:265-278`).

## 4. Layout / Menu / Navbar của từng Actor

### A. Storefront Navbar (`src/components/common/Navbar.jsx:195-396`) — Guest & Customer & Admin (khi xem storefront)
- **Logo `8ThreadTech`:** `<a href="/">` (`Navbar.jsx:196-203`) → `/`
- **Menu danh mục động (`categories` từ `GET /api/categories/parents`):** `<Link to="/{category.slug}">` (`Navbar.jsx:206-219`)
- **Về 8Threads Team:** `<a href="/ve-8threads-team">` (`Navbar.jsx:221-227`)
- **Thanh tìm kiếm (`navbar-search`):** Toggle mở input `#navbar-search-input` (`Navbar.jsx:231-356`) → dropdown gợi ý `/san-pham/{id}` hoặc submit `/ban-phim?q=...&che-do=ai`
- **Giỏ hàng:** `<a href="/gio-hang">` kèm badge `cartCount` (`Navbar.jsx:358-365`)
- **Trang quản trị (chỉ hiện khi `isLoggedIn && isAdmin`):** `<Link to="/admin">` (`Navbar.jsx:367-375`)
- **Tài khoản:** Nếu `isLoggedIn` → `<Link to="/ho-so">` (`Navbar.jsx:377-385`); nếu chưa đăng nhập → `<Link to="/dang-nhap">` (`Navbar.jsx:386-394`)

### B. Customer Account Sidebars
- **`ProfileSidebar.jsx:42-64` (dùng tại `/ho-so`, `/doi-mat-khau`):**
  - Nếu `isAdmin`: `<a href="/admin">Trang quản trị</a>`
  - `Hồ sơ cá nhân` → `/ho-so`
  - `Đơn hàng của tôi` → `/don-hang`
  - `Sổ địa chỉ` → `/so-dia-chi`
  - `Đổi mật khẩu` → `/doi-mat-khau`
  - `<button>Đăng xuất</button>` → `authService.logout("/dang-nhap")`
- **`AddressSidebar.jsx:30-37` (dùng tại `/so-dia-chi`):** Tương tự `ProfileSidebar` nhưng **không có** mục `Trang quản trị` cho admin.
- **`OrdersSidebar` (`src/pages/OrdersPage.jsx:47-62`, `src/components/order/OrderDetailMain.jsx:49-64`):** Tương tự `AddressSidebar` (Hồ sơ cá nhân `/ho-so`, Đơn hàng của tôi `/don-hang`, Sổ địa chỉ `/so-dia-chi`, Đổi mật khẩu `/doi-mat-khau`, nút Đăng xuất).

### C. Storefront Footer (`src/components/landing/Footer.jsx:30-78`) — Toàn bộ các trang Storefront
- Brand `8ThreadTech` → `#top`
- Cột **KHÁM PHÁ:** `Bàn phím` (`/ban-phim`), `Keycap` (`#space`), `Phụ kiện` (`#space`), `Về 8Threads Team` (`/ve-8threads-team`)
- Cột **HỖ TRỢ:** `Hướng dẫn mua hàng` (`#order`), `Chính sách bảo hành` (`/chinh-sach/quy-dinh-bao-hanh`), `Vận chuyển & đổi trả` (`/chinh-sach/chinh-sach-van-chuyen-va-kiem-hang`), `Chính sách & Điều khoản` (`/chinh-sach`)
- Cột **KẾT NỐI VỚI CHÚNG TÔI:** `mailto:hello@8threadtech.vn`
- Footer bottom: `Điều khoản sử dụng` (`/chinh-sach/dieu-khoan-su-dung`), `Chính sách bảo mật` (`/chinh-sach/chinh-sach-bao-mat`)

### D. Admin Sidebar (`src/components/admin/AdminSidebar.jsx:25-35, 97-196`) — Actor Admin (`/admin/*`)
- **Logo `8ThreadTech`:** `<Link to="/admin">`
- **Menu `QUẢN LÝ`:**
  1. `Tổng quan` → `/admin`
  2. `Sản phẩm` → `/admin/products`
  3. `Danh mục` → `/admin/categories`
  4. `Đơn hàng` → `/admin/orders` (badge số đơn `PENDING` từ `GET /api/admin/orders?page=0&size=1&status=PENDING`)
  5. `Yêu cầu trả hàng` → `/admin/after-sales` (badge số yêu cầu `PENDING` từ `GET /api/admin/after-sales/returns?status=PENDING`)
  6. `Khách hàng` → `/admin/customers`
  7. `Khuyến mãi` → `/admin/promotions`
  8. `Thống kê` → `/admin/statistics`
  9. `Nhật kí` → `/admin/logs`
- **Menu dưới cùng (`admin-sidebar-bottom`):**
  - `Về cửa hàng` → `/`
  - `Trung tâm trợ giúp` → `/admin/help`
  - `Cài đặt` → `/admin/settings`
  - `Đăng xuất` → `<button>` gọi `authService.logout("/dang-nhap")`
  - Profile card → `/admin/profile`

---

# BƯỚC 1: Mô tả từng Use Case

## UC01 – Đăng ký tài khoản (OTP)
- **Trạng thái cài đặt:** ĐẦY ĐỦ (đăng ký email/mật khẩu + xác thực OTP 6 số; nút Google trên form đăng ký chưa cài đặt).
- **Actor truy cập được (theo code):** Guest / Customer / Admin (route công khai).
- **Route / màn hình / component:** `/dang-ky` → `RegisterPage` → `RegisterForm` (`src/App.jsx:97`, `src/pages/RegisterPage.jsx:6-18`, `src/components/login/RegisterForm.jsx:6-197`); `/xac-thuc-otp`, `/otp` → `OtpPage` → `OtpVerificationForm` (`src/App.jsx:99-100`, `src/pages/OtpPage.jsx:6-18`, `src/components/login/OtpVerificationForm.jsx:6-203`).
- **Điều kiện hiển thị:** Luôn hiển thị. Trên `OtpVerificationForm.jsx:136-150`, ô nhập email chỉ hiển thị khi `!initialEmail` (không có `location.state?.email`, `sessionStorage.getItem("pending_otp_email")` hay `?email=`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập Họ tên, Email, Mật khẩu, Xác nhận mật khẩu và tick đồng ý điều khoản trên `/dang-ky` | Cập nhật state `name`, `email`, `password`, `passwordConfirmation`, `agreedTerms` | — | `src/components/login/RegisterForm.jsx:69-173` |
| 2 | Nhấn nút `"ĐĂNG KÍ"` | Kiểm tra validation; nút đổi trạng thái đang gửi (`loading = true`) | `POST /api/auth/register` với `{ fullName, email, password }` | `src/components/login/RegisterForm.jsx:19-45`, `src/services/authService.js:11-19` |
| 3 | (API thành công) | Lưu `sessionStorage.setItem("pending_otp_email", email)`, hiện notice `"Đăng ký thành công! Đang chuyển đến trang xác thực OTP..."`, sau `1000ms` chuyển sang `/xac-thuc-otp` kèm `state: { email }` | — | `src/components/login/RegisterForm.jsx:41-45` |
| 4 | Nhập 6 chữ số OTP vào 6 ô (hỗ trợ auto-focus ô tiếp theo, Backspace lùi ô, paste 6 số) | Cập nhật mảng `otp` 6 phần tử; đếm ngược `countdown` từ `60s` | — | `src/components/login/OtpVerificationForm.jsx:8-70` |
| 5 | Nhấn nút `"XÁC NHẬN"` | Nút disable khi `loading`; kiểm tra độ dài OTP và email | `POST /api/auth/verify-email` với `{ email, otp, purpose: "REGISTER" }` | `src/components/login/OtpVerificationForm.jsx:82-105`, `src/services/authService.js:24-32` |
| 6 | (API thành công) | Xóa `sessionStorage.pending_otp_email`, hiện notice `"Xác thực email thành công! Đang chuyển đến đăng nhập..."`, sau `1200ms` chuyển `/dang-nhap` | — | `src/components/login/OtpVerificationForm.jsx:107-111` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Họ tên, Email, Mật khẩu, Nhập lại MK | HTML5 `required`, `type="email"`, `minLength={8}` | Trình duyệt hiển thị tooltip HTML5 mặc định | `src/components/login/RegisterForm.jsx:75,88,91,106,108,132,134` |
| Nhập lại mật khẩu | `password !== passwordConfirmation` | `"Mật khẩu nhập lại chưa khớp."` | `src/components/login/RegisterForm.jsx:21-24` |
| Mật khẩu | `password.length < 8` | `"Mật khẩu phải có ít nhất 8 ký tự."` | `src/components/login/RegisterForm.jsx:26-29` |
| Đồng ý điều khoản | `!agreedTerms` | `"Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật trước khi đăng ký."` | `src/components/login/RegisterForm.jsx:31-34` |
| Mã OTP | `otpCode.length < 6` | `"Vui lòng nhập đủ 6 chữ số mã OTP."` | `src/components/login/OtpVerificationForm.jsx:87-90` |
| Email (trên trang OTP) | `!email` | `"Không tìm thấy thông tin email. Vui lòng nhập email của bạn."` | `src/components/login/OtpVerificationForm.jsx:92-95` |

### Luồng thay thế / ngoại lệ
- **Gửi lại mã OTP:** Khi `countdown === 0`, nhấn `"Gửi lại mã"` → reset `countdown = 60` và gọi `POST /api/auth/resend-otp` với `{ email }` (`src/components/login/OtpVerificationForm.jsx:73-76, 174-180`, `src/services/authService.js:37-43`).
- **Lỗi API đăng ký:** Hiện notice `err.message || "Đăng ký thất bại. Vui lòng kiểm tra lại thông tin."` (`src/components/login/RegisterForm.jsx:46-48`).
- **Lỗi API OTP:** Hiện notice `err.message || "Mã OTP không chính xác hoặc đã hết hạn."` (`src/components/login/OtpVerificationForm.jsx:112-114`).

### Điểm cần lưu ý
- Nút `"Google"` trên `RegisterForm.jsx:53-55, 184-187` chưa gắn OAuth, click chỉ hiện thông báo `"Đăng ký bằng Google đang phát triển."`.

---

## UC02 – Đăng nhập
- **Trạng thái cài đặt:** ĐẦY ĐỦ (Email/Mật khẩu, Google OAuth, trang đăng nhập Admin riêng).
- **Actor truy cập được (theo code):** Guest (Customer & Admin tại `/dang-nhap`; Admin tại `/admin/login`).
- **Route / màn hình / component:** `/dang-nhap` → `LoginPage` → `LoginForm` (`src/App.jsx:96`, `src/components/login/LoginForm.jsx:14-337`); `/admin/login` → `AdminLoginPage` (`src/App.jsx:67`, `src/pages/admin/AdminLoginPage.jsx:34-165`).
- **Điều kiện hiển thị:**
  - `LoginForm.jsx:45-52`: Nếu đã có token và user → tự động điều hướng theo role (`/admin` hoặc `/ban-phim`).
  - `AdminLoginPage.jsx:42-48`: Nếu có token và `user.role === 'ADMIN' || user.role === 'ROLE_ADMIN'` → tự động `navigate('/admin', { replace: true })`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập `email`, `password` trên `/dang-nhap` | Cập nhật input; có nút ẩn/hiện mật khẩu | — | `src/components/login/LoginForm.jsx:176-225` |
| 2 | Nhấn `"ĐĂNG NHẬP"` | `loading = true` | `POST /api/auth/login` với `{ email, password }` | `src/components/login/LoginForm.jsx:64-78`, `src/services/authService.js:48-75` |
| 3 | (API thành công) | Lưu `accessToken`, `tokenType`, `currentUser` vào `localStorage`, phát `"auth:state-change"`, hiện notice `response?.message || "Đăng nhập thành công!"`, sau `800ms` chuyển `/admin` (nếu admin) hoặc `/ban-phim` | — | `src/components/login/LoginForm.jsx:23-42, 82-88`, `src/services/authService.js:57-72` |
| 4 | (Hoặc) Nhấn nút Google Login | Mở popup Google OAuth lấy `credentialResponse.credential` | `POST /api/auth/google` với `{ idToken }` | `src/components/login/LoginForm.jsx:109-146, 312-324`, `src/services/authService.js:120-146` |
| 5 | (Hoặc) Admin nhập `email`, `password` tại `/admin/login` và nhấn `"Đăng nhập"` | Kiểm tra `isAdminUser(user)`; nếu hợp lệ chuyển `/admin` | `POST /api/auth/login` với `{ email, password }` | `src/pages/admin/AdminLoginPage.jsx:55-81` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `LoginForm` email & password | HTML5 `required`, `type="email"` | Tooltip trình duyệt | `src/components/login/LoginForm.jsx:180, 183, 203` |
| Google Login | `!idToken` | `"Không lấy được Google ID Token."` | `src/components/login/LoginForm.jsx:112-115` |
| `AdminLoginPage` | `!form.email.trim() \|\| !form.password` (nút `disabled` khi trống) | Không hiện text lỗi; nút bị vô hiệu hóa | `src/pages/admin/AdminLoginPage.jsx:57, 150` |

### Luồng thay thế / ngoại lệ
- **Tài khoản bị khóa (`ACCOUNT_LOCKED`):** `err.response?.data?.data?.code === "ACCOUNT_LOCKED"` → hiện box `"Tài khoản của bạn đã bị khóa"`, `"Lý do: {lockInfo.reason || 'Không có lý do cụ thể.'}"` và link `mailto:{lockInfo.supportEmail}` (`src/components/login/LoginForm.jsx:55-61, 265-278`).
- **Chưa xác thực OTP:** Nếu `msg.toLowerCase()` chứa `"kích hoạt"` hoặc `"otp"` → lưu `sessionStorage.setItem("pending_otp_email", email)` và hiện nút `"XÁC THỰC MÃ OTP NGAY"` dẫn tới `/xac-thuc-otp` (`src/components/login/LoginForm.jsx:96-102, 280-301`).
- **Admin login không có quyền:** Nếu `!user || !isAdminUser(user)` → gọi `await authService.logout()` và hiện `"Tài khoản không có quyền truy cập trang quản trị."` (`src/pages/admin/AdminLoginPage.jsx:69-73`).

### Điểm cần lưu ý
- Checkbox `"Ghi nhớ đăng nhập"` (`src/components/login/LoginForm.jsx:228-238`) là UI tĩnh (`defaultChecked`), không gắn state hay xử lý logic.
- `AdminLoginPage.jsx:45` trong `useEffect` chỉ kiểm tra `user.role === 'ADMIN' || user.role === 'ROLE_ADMIN'` thay vì dùng `isAdminUser(user)`.

---

## UC03 – Đăng xuất
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer, Admin.
- **Route / màn hình / component:** `ProfileSidebar.jsx:61-64`, `AddressSidebar.jsx:34-37`, `OrdersPage.jsx:56-60`, `OrderDetailMain.jsx:58-62`, `AdminSidebar.jsx:166-174`.
- **Điều kiện hiển thị:** Hiển thị trong sidebar của các trang yêu cầu đăng nhập (`CustomerRoute` / `AdminRoute`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn nút `"Đăng xuất"` trên sidebar | Gọi `authService.logout("/dang-nhap")` | `POST /api/auth/logout` | `src/services/authService.js:192-194` |
| 2 | (Trong `finally`) | Xóa `accessToken`, `tokenType`, `currentUser` (`localStorage`) và `pending_otp_email` (`sessionStorage`), phát `"auth:state-change"`, chuyển `window.location.href = "/dang-nhap"` | — | `src/services/authService.js:197-206` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| — | Không có | — | — |

### Luồng thay thế / ngoại lệ
- Nếu `POST /api/auth/logout` lỗi mạng, `catch` bỏ qua lỗi để `finally` vẫn dọn local state và điều hướng (`src/services/authService.js:195-197`).

### Điểm cần lưu ý
- `AdminSidebar.jsx:169` cũng redirect về `/dang-nhap` khi đăng xuất thay vì `/admin/login`.
- `Navbar.jsx` không có nút đăng xuất trực tiếp.

---

## UC04 – Quên mật khẩu
- **Trạng thái cài đặt:** ĐẦY ĐỦ (3 bước: Email → OTP → Mật khẩu mới).
- **Actor truy cập được (theo code):** Guest / Customer / Admin (route công khai).
- **Route / màn hình / component:** `/quen-mat-khau` → `ForgotPasswordPage` → `ForgotPasswordForm` (`src/App.jsx:98`, `src/pages/ForgotPasswordPage.jsx:6-18`, `src/components/login/ForgotPasswordForm.jsx:17-292`).
- **Điều kiện hiển thị:** Render theo `step`: `"email"` (`154-176`), `"otp"` (`178-214`), `"password"` (`216-265`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập `email` và nhấn `"GỬI YÊU CẦU"` | Đặt `countdown = 60`, hiện notice `res?.message \|\| "Mã OTP đã được gửi vào email của bạn."`, chuyển `step = "otp"` | `POST /api/auth/forgot-password` với `{ email }` | `src/components/login/ForgotPasswordForm.jsx:41-59`, `src/services/authService.js:151-154` |
| 2 | Nhập 6 số OTP và nhấn `"XÁC NHẬN MÃ"` | Chuyển `step = "password"` | `POST /api/auth/verify-reset-otp` với `{ email, otp }` | `src/components/login/ForgotPasswordForm.jsx:82-98`, `src/services/authService.js:159-162` |
| 3 | Nhập mật khẩu mới (`next`) và xác nhận (`confirmation`), nhấn `"XÁC NHẬN"` | Hiện `"Đặt lại mật khẩu thành công. Đang chuyển về trang đăng nhập..."`, sau `1200ms` gọi `navigate("/dang-nhap")` | `POST /api/auth/reset-password` với `{ email, otp, newPassword, confirmPassword }` | `src/components/login/ForgotPasswordForm.jsx:101-135`, `src/services/authService.js:167-175` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Email (Bước 1) | HTML5 `required`, `type="email"`; chặn nếu `loading \|\| countdown > 0` | Tooltip HTML5 | `src/components/login/ForgotPasswordForm.jsx:43, 162, 167` |
| OTP (Bước 2) | `otpCode.length < 6` | `"Vui lòng nhập đủ 6 chữ số mã OTP."` | `src/components/login/ForgotPasswordForm.jsx:85-88` |
| Mật khẩu mới (Bước 3) | `!/[A-Z]/.test` hoặc `!/[a-z]/.test` hoặc `!/\d/.test` hoặc `< 8` ký tự | `"Mật khẩu phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và chữ số."` | `src/components/login/ForgotPasswordForm.jsx:7-8, 105-108` |
| Xác nhận MK (Bước 3) | `passwords.next !== passwords.confirmation` | `"Mật khẩu xác nhận không khớp."` | `src/components/login/ForgotPasswordForm.jsx:109-112` |

### Luồng thay thế / ngoại lệ
- **Gửi lại mã (Bước 2):** Khi `countdown === 0`, nhấn `"Gửi lại mã"` gọi lại `sendCode` (`ForgotPasswordForm.jsx:200-206`).
- **Đổi email:** Nhấn `"← Đổi email khác"` quay lại `step = "email"` (`ForgotPasswordForm.jsx:277-287`).
- **OTP hết hạn ở bước 3:** Nếu `err.message` khớp `/otp/i` → tự động `setStep("otp")` (`ForgotPasswordForm.jsx:128`).

### Điểm cần lưu ý
- Không có.

---

## UC05 – Cập nhật thông tin cá nhân
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`). (Admin có màn hình riêng `AdminProfile` tại `/admin/profile` dùng chung `userService.updateProfile`).
- **Route / màn hình / component:** `/ho-so` → `ProfilePage` → `ProfileForm`, `ProfileSupporting`, `ProfileSidebar` (`src/App.jsx:109`, `src/pages/ProfilePage.jsx:26-140`, `src/components/profile/ProfileForm.jsx:3-77`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />` (`src/components/common/CustomerRoute.jsx:12-18`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở trang `/ho-so` | Tải trước từ `localStorage.currentUser`, sau đó đồng bộ dữ liệu từ server | `GET /api/users/me` | `src/pages/ProfilePage.jsx:12-24, 33-61`, `src/services/userService.js:7-10` |
| 2 | Chỉnh sửa `name`, `phone`, `birthday`, `gender`, `newsletter` | Cập nhật state `profile`, đặt `saved = false` | — | `src/pages/ProfilePage.jsx:63-67`, `src/components/profile/ProfileForm.jsx:23-62` |
| 3 | Nhấn `"LƯU THAY ĐỔI"` | Đặt `loading = true`, gửi dữ liệu | `PUT /api/users/me` với `{ fullName, phone, gender, receiveNewsletter, ...(dateOfBirth nếu khớp /^\d{4}-\d{2}-\d{2}$/) }` | `src/pages/ProfilePage.jsx:74-88`, `src/services/userService.js:15-18` |
| 4 | (API thành công) | `setSaved(true)`, cập nhật `originalProfile`, hiện toast `"Cập nhật thông tin cá nhân thành công!"` và dòng `"Thông tin hồ sơ đã được cập nhật."` | — | `src/pages/ProfilePage.jsx:89-91`, `src/components/profile/ProfileForm.jsx:73` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `name`, `email`, `phone` | HTML5 `required` | Tooltip HTML5 | `src/components/profile/ProfileForm.jsx:25, 29, 33` |
| `birthday` | Chỉ gửi nếu khớp `/^\d{4}-\d{2}-\d{2}$/` | Không báo lỗi nếu sai định dạng (chỉ bỏ qua trường) | `src/pages/ProfilePage.jsx:84-86` |

### Luồng thay thế / ngoại lệ
- **Hủy thay đổi:** Nhấn `"Hủy thay đổi"` → `resetProfile()` khôi phục về `originalProfile` (`ProfilePage.jsx:69-72`, `ProfileForm.jsx:66`).
- **Lỗi API:** Hiện toast `err.message || "Lỗi khi cập nhật hồ sơ"` (`ProfilePage.jsx:92-93`).

### Điểm cần lưu ý
- `ProfileForm.jsx:27-30` cho phép nhập sửa ô `email`, nhưng `handleSave` (`ProfilePage.jsx:78-86`) **không gửi `email`** lên `PUT /api/users/me`.
- Sau khi `updateProfile` thành công, `ProfilePage.jsx` không cập nhật lại `localStorage.currentUser`.

---

## UC06 – Quản lý địa chỉ giao hàng
- **Trạng thái cài đặt:** ĐẦY ĐỦ (Xem, Thêm, Sửa, Xóa, Đặt mặc định).
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/so-dia-chi` → `AddressBookPage` → `AddressPanel`, `AddressForm`, `AddressConfirmDelete`, `LocationPicker` (`src/App.jsx:110`, `src/pages/AddressBookPage.jsx:22-186`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`. `AddressForm` mở khi `isAdding || editingAddress`; `AddressConfirmDelete` mở khi `deletingAddress` (`AddressBookPage.jsx:169-183`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/so-dia-chi` | Hiển thị cache `cached_user_addresses` (nếu có) và tải lại từ server | `GET /api/users/addresses` | `src/pages/AddressBookPage.jsx:29-58`, `src/services/userService.js:23-26` |
| 2 | Nhấn `"THÊM ĐỊA CHỈ MỚI"` hoặc `"Chỉnh sửa"` | Mở modal `AddressForm`; `LocationPicker` tải danh sách tỉnh | `GET /api/locations/provinces` | `src/components/common/LocationPicker.jsx:30-38`, `src/services/locationService .js:10-20` |
| 3 | Chọn Tỉnh/Thành phố | `LocationPicker` reset `wardCode` và tải danh sách phường/xã | `GET /api/locations/provinces/{provinceCode}/wards` | `src/components/common/LocationPicker.jsx:40-56`, `src/services/locationService .js:27-39` |
| 4 | Nhập loại địa chỉ, người nhận, SĐT, địa chỉ chi tiết, checkbox mặc định và nhấn `"LƯU ĐỊA CHỈ"` | Đóng modal, gọi API và tải lại danh sách | `POST /api/users/addresses` hoặc `PUT /api/users/addresses/{id}` với `{ receiverName, addressType, receiverPhone, provinceCode, wardCode, addressLine, isDefault }` | `src/pages/AddressBookPage.jsx:60-86`, `src/services/userService.js:31-42` |
| 5 | Nhấn `"Đặt làm mặc định"` | Optimistic UI cập nhật mặc định và đưa lên đầu | `PUT /api/users/addresses/{id}/default` | `src/pages/AddressBookPage.jsx:88-106`, `src/services/userService.js:55-58` |
| 6 | Nhấn `"Xóa"` → nhấn `"XÓA ĐỊA CHỈ"` | Mở popup xác nhận → xóa ngay trên UI và gọi API | `DELETE /api/users/addresses/{id}` | `src/pages/AddressBookPage.jsx:108-127`, `src/services/userService.js:47-50` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `recipient`, `phone`, `provinceCode`, `wardCode`, `street` | HTML5 `required`; `street` `maxLength={255}` | Tooltip HTML5 | `src/components/address/AddressForm.jsx:94-156`, `src/components/common/LocationPicker.jsx:75, 91` |
| Tỉnh / Phường | `!form.provinceCode \|\| !form.wardCode` | `alert("Vui lòng chọn tỉnh/thành phố và phường/xã")` | `src/components/address/AddressForm.jsx:63-66` |
| Số điện thoại | Chỉ cho nhập số (`\D` bị loại), tối đa 11 số; `!form.phone \|\| form.phone.length < 9` | `alert("Vui lòng nhập số điện thoại hợp lệ (từ 9 đến 11 số)")` | `src/components/address/AddressForm.jsx:29-57, 68-71` |

### Luồng thay thế / ngoại lệ
- **Địa chỉ cũ (`legacy: true`):** Khi thiếu `provinceCode` hoặc `wardCode` (`AddressBookPage.jsx:42`), hiển thị hướng dẫn chọn lại tỉnh/phường trong `AddressForm.jsx:130-135`.
- **Lỗi API:** Hiện `window.alert(err.message || ...)` và gọi lại `fetchAddresses()` để đồng bộ (`AddressBookPage.jsx:81-84, 102-105, 123-126`).

### Điểm cần lưu ý
- Tên file service có khoảng trắng thừa: `src/services/locationService .js`.
- Dùng `window.alert()` cho thông báo lỗi.

---

## UC07 – Đổi mật khẩu
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/doi-mat-khau` → `ChangePasswordPage` → `ChangePasswordForm` (`src/App.jsx:111`, `src/pages/ChangePasswordPage.jsx:10-145`, `src/components/profile/ChangePasswordForm.jsx:9-104`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập `current`, `next`, `confirmation` | Hiển thị checklist 3 tiêu chí mật khẩu realtime (`ChangePasswordForm.jsx:21-25, 74-84`) | — | `src/pages/ChangePasswordPage.jsx:26-35` |
| 2 | Nhấn `"LƯU MẬT KHẨU MỚI"` | Kiểm tra validation, đặt `loading = true` | `POST /api/auth/change-password` với `{ currentPassword, newPassword, confirmPassword }` | `src/pages/ChangePasswordPage.jsx:43-76`, `src/services/authService.js:180-187` |
| 3 | (API thành công) | Xóa `accessToken`, `tokenType`, `currentUser` khỏi `localStorage`, phát `"auth:state-change"`, hiện `"Đổi mật khẩu thành công, vui lòng đăng nhập lại."`, sau `1500ms` chuyển `/dang-nhap` | — | `src/pages/ChangePasswordPage.jsx:79-87` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Mật khẩu hiện tại | `!passwords.current` | `"Vui lòng nhập mật khẩu hiện tại."` | `src/pages/ChangePasswordPage.jsx:48` |
| Mật khẩu mới | `< 8` ký tự hoặc thiếu chữ hoa / chữ thường / số | `"Mật khẩu mới chưa đáp ứng các yêu cầu bảo mật."` | `src/pages/ChangePasswordPage.jsx:49-50` |
| Mật khẩu mới trùng cũ | `passwords.next === passwords.current` | `"Mật khẩu mới cần khác mật khẩu hiện tại."` | `src/pages/ChangePasswordPage.jsx:51-53` |
| Xác nhận mật khẩu | `passwords.next !== passwords.confirmation` | `"Mật khẩu xác nhận không khớp."` | `src/pages/ChangePasswordPage.jsx:54-56` |

### Luồng thay thế / ngoại lệ
- **Hủy:** Nhấn `"HỦY THAY ĐỔI"` → `resetForm()` (`ChangePasswordPage.jsx:37-41`).
- **Lỗi API:** Nếu `message` khớp `/mật khẩu hiện tại/i` → gán vào `errors.current`; ngược lại hiển thị ở `status` (`ChangePasswordPage.jsx:88-96`).

### Điểm cần lưu ý
- Không có.

---

## UC08 – Khóa/Mở khóa tài khoản
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/customers` → `AdminCustomerManagement` (`ActionMenu`, `LockDialog`, `CustomerDialog`) (`src/App.jsx:73`, `src/pages/admin/AdminCustomerManagement.jsx:41-269, 384-407`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`. Nút `"Khóa tài khoản"` hiện khi `customer.status !== 'LOCKED'`, nút `"Mở khóa tài khoản"` hiện khi `customer.status === 'LOCKED'` (`AdminCustomerManagement.jsx:44, 73-74, 146, 261-262`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"Khóa tài khoản"` hoặc `"Mở khóa tài khoản"` trong menu 3 chấm hoặc modal chi tiết | Mở `LockDialog` (`AdminCustomerManagement.jsx:83-142`) | — | `src/pages/admin/AdminCustomerManagement.jsx:384-387` |
| 2 | (Nếu khóa) Nhập lý do vào textarea (`maxLength={500}`) | Mở khóa nút `"Xác nhận khóa"` khi `reason.trim()` khác rỗng | — | `src/pages/admin/AdminCustomerManagement.jsx:112-137` |
| 3 | Nhấn `"Xác nhận khóa"` / `"Xác nhận mở khóa"` | Cập nhật item trong bảng, đóng dialog, hiện toast `"Đã khóa tài khoản ..."` hoặc `"Đã mở khóa tài khoản ..."` và tải lại thống kê | `PATCH /api/admin/customers/{id}/status` với `{ status: "LOCKED" \| "ACTIVE", reason? }` | `src/pages/admin/AdminCustomerManagement.jsx:389-407`, `src/services/adminCustomerService.js:43-50` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Lý do khóa | `!isLocked && !reason.trim()`, `maxLength={500}` | Nút `"Xác nhận khóa"` bị `disabled` | `src/pages/admin/AdminCustomerManagement.jsx:120, 133` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `err?.message || 'Không thể cập nhật trạng thái tài khoản.'` (`AdminCustomerManagement.jsx:402-403`).

### Điểm cần lưu ý
- Không có.

---

## UC09 – Xem danh sách sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Guest / Customer / Admin (công khai).
- **Route / màn hình / component:** `/ban-phim`, `/keycap`, `/phu-kien`, `/san-pham` → `ProductList` (`src/App.jsx:86-89`, `src/pages/ProductList.jsx`, `src/components/product-list/*`).
- **Điều kiện hiển thị:** Hiện skeleton (`ProductListGridSkeleton`, 9 thẻ) khi `loading || (!semanticActive && childPending)` (`ProductList.jsx:348-349`); hiện `ProductListEmpty` khi `products.length === 0` (`ProductList.jsx:365-367`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Truy cập `/ban-phim`, `/keycap`, `/phu-kien` hoặc `/san-pham` | Tải danh mục cha và bộ lọc danh mục con | `GET /api/categories/parents`, `GET /api/products/category-filters` | `src/pages/ProductList.jsx:47-51, 118`, `src/services/productService.js:484` |
| 2 | (Tự động tải trang sản phẩm) | Hiển thị lưới 9 sản phẩm/trang (`PAGE_SIZE = 9`, mặc định `sortBy="viewCount"`, `sortDirection="desc"`), prefetch trang kế tiếp | `GET /api/products` (và `GET /api/products/{id}` nếu thiếu `primaryImageUrl`) | `src/pages/ProductList.jsx:31, 182-187`, `src/hooks/useProducts.js:12-70`, `src/services/productService.js:216-253` |
| 3 | Nhấn số trang hoặc nút prev/next trên `ProductListPagination` | Cập nhật URL `?trang=N` và cuộn mượt tới `#products` | `GET /api/products?page={N-1}&...` | `src/pages/ProductList.jsx:243-252`, `src/components/product-list/ProductListPagination.jsx:29-98` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Query `?trang=` vượt quá tổng trang | `!semanticActive && !loading && !error && page > 0 && products.length === 0` | Tự động xóa `trang` khỏi URL để về trang 1 | `src/pages/ProductList.jsx:261-265` |

### Luồng thay thế / ngoại lệ
- **Lỗi tải danh sách:** Hiển thị `"Không thể tải sản phẩm. Vui lòng thử lại."` (`ProductList.jsx:350-353`).
- **Danh sách rỗng:** Hiển thị `"Không có sản phẩm nào phù hợp với lựa chọn của bạn."` kèm nút `"Xóa bộ lọc"` (`ProductListEmpty.jsx:1-8`).

### Điểm cần lưu ý
- `ProductListToolbar.jsx:4-39` nhận props `query` và `onQueryChange` nhưng **không render ô input tìm kiếm** trên giao diện.
- `ProductListIntro.jsx:8` gắn `<a href="#top">Trang chủ</a>` thay vì link về `/`.

---

## UC10 – Xem chi tiết sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Guest / Customer / Admin (công khai).
- **Route / màn hình / component:** `/ban-phim/:id`, `/keycap/:id`, `/phu-kien/:id`, `/san-pham/:id` → `ProductDetailPage` → `HeroSection`, `PurchaseSection`, `ReviewsSection` (`src/App.jsx:90-93`, `src/pages/ProductDetailPage.jsx:11-62`).
- **Điều kiện hiển thị:** Hiển thị `"Đang tải sản phẩm..."` khi `!product && !notFound`; `"Không tìm thấy sản phẩm."` khi `notFound` (`ProductDetailPage.jsx:39-48`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Truy cập trang chi tiết sản phẩm theo slug hoặc ID | Cập nhật `document.title = "${product.name} \| 8Threads Keyboard"` và hiển thị ảnh, thông số, giá, biến thể | `GET /api/products/slug/{slug}` (hoặc `GET /api/products/{id}` trước nếu `:id` là số, và fallback merge nếu thiếu field) | `src/pages/ProductDetailPage.jsx:20-37`, `src/services/productService.js:333-404` |
| 2 | Chọn màu/switch tại `HeroSection` hoặc `PurchaseSection` | Cập nhật `color` index, ảnh hiển thị, giá, giá gốc, trạng thái `inStock` | — | `src/components/product-detail/HeroSection.jsx:321-332`, `src/components/product-detail/PurchaseSection.jsx:170-183` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| — | Không có | — | — |

### Luồng thay thế / ngoại lệ
- **Sản phẩm không tồn tại:** `notFound = true` → hiển thị `"Không tìm thấy sản phẩm."` (`ProductDetailPage.jsx:29, 44`).

### Điểm cần lưu ý
- Link hướng dẫn đánh giá trong `ReviewsSection.jsx:74-77` gọi `onComingSoon("Đơn hàng của tôi")` nên chỉ hiện toast `"Đơn hàng của tôi đang được hoàn thiện."` thay vì điều hướng sang `/don-hang`.

---

## UC11 – Tìm kiếm sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ (tìm kiếm ngữ nghĩa AI qua Navbar; tìm kiếm từ khóa qua URL `?q=`).
- **Actor truy cập được (theo code):** Guest / Customer / Admin (công khai).
- **Route / màn hình / component:** `Navbar.jsx:115-191, 231-356`, `ProductList.jsx:65-105, 190-205, 337-346`, `src/hooks/useSemanticSearch.js:20-52`.
- **Điều kiện hiển thị:** Dropdown gợi ý trên Navbar hiện khi `searchOpen && searchQuery.trim().length >= 2` (`Navbar.jsx:181`). Banner kết quả AI trên `ProductList` hiện khi `che-do=ai` và `urlQuery.trim()` khác rỗng (`ProductList.jsx:66, 337-346`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn icon kính lúp trên Navbar | Mở ô `#navbar-search-input` và focus | — | `src/components/common/Navbar.jsx:136-142, 342-355` |
| 2 | Nhập từ khóa `>= 2` ký tự | Debounce `350ms`, hiện `"Đang tìm sản phẩm phù hợp..."` rồi danh sách tối đa 5 gợi ý | `GET /api/products/semantic-search?query=...` | `src/components/common/Navbar.jsx:144-182, 284-340`, `src/services/productService.js:280-327` |
| 3 | Nhấn chọn 1 gợi ý hoặc nhấn Enter / `"Xem tất cả kết quả..."` | Chọn gợi ý → `/san-pham/{targetId}`. Submit → `/ban-phim?q=...&che-do=ai` (hoặc cập nhật URL nếu đang ở `ProductList`) | `GET /api/products/semantic-search?query=...&maxPrice=...` | `src/components/common/Navbar.jsx:115-133, 184-191`, `src/pages/ProductList.jsx:190-197, 287-298` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Submit từ khóa rỗng | `!query.trim()` | Focus lại `#navbar-search-input`, không điều hướng | `src/components/common/Navbar.jsx:120-123` |
| Độ dài mở dropdown | `searchQuery.trim().length < 2` | Không gọi API gợi ý | `src/components/common/Navbar.jsx:148-151` |

### Luồng thay thế / ngoại lệ
- **Lỗi API tìm kiếm:** Dropdown hiện `"Không thể tìm kiếm lúc này. Vui lòng thử lại."` (`Navbar.jsx:290-292`).
- **Không có kết quả:** Dropdown hiện `"Không tìm thấy sản phẩm phù hợp."` (`Navbar.jsx:293-294`).

### Điểm cần lưu ý
- `ProductListToolbar.jsx` không render ô nhập tìm kiếm nên người dùng trên `ProductList` không thể gõ tìm kiếm từ khóa thường trực tiếp trên toolbar (chỉ dùng được qua Navbar chế độ AI hoặc sửa URL `?q=`).

---

## UC12 – Lọc sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Guest / Customer / Admin (công khai).
- **Route / màn hình / component:** `/ban-phim`, `/keycap`, `/phu-kien`, `/san-pham` → `ProductList`, `ProductListSidebar`, `ProductListToolbar` (`src/pages/ProductList.jsx:61-64, 141-258`, `src/constants/productFilters.js:1-133`).
- **Điều kiện hiển thị:** Luôn hiển thị trên `ProductList`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn danh mục con trên `ProductListSidebar` | Cập nhật URL `?category={slug}` (reset `trang`) | `GET /api/products?categoryId=...` | `src/pages/ProductList.jsx:218-225` |
| 2 | Chọn/bỏ chọn checkbox trong 4 nhóm (`KHOẢNG GIÁ`, `LAYOUT`, `KẾT NỐI`, `LOẠI SWITCH`) | Cập nhật URL (`gia`, `layout`, `ket-noi`, `switch`), mỗi nhóm chỉ chọn 1 giá trị | `GET /api/products?minPrice=...&maxPrice=...&layout=...&connectionType=...&switchType=...` | `src/pages/ProductList.jsx:207-215`, `src/constants/productFilters.js:9-103` |
| 3 | Bật/tắt `"Chỉ hiện sản phẩm còn hàng"` hoặc chọn sắp xếp (`Nổi bật`, `Giá tăng dần`, `Giá giảm dần`) | Cập nhật URL (`con-hang=1`, `sap-xep=gia-tang\|gia-giam`) | `GET /api/products?inStock=true&sortBy=...&sortDirection=...` | `src/pages/ProductList.jsx:142-157, 229-241` |
| 4 | Nhấn `"Xóa bộ lọc"` (khi rỗng) | Xóa toàn bộ query params (`setSearchParams({})`) | `GET /api/products` | `src/pages/ProductList.jsx:255-258`, `src/components/product-list/ProductListEmpty.jsx:6` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| — | Không có | — | — |

### Luồng thay thế / ngoại lệ
- Khi `semanticActive` (`che-do=ai`) đang bật, chỉ `maxPrice` được truyền vào `useSemanticSearch` (`ProductList.jsx:194-197`), các bộ lọc khác không được gửi kèm API semantic search.

### Điểm cần lưu ý
- `ProductListSidebar.jsx:6` hardcode `ALL_CATEGORIES = "Tất cả bàn phím"` làm khóa so sánh mặc định kể cả trên trang `/keycap` hoặc `/phu-kien`.

---

## UC13 – Thêm sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `AdminProductManagement` → `ProductDialog` (`src/App.jsx:70`, `src/pages/admin/AdminProductManagement.jsx:466-929, 1127-1132`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"Thêm sản phẩm"` | Mở `ProductDialog` trống (mặc định 1 biến thể, `status = 'ACTIVE'`) | — | `src/pages/admin/AdminProductManagement.jsx:1019-1022, 1127-1132` |
| 2 | Nhập tên (rời ô tự sinh `slug` nếu trống), danh mục, thương hiệu, thông số kỹ thuật, mô tả, và thông tin các biến thể (SKU, màu, switch, giá, tồn kho, ảnh) | Cập nhật state form & danh sách `variants` | — | `src/pages/admin/AdminProductManagement.jsx:529-533, 663-928` |
| 3 | Nhấn `"Lưu sản phẩm"` | Kiểm tra validation; đóng modal, hiện toast `"Đã thêm sản phẩm mới."`, tải lại danh sách | `POST /api/admin/products` với `{ categoryId, brandId?, name, slug, badge, description, specifications, status, variants, images? }` | `src/pages/admin/AdminProductManagement.jsx:535-661`, `src/services/adminProductService.js:75-78` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Tên sản phẩm | `!form.name.trim()` | `"Vui lòng nhập tên sản phẩm."` | `src/pages/admin/AdminProductManagement.jsx:539-542` |
| Slug | `!form.slug.trim()` | `"Vui lòng nhập slug sản phẩm."` | `src/pages/admin/AdminProductManagement.jsx:543-546` |
| Danh mục | `!form.categoryId` | `"Vui lòng chọn danh mục sản phẩm."` | `src/pages/admin/AdminProductManagement.jsx:547-550` |
| Biến thể | `variants.length === 0` | `"Cần ít nhất một phiên bản sản phẩm."` | `src/pages/admin/AdminProductManagement.jsx:552-555` |
| SKU / Màu / Giá | Thiếu `sku.trim()` hoặc `color.trim()` hoặc `price === ''` hoặc `Number(v.price) < 0` | `"Mỗi phiên bản cần có SKU, màu sắc và giá bán hợp lệ."` | `src/pages/admin/AdminProductManagement.jsx:557-561` |
| Trùng SKU | Trùng `sku.trim().toUpperCase()` giữa các biến thể | `` `Mã SKU "${v.sku}" bị trùng giữa các phiên bản.` `` | `src/pages/admin/AdminProductManagement.jsx:563-570` |
| Đang upload ảnh | `uploadingCount > 0` | `"Vui lòng đợi ảnh tải lên Cloudinary hoàn tất trước khi lưu."` | `src/pages/admin/AdminProductManagement.jsx:572-575` |
| Ảnh blob chưa upload | `img.imageUrl?.startsWith('blob:')` | `"Ảnh chưa được tải lên Cloudinary. Vui lòng thử tải lại ảnh."` | `src/pages/admin/AdminProductManagement.jsx:577-581` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiển thị `.pm-dialog-error` trong modal qua `getApiErrorMessage(err)` (`AdminProductManagement.jsx:59-66, 656-658`).

### Điểm cần lưu ý
- Không có.

---

## UC14 – Cập nhật sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `AdminProductManagement` → `ProductDialog` (`src/pages/admin/AdminProductManagement.jsx:1005-1016, 1293-1300`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn icon bút chì `"Chỉnh sửa"` trên dòng sản phẩm | Gọi API lấy chi tiết và mở `ProductDialog` điền sẵn dữ liệu & biến thể | `GET /api/admin/products/{id}` | `src/pages/admin/AdminProductManagement.jsx:1005-1016`, `src/services/adminProductService.js:67-70` |
| 2 | Chỉnh sửa thông tin/biến thể và nhấn `"Lưu sản phẩm"` | Đóng modal, hiện toast `"Đã cập nhật sản phẩm."`, tải lại danh sách | `PUT /api/admin/products/{id}` | `src/pages/admin/AdminProductManagement.jsx:649-655`, `src/services/adminProductService.js:83-86` |

### Validation phía FE
- Dùng chung bộ validation của `ProductDialog` tại UC13 (`AdminProductManagement.jsx:539-581`).

### Luồng thay thế / ngoại lệ
- **Lỗi tải chi tiết:** Hiện toast `` `Không thể tải chi tiết sản phẩm: ${getApiErrorMessage(err)}` `` (`AdminProductManagement.jsx:1013`).
- **Xóa cứng sản phẩm:** Ngoài cập nhật, dòng sản phẩm có nút `IconTrash` gọi `window.confirm` và `DELETE /api/admin/products/{id}` (`AdminProductManagement.jsx:1032-1042, 1308-1314`).

### Điểm cần lưu ý
- Không có.

---

## UC15 – Ngừng kinh doanh
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `AdminProductManagement` (`src/pages/admin/AdminProductManagement.jsx:1045-1064, 1301-1307`).
- **Điều kiện hiển thị:** Nút icon mắt (title `'Ngừng bán'`) hiển thị khi `p.status === 'ACTIVE'` (`AdminProductManagement.jsx:1303`). Cũng có thể chọn `INACTIVE` trong `<select>` trạng thái ở `ProductDialog` (`821-827`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn icon mắt `"Ngừng bán"` trên dòng sản phẩm đang `ACTIVE` | Hiện toast `` `Đã chuyển "${p.name}" sang ngừng bán.` `` và tải lại bảng | `PUT /api/admin/products/{id}` với `{ categoryId, brandId?, name, slug, status: "INACTIVE" }` | `src/pages/admin/AdminProductManagement.jsx:1045-1064` |

### Validation phía FE
- Không có (không hiện popup xác nhận).

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `` `Lỗi cập nhật trạng thái: ${getApiErrorMessage(err)}` `` (`AdminProductManagement.jsx:1062`).

### Điểm cần lưu ý
- Không có.

---

## UC51 – Kinh doanh lại
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `AdminProductManagement` (`src/pages/admin/AdminProductManagement.jsx:1045-1064, 1301-1307`).
- **Điều kiện hiển thị:** Nút icon mắt gạch chéo (title `'Hiển thị lên cửa hàng'`) hiển thị khi `p.status !== 'ACTIVE'` (`AdminProductManagement.jsx:1303`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn icon `"Hiển thị lên cửa hàng"` trên dòng sản phẩm `INACTIVE` | Hiện toast `` `Đã hiển thị sản phẩm "${p.name}".` `` và tải lại bảng | `PUT /api/admin/products/{id}` với `{ categoryId, brandId?, name, slug, status: "ACTIVE" }` | `src/pages/admin/AdminProductManagement.jsx:1045-1064` |

### Validation phía FE
- Không có.

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `` `Lỗi cập nhật trạng thái: ${getApiErrorMessage(err)}` `` (`AdminProductManagement.jsx:1062`).

### Điểm cần lưu ý
- Không có.

---

## UC16 – Tải lên ảnh sản phẩm
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `ProductDialog` → `VariantItem` → `ImageUploadZone` (`src/pages/admin/AdminProductManagement.jsx:108-315`).
- **Điều kiện hiển thị:** Luôn hiển thị trong từng biến thể của `ProductDialog`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn file ảnh (`input[type=file]` hoặc kéo thả) hoặc dán URL rồi nhấn `"Thêm"` | Nếu chọn file: hiển thị trạng thái đang upload, disable nút lưu sản phẩm | `POST /api/admin/products/images` (`FormData` field `file`, `timeout: 60000`) | `src/pages/admin/AdminProductManagement.jsx:120-205`, `src/services/adminProductService.js:91-98` |
| 2 | (Upload xong) | Thêm URL ảnh trả về (loại trùng), gắn nhãn `"Chính"` cho ảnh đầu tiên; hỗ trợ đổi thứ tự trái/phải và xóa ảnh | — | `src/pages/admin/AdminProductManagement.jsx:171-268` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Số lượng tối đa | `images.length >= 6` (`maxCount = 6`) | `` `Đã đạt tối đa ${maxCount} ảnh cho phiên bản này.` `` | `src/pages/admin/AdminProductManagement.jsx:126-129` |
| Định dạng file | `!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)` | `` `"${file.name}" không đúng định dạng (chỉ nhận JPEG, PNG, WebP).` `` | `src/pages/admin/AdminProductManagement.jsx:134-137` |
| Dung lượng file | `file.size > 10 * 1024 * 1024` (10 MB) | `` `"${file.name}" vượt quá giới hạn 10 MB.` `` | `src/pages/admin/AdminProductManagement.jsx:138-141` |
| Vượt số lượng còn lại | `validFiles.length > remaining` | `` `Chỉ có thể thêm tối đa ${remaining} ảnh nữa.` `` | `src/pages/admin/AdminProductManagement.jsx:150-154` |

### Luồng thay thế / ngoại lệ
- **Lỗi upload từng file:** Hiện `` `Tải "${validFiles[idx].name}" thất bại: ${msg}` `` hoặc `'Không nhận được URL ảnh từ máy chủ.'` (`AdminProductManagement.jsx:177-187`).

### Điểm cần lưu ý
- Nhập URL thủ công (`addUrl`, `AdminProductManagement.jsx:195-205`) không kiểm tra định dạng URL `https?://`.

---

## UC50 – Xem/tìm/lọc sản phẩm (Admin)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/products` → `AdminProductManagement` (`src/App.jsx:70`, `src/pages/admin/AdminProductManagement.jsx:931-1367`, `src/services/adminProductService.js:11-50`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/products` | Tải danh mục/thương hiệu và danh sách 8 sản phẩm/trang (`PAGE_SIZE = 8`) | `GET /api/admin/products/options`, `GET /api/admin/products?page=0&size=8&sortBy=createdAt&sortDirection=desc` | `src/pages/admin/AdminProductManagement.jsx:951-1002`, `src/services/adminProductService.js:11-62` |
| 2 | Nhập từ khóa vào `#pm-search` | Debounce `350ms`, reset `page = 0` và tải lại | `GET /api/admin/products?search=...` | `src/pages/admin/AdminProductManagement.jsx:942-948, 1171-1177` |
| 3 | Chọn tab tồn kho (`Tất cả`, `Còn hàng`, `Sắp hết`, `Hết hàng`), danh mục, trạng thái (`ACTIVE`/`INACTIVE`), sắp xếp | Reset `page = 0` và tải lại bảng | `GET /api/admin/products?stockStatus=...&categoryId=...&status=...&sortBy=...&sortDirection=...` | `src/pages/admin/AdminProductManagement.jsx:963-983, 1150-1208` |
| 4 | Nhấn `"Xuất CSV"` | Xuất các dòng đang chọn (hoặc trang hiện tại) ra `8threadtech-san-pham.csv` | — | `src/pages/admin/AdminProductManagement.jsx:1080-1105` |

### Validation phía FE
- Không có.

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `` `Lỗi tải sản phẩm: ${getApiErrorMessage(err)}` `` (`AdminProductManagement.jsx:994`).

### Điểm cần lưu ý
- Không có.

---

## UC17 – Quản lý nhập kho
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có màn hình, route hay service nhập kho; chỉ cho sửa trực tiếp `stockQuantity` trong `ProductDialog` tại `AdminProductManagement.jsx:390-396`).

## UC52 – Xem lịch sử nhập kho
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (chỉ có tên bảng `inventory_receipts`, `inventory_receipt_items` trong bộ lọc hiển thị Audit Log tại `AdminJournal.jsx:50-51`).

---

## UC18 – Đánh giá & Bình luận
- **Trạng thái cài đặt:** MỘT PHẦN (Customer xem và gửi đánh giá đầy đủ; Admin không có giao diện quản lý đánh giá).
- **Actor truy cập được (theo code):** Guest/Customer xem đánh giá trên chi tiết sản phẩm; Customer gửi đánh giá trên đơn hàng đã giao.
- **Route / màn hình / component:**
  - Xem: `ProductDetailPage` → `ReviewsSection` (`src/components/product-detail/ReviewsSection.jsx:128-355`).
  - Gửi: `/don-hang` (`OrdersList.jsx:48-76, 172-179`) và `/don-hang/:id` (`OrderDetailMain.jsx:261-306, 443-453`) → `ReviewModal` (`src/components/orders/ReviewModal.jsx:1-340`).
- **Điều kiện hiển thị:**
  - Nút `"ĐÁNH GIÁ"` ở `OrdersList.jsx:16, 48-76`: `isDelivered && !product.reviewed && product.id && product.productId`.
  - Nút `"ĐÁNH GIÁ"` ở `OrderDetailMain.jsx:261-306`: `effectiveStatus === "DELIVERED" && !isReviewed && Boolean(product.id && product.productId)`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở trang chi tiết sản phẩm | Tải tổng hợp sao (1–5) và 3 đánh giá/trang | `GET /api/products/{productId}/reviews?page=0&size=3` | `src/components/product-detail/ReviewsSection.jsx:155-181`, `src/services/productService.js:447-468` |
| 2 | (Tại `/don-hang` hoặc `/don-hang/:id`) Nhấn `"ĐÁNH GIÁ"` trên sản phẩm đã giao | Mở `ReviewModal` (mặc định 5 sao) | — | `src/components/orders/ReviewModal.jsx:24, 195` |
| 3 | Chọn số sao (1–5), nhập nhận xét (tùy chọn), chọn tag gợi ý hoặc nhập tag tùy chỉnh rồi nhấn `"GỬI ĐÁNH GIÁ"` | Kiểm tra validation; vô hiệu hóa nút khi gửi | `POST /api/products/{productId}/reviews` với `{ orderItemId, rating, comment, tags }` | `src/components/orders/ReviewModal.jsx:97-119`, `src/services/productService.js:474-480` |
| 4 | (API thành công) | Đóng modal, đánh dấu `reviewed = true`, hiện banner `"Đánh giá sản phẩm thành công."` và tải lại đơn | `GET /api/users/orders` hoặc `GET /api/users/orders/{orderCode}` | `src/pages/OrdersPage.jsx:289-306, 364-366` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Thiếu ID | `!item?.orderItemId \|\| !item?.productId` | `"Thiếu thông tin sản phẩm hoặc dòng đơn hàng. Vui lòng tải lại trang."` | `src/components/orders/ReviewModal.jsx:71-75` |
| Số sao | `!Number.isInteger(rating) \|\| rating < 1 \|\| rating > 5` | `"Vui lòng chọn số sao đánh giá từ 1 đến 5."` | `src/components/orders/ReviewModal.jsx:79-83` |
| Bình luận | `comment.length > 2000` | `"Bình luận không được vượt quá 2000 ký tự."` | `src/components/orders/ReviewModal.jsx:85-88` |
| Tag | `t.length > 50` | `"Mỗi thẻ không được vượt quá 50 ký tự."` | `src/components/orders/ReviewModal.jsx:50-53, 90-93` |

### Luồng thay thế / ngoại lệ
- **Chưa đăng nhập:** `!authService.isAuthenticated()` → `window.location.href = "/dang-nhap"` (`ReviewModal.jsx:102-105`).
- **HTTP 401:** Gọi `authService.logout("/dang-nhap")` (`ReviewModal.jsx:125-128`).
- **Đã đánh giá trước đó (`msg.includes("đã được đánh giá")`):** Khóa form (`lockedByConflict = true`), đổi nút thành `"ĐÃ ĐÁNH GIÁ"` (`ReviewModal.jsx:134-137`).

### Điểm cần lưu ý
- Không có giao diện quản lý/duyệt/xóa đánh giá cho Admin.

---

## UC19 – Xem danh mục
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Guest / Customer (xem danh mục trên Navbar & Sidebar lọc); Admin (quản lý danh mục).
- **Route / màn hình / component:** Storefront `Navbar.jsx:61-69`, `ProductList.jsx:118`; Admin `/admin/categories` → `AdminCategoryManagement` (`src/App.jsx:71`, `src/pages/admin/AdminCategoryManagement.jsx:54-105`).
- **Điều kiện hiển thị:** `/admin/categories` bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Guest/Customer mở storefront | Hiển thị danh mục cha trên Navbar và danh mục con trên Sidebar trang sản phẩm | `GET /api/categories/parents`, `GET /api/products/category-filters` | `src/components/common/Navbar.jsx:66`, `src/pages/ProductList.jsx:118` |
| 2 | Admin mở `/admin/categories` | Tải danh sách danh mục; hỗ trợ tìm kiếm (`name`/`slug`), lọc tab (`all`/`published`/`hidden`), sắp xếp, phân trang (`10`/`20`/`50`) | `GET /api/categories` | `src/pages/admin/AdminCategoryManagement.jsx:54-105`, `src/services/categoryService.js:6-14` |

### Validation phía FE
- Không có.

### Luồng thay thế / ngoại lệ
- Nếu `GET /api/categories` trả rỗng hoặc lỗi, `AdminCategoryManagement.jsx:40, 58` giữ nguyên dữ liệu mẫu `initialCategories` (3 mục hardcode ở dòng 12-16).

### Điểm cần lưu ý
- Có text timestamp hardcode `"Cập nhật lần cuối lúc 23:59, 25/10/2026 • Múi giờ Việt Nam (GMT+7)"` (`AdminCategoryManagement.jsx:176`).

---

## UC20 – Thêm (Danh mục)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/categories` → `AdminCategoryManagement` → `CategoryDialog` (`src/pages/admin/AdminCategoryManagement.jsx:18-37, 117-124, 161`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"Thêm danh mục"` | Mở `CategoryDialog` | — | `src/pages/admin/AdminCategoryManagement.jsx:161` |
| 2 | Nhập `Tên danh mục` (tự sinh `slug`), `Slug`, `Mô tả` và nhấn lưu | Đóng dialog, hiện toast `'Đã thêm danh mục mới vào máy chủ.'`, tải lại danh sách | `POST /api/categories` với `{ name, slug, description, status: 'ACTIVE' }` | `src/pages/admin/AdminCategoryManagement.jsx:23-33, 117-124`, `src/services/categoryService.js:21-24` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `name`, `slug`, `description` | HTML5 `required` trên `name` (`maxLength={80}`) và `slug` (`maxLength={100}`); `description` `maxLength={180}` | Tooltip HTML5 | `src/pages/admin/AdminCategoryManagement.jsx:31-33` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `err.message || 'Lỗi khi lưu danh mục.'` (`AdminCategoryManagement.jsx:127`).

### Điểm cần lưu ý
- Không có.

---

## UC21 – Cập nhật (Danh mục)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/categories` → `AdminCategoryManagement` (`src/pages/admin/AdminCategoryManagement.jsx:108-115, 132-151, 171`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"Sửa"` trên dòng → sửa thông tin trong `CategoryDialog` → nhấn lưu | Hiện toast `'Đã cập nhật danh mục trên máy chủ.'` và tải lại | `PUT /api/categories/{id}` với `{ name, slug, description, status }` | `src/pages/admin/AdminCategoryManagement.jsx:108-115`, `src/services/categoryService.js:26-29` |
| 2 | (Hoặc) Mở menu `⋮` → nhấn `"Ẩn danh mục"` / `"Hiển thị danh mục"` | Cập nhật trạng thái trên bảng, hiện toast `'Đã ẩn danh mục.'` hoặc `'Đã hiển thị danh mục.'` | `PUT /api/categories/{id}` với `status` đảo ngược (`ACTIVE`/`INACTIVE`) | `src/pages/admin/AdminCategoryManagement.jsx:132-151` |

### Validation phía FE
- Giống UC20 (`HTML5 required`, `maxLength`).

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện toast `err.message || 'Lỗi khi lưu danh mục.'` hoặc `'Lỗi khi đổi trạng thái danh mục.'` (`AdminCategoryManagement.jsx:127, 148`).

### Điểm cần lưu ý
- Không có.

---

## UC22 – Xóa (Danh mục)
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (chỉ có hàm service, chưa có giao diện).
- **Actor truy cập được (theo code):** Không có trên UI.
- **Route / màn hình / component:** `src/services/categoryService.js:31-34` định nghĩa `deleteCategory(id)` (`DELETE /api/categories/${id}`), nhưng **không được import hoặc gọi** trong `AdminCategoryManagement.jsx`.
- **Điểm cần lưu ý:** Checkbox chọn nhiều dòng (`selectedIds` tại `AdminCategoryManagement.jsx:153-155, 170-171`) cũng chưa có thanh công cụ xóa hàng loạt.

---

## UC23 – Thêm vào giỏ
- **Trạng thái cài đặt:** ĐẦY ĐỦ (tại trang chi tiết sản phẩm & danh sách sản phẩm; riêng Landing Page gọi sai tham số).
- **Actor truy cập được (theo code):** Guest bấm nút sẽ bị chuyển sang `/dang-nhap`; Customer thêm được vào giỏ.
- **Route / màn hình / component:** `/ban-phim/:id`, `/keycap/:id`, `/phu-kien/:id`, `/san-pham/:id` (`PurchaseSection.jsx:37-66, 221-230`); `/ban-phim`, `/keycap`, `/phu-kien`, `/san-pham` (`ProductList.jsx:268-281`, `ProductListGrid.jsx:17-28`); `useCart.jsx:216-220`; `cartService.js:10-17`.
- **Điều kiện hiển thị:** Nút `"THÊM VÀO GIỎ"` trên `PurchaseSection.jsx:221-230` bị `disabled` khi `!!busy || !inStock`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn biến thể (màu/switch) và nhấn `"THÊM VÀO GIỎ"` (hoặc icon giỏ trên card `ProductListGrid`) | Kiểm tra token, `variantId`, `inStock`; nút đổi thành `"ĐANG THÊM..."` | `POST /api/cart/items` với `{ productVariantId, quantity: 1 }` | `src/components/product-detail/PurchaseSection.jsx:37-57`, `src/hooks/useCart.jsx:216-220`, `src/services/cartService.js:10-17` |
| 2 | (API thành công) | Đồng bộ lại giỏ hàng để cập nhật `cartCount` trên Navbar; nút hiện `"ĐÃ THÊM VÀO GIỎ"` trong `2000ms` và hiện toast `Đã thêm "${product?.name}" (${currentColor?.name}) vào giỏ hàng.` | `GET /api/cart` | `src/components/product-detail/PurchaseSection.jsx:58-60`, `src/hooks/useCart.jsx:50-78, 218` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Chưa đăng nhập | `!authService.getToken()` | Điều hướng sang `/dang-nhap` kèm `state: { from: window.location.pathname }` | `src/components/product-detail/PurchaseSection.jsx:38-41` |
| Thiếu `variantId` | `!variantId` | `"Không xác định được phiên bản sản phẩm. Vui lòng tải lại trang."` (hoặc throw `"Sản phẩm chưa có biến thể mặc định"` ở `ProductList`) | `src/components/product-detail/PurchaseSection.jsx:42-45`, `src/pages/ProductList.jsx:276-278` |
| Hết hàng | `!inStock` | `"Phiên bản này đã hết hàng."` | `src/components/product-detail/PurchaseSection.jsx:46-49` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** `PurchaseSection` hiện toast `err.message || "Không thể thêm vào giỏ hàng."` (`PurchaseSection.jsx:61-63`); `ProductListGrid` hiện `alert(error.message || "Không thể thêm sản phẩm vào giỏ hàng")`.

### Điểm cần lưu ý
- Trên `LandingPage`, `CollectionSection.jsx:118` gọi `cartService.addToCart(product)` (truyền object thay vì `variantId`) và `OrderSection.jsx:62` gọi `cartService.addToCart(product, { color: selectedColor })` (sai kiểu tham số).

---

## UC24 – Xem giỏ
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/gio-hang` → `CartPage` → `CartIntro`, `CartList`, `CartSummary` (`src/App.jsx:104`, `src/pages/CartPage.jsx:25-159`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/gio-hang` | Hiện `"Đang tải giỏ hàng..."` khi `loading === true` | `GET /api/cart` (chạy trong `CartProvider`) | `src/pages/CartPage.jsx:132-133`, `src/hooks/useCart.jsx:50-82` |
| 2 | (Tải xong) | Nếu rỗng: hiện `"Giỏ hàng đang trống"` + link `/ban-phim`. Nếu có hàng: hiện danh sách, tồn kho (`Hết hàng` / `Chỉ còn X sản phẩm` / `Sắp hết · còn X` / `Có sẵn · Giao trong 24h`) và khôi phục checkbox chọn từ `sessionStorage.selected_cart_item_ids` | — | `src/pages/CartPage.jsx:36-61, 135-152`, `src/components/cart/CartList.jsx:66-72, 151-162` |
| 3 | Tick/bỏ tick chọn sản phẩm | Lưu `selectedCartItemIds` vào `sessionStorage`, tính lại `selectedQuantity`, `subtotal`, `savings` | — | `src/pages/CartPage.jsx:45-107` |

### Validation phía FE
- Không có.

### Luồng thay thế / ngoại lệ
- **Tiến hành thanh toán:** Nhấn `"TIẾN HÀNH THANH TOÁN"` chuyển sang `/thanh-toan` kèm `state: { cartItemIds: selectedCartItemIds, couponCode }` (`CartSummary.jsx:71`).

### Điểm cần lưu ý
- `useCart` có state `cartError` (`useCart.jsx:21, 142, 208`) nhưng `CartPage.jsx` không đọc và không hiển thị `cartError` lên giao diện.

---

## UC25 – Cập nhật số lượng
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/gio-hang` → `CartPage.jsx:109-117`, `CartList.jsx:80-98`, `useCart.jsx:85-189`.
- **Điều kiện hiển thị:** Hiển thị trên từng dòng sản phẩm trong `/gio-hang`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn nút `-` hoặc `+` | Chặn nếu `<= 0`; kẹp trong `[1, 99]` (`MAX_QUANTITY = 99`), cập nhật UI ngay (Optimistic UI) | — | `src/pages/CartPage.jsx:109-117`, `src/hooks/useCart.jsx:16, 157-160` |
| 2 | (Sau debounce `400ms` hoặc khi rời trang `flush`) | Nếu số lượng khác giá trị đã xác nhận gần nhất → gửi API | `PUT /api/cart/items/{cartItemId}` với `{ quantity }` | `src/hooks/useCart.jsx:15, 108-111, 174, 226-232`, `src/services/cartService.js:38-45` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Số lượng | `newQuantity <= 0` bỏ qua; kẹp tối đa `99` (`MAX_QUANTITY = 99`) | Không hiện thông báo | `src/pages/CartPage.jsx:114`, `src/hooks/useCart.jsx:16, 157-160` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Rollback lại số lượng `entry.confirmed` và ghi `setCartError(error.message || "Không thể cập nhật số lượng")` (`useCart.jsx:136-143`), nhưng `CartPage.jsx` chưa render `cartError`.

---

## UC26 – Xóa khỏi giỏ
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/gio-hang` → `CartPage.jsx:119-122`, `CartList.jsx:112-118`, `useCart.jsx:192-213`.
- **Điều kiện hiển thị:** Hiển thị nút `"Xóa"` trên từng dòng sản phẩm trong `/gio-hang`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"Xóa"` trên dòng sản phẩm | Xóa ngay khỏi danh sách UI và khỏi `selectedCartItemIds` | `DELETE /api/cart/items/{cartItemId}` | `src/pages/CartPage.jsx:119-122`, `src/hooks/useCart.jsx:192-213`, `src/services/cartService.js:47-53` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Ghi `setCartError(error.message || "Không thể xóa sản phẩm")` và gọi `loadCart()` để khôi phục (`useCart.jsx:207-210`).

---

## UC53 – Mua ngay
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Guest bị chuyển `/dang-nhap`; Customer mua trực tiếp không qua giỏ.
- **Route / màn hình / component:** `PurchaseSection.jsx:70-86, 212-220` → `/thanh-toan` (`CheckoutPage.jsx:56, 65, 238-239`).
- **Điều kiện hiển thị:** Nút `"MUA NGAY"` bị `disabled` khi `!!busy || !inStock`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn biến thể và nhấn `"MUA NGAY"` | Kiểm tra `canAdd()`, không gọi API giỏ hàng, điều hướng sang `/thanh-toan` kèm `state.buyNow` | — | `src/components/product-detail/PurchaseSection.jsx:70-86` |
| 2 | Hoàn tất đặt hàng tại `/thanh-toan` | Gửi đơn với nhánh `buyNow` | `POST /api/orders` với `{ buyNow: { productVariantId, quantity }, ... }` | `src/pages/CheckoutPage.jsx:238-239` |

### Điểm cần lưu ý
- Nếu tải lại trang (F5) tại `/thanh-toan`, `location.state?.buyNow` sẽ mất; khi đó `CheckoutPage` fallback về danh sách giỏ hàng hiện tại (hoặc báo trống nếu giỏ rỗng, `CheckoutPage.jsx:64-70`).

---

## UC54 – Chọn giao hàng & tính phí
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/thanh-toan` → `CheckoutPage.jsx:73-93, 184-188`, `CheckoutForm.jsx:117-136`, `CheckoutSummary.jsx:139-141`.
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/thanh-toan` | Tải phương thức vận chuyển, tự chọn phương thức đầu tiên `methods[0]?.code` | `GET /api/shipping-methods` | `src/pages/CheckoutPage.jsx:73-82`, `src/services/orderService.js:12-15` |
| 2 | Chọn radio phương thức giao hàng | Tính `shippingFee = Number(selectedShipping?.baseCost \|\| 0)` và cập nhật `total = subtotal - discount + shippingFee` | — | `src/pages/CheckoutPage.jsx:184-188`, `src/components/checkout/CheckoutForm.jsx:117-136` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện `errorMessage = "Không tải được phương thức vận chuyển."` (`CheckoutPage.jsx:84`).
- **Danh sách rỗng:** Hiện `"Hiện chưa có phương thức giao hàng khả dụng. Vui lòng thử lại sau."` (`CheckoutForm.jsx:120-122`), nút đặt hàng bị `disabled` (`CheckoutPage.jsx:335`).

---

## UC27 – Đặt hàng
- **Trạng thái cài đặt:** ĐẦY ĐỦ (kèm COD, VNPAY, MoMo).
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/thanh-toan` → `CheckoutPage`, `CheckoutForm`, `CheckoutSummary` (`src/App.jsx:105`, `src/pages/CheckoutPage.jsx:24-346`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />` và `useEffect` check token (`CheckoutPage.jsx:49-53`). Nút đặt hàng bị `disabled` khi `submitting || !canSubmit` (`items.length === 0 || !shipping`, `CheckoutPage.jsx:335`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/thanh-toan` | Tự điền `customerName`, `customerEmail` từ `currentUser`; tải sổ địa chỉ (chọn sẵn địa chỉ `isDefault` hoặc đầu tiên), phương thức giao hàng và thanh toán | `GET /api/users/addresses`, `GET /api/shipping-methods`, `GET /api/payments/methods` | `src/pages/CheckoutPage.jsx:73-137` |
| 2 | Chọn địa chỉ có sẵn hoặc nhập họ tên, SĐT, email, tỉnh/phường, địa chỉ, ghi chú; chọn giao hàng, thanh toán, áp mã (nếu có) và tick đồng ý điều khoản | Cập nhật state `form`, `shipping`, `payment` | — | `src/components/checkout/CheckoutForm.jsx:36-162`, `src/components/checkout/CheckoutSummary.jsx:155-167` |
| 3 | Nhấn `"ĐẶT HÀNG"` (COD) hoặc `"ĐẶT HÀNG VÀ THANH TOÁN"` (online) | Đặt `submitting = true`, gửi đơn | `POST /api/orders` với `{ buyNow \| cartItemIds, shippingMethodCode, paymentMethod, customerName, customerEmail, customerPhone, provinceCode, wardCode, addressLine, customerNote, couponCode }` | `src/pages/CheckoutPage.jsx:228-251`, `src/services/orderService.js:18-21` |
| 4 | (Tạo đơn thành công) | Gọi `refreshCart()`. Nếu `COD`: chuyển `/don-hang` (`state.justOrdered`). Nếu `VNPAY`/`MOMO`: chuyển sang cổng thanh toán (xem UC45, UC46) | `GET /api/cart` (và `POST /api/payments/{orderCode}/start` nếu online) | `src/pages/CheckoutPage.jsx:254-268` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `customerName` | HTML5 `required`, `maxLength={150}` | Tooltip HTML5 | `src/components/checkout/CheckoutForm.jsx:66` |
| `customerPhone` | HTML5 `required`, `pattern="[0-9+()\-\s.]{8,20}"` | `"Số điện thoại từ 8 đến 20 ký tự"` | `src/components/checkout/CheckoutForm.jsx:69` |
| `customerEmail` | HTML5 `required`, `type="email"`, `maxLength={190}` | Tooltip HTML5 | `src/components/checkout/CheckoutForm.jsx:72` |
| `provinceCode`, `wardCode` | HTML5 `required` | Tooltip HTML5 | `src/components/common/LocationPicker.jsx:75, 91` |
| `addressLine` | HTML5 `required`, `maxLength={255}` | Tooltip HTML5 | `src/components/checkout/CheckoutForm.jsx:112` |
| Checkbox điều khoản | HTML5 `required` | Tooltip HTML5 | `src/components/checkout/CheckoutSummary.jsx:160` |

### Luồng thay thế / ngoại lệ
- **Lỗi API (400 / nghiệp vụ):** `getOrderErrorMessage(error)` hiển thị ở `errorMessage` (`CheckoutPage.jsx:270`, `orderService.js:51-60`).
- **Lỗi HTTP 409 (hết hàng/giỏ đổi):** Tự động gọi `refreshCart()` để cập nhật lại giỏ (`CheckoutPage.jsx:273-275`).

---

## UC44 – COD
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/thanh-toan` (`CheckoutPage.jsx:39, 255-258`) → `/don-hang` (`OrdersPage.jsx:176-180`).
- **Điều kiện hiển thị:** Mặc định `payment = "COD"`; nếu API `/api/payments/methods` lỗi vẫn fallback hiển thị COD (`CheckoutPage.jsx:100-103`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn radio `COD` và đặt hàng | Sau khi `POST /api/orders` thành công, chuyển về `/don-hang` kèm `state: { justOrdered: order.orderCode }` | `POST /api/orders` (`paymentMethod: "COD"`) | `src/pages/CheckoutPage.jsx:255-258` |
| 2 | (Tại `/don-hang`) | Hiện banner xanh: `"Đặt hàng thành công! Mã đơn ${justOrdered}. Bạn thanh toán khi nhận hàng (COD), 8Threads sẽ gọi điện xác nhận."` | `GET /api/users/orders` | `src/pages/OrdersPage.jsx:176-180, 227` |

---

## UC45 – VNPAY & UC46 – MoMo
- **Trạng thái cài đặt:** ĐẦY ĐỦ trên FE (lấy trạng thái bật/tắt động từ BE; nếu BE trả `enabled: false`, nút radio bị khóa và hiện `"Tạm ngưng"`).
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/thanh-toan` (`CheckoutPage.jsx:260-268`), `/don-hang` (`OrdersPage.jsx:149-155, 198-219, 270-276`), `paymentService.js:6-39`.
- **Điều kiện hiển thị:** Lấy từ `GET /api/payments/methods`; nếu `!method.enabled`, radio bị `disabled` và hiện `"Tạm ngưng"` (`CheckoutForm.jsx:150-151`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Chọn `VNPAY` (UC45) hoặc `MOMO` (UC46) rồi bấm `"ĐẶT HÀNG VÀ THANH TOÁN"` | Tạo đơn, sau đó lấy URL cổng thanh toán | `POST /api/orders`, sau đó `POST /api/payments/{orderCode}/start` | `src/pages/CheckoutPage.jsx:236-263`, `src/services/paymentService.js:11-14` |
| 2 | (Nhận được `paymentUrl`) | Lưu `pendingPaymentOrderCode` vào `sessionStorage` và chuyển `window.location.href = paymentUrl` sang cổng thanh toán | — | `src/services/paymentService.js:28-34` |
| 3 | Quay về `/don-hang` từ cổng thanh toán (có `vnp_TxnRef` hoặc `partnerCode` trên query URL) | Xóa query khỏi URL, hiện banner vàng `"Đang xác nhận kết quả thanh toán..."` và gọi xác nhận | `POST /api/payments/{orderCode}/confirm-return` với toàn bộ query `params` | `src/pages/OrdersPage.jsx:149-155, 182-184, 198-210`, `src/services/paymentService.js:21-25` |
| 4 | (Xác nhận xong) | Xóa `pendingPaymentOrderCode`; nếu `paid === true` hiện banner `"Thanh toán thành công! Đơn {orderCode} đang chờ 8Threads xác nhận."`; nếu `paid === false` hiện banner lỗi kèm gợi ý bấm `"THANH TOÁN"` thử lại | `GET /api/users/orders` | `src/pages/OrdersPage.jsx:210-216, 227` |

### Luồng thay thế / ngoại lệ
- **Thanh toán lại đơn chưa thanh toán (`canPay === true`):** Trên `/don-hang`, nhấn nút `"THANH TOÁN"` gọi `paymentService.redirectToGateway(orderCode)` (`OrdersPage.jsx:270-276`, `OrdersList.jsx:88-93`).
- **Lỗi tạo link thanh toán khi vừa đặt đơn:** Chuyển về `/don-hang` với `state: { paymentError }` (`CheckoutPage.jsx:263-267`).
- **Mất `pendingPaymentOrderCode` khi quay về:** Hiện banner `"Đã quay về từ cổng thanh toán. Kiểm tra trạng thái đơn bên dưới."` (`OrdersPage.jsx:202-203`).

---

## UC28 – Xác nhận đã nhận hàng
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có nút, modal hay API gọi nào cho phép Customer tự xác nhận đã nhận hàng trên Frontend).

---

## UC29 – Xem lịch sử đơn
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/don-hang` → `OrdersPage`, `OrdersHeader`, `OrdersList` (`src/App.jsx:107`, `src/pages/OrdersPage.jsx:163-380`, `src/components/orders/OrdersList.jsx:1-190`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/don-hang` | Hiển thị cache `cached_user_orders` (trừ khi vừa đặt hàng/quay từ cổng thanh toán), tải danh sách từ server | `GET /api/users/orders` | `src/pages/OrdersPage.jsx:190-237`, `src/services/userService.js:63-66` |
| 2 | Chọn tab lọc (`Tất cả`, `Chờ thanh toán`, `Chờ xác nhận`, `Đang xử lý`, `Đang giao hàng`, `Hoàn thành`, `Đã hủy`) | Lọc client-side theo `order.status` | — | `src/pages/OrdersPage.jsx:247-249, 336-353`, `src/constants/orderStatus.js:14-22` |
| 3 | Nhấn `"XEM CHI TIẾT"` trên thẻ đơn | Điều hướng tới `/don-hang/{orderCode}` | — | `src/components/orders/OrdersList.jsx:104-106` |

### Điểm cần lưu ý
- Nút `"THEO DÕI ĐƠN"` (khi `status === "shipping"`) và `"MUA LẠI"` (khi `status === "delivered" || status === "cancelled"`) trên `OrdersList.jsx:107-110, 125-128` đều là `<Link to={detailUrl}>` dẫn về trang chi tiết đơn, không có modal theo dõi vận đơn hay logic thêm lại toàn bộ giỏ hàng.

---

## UC30 – Xem chi tiết đơn
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/don-hang/:id` → `OrderDetailPage`, `OrderDetailIntro`, `OrderDetailMain` (`src/App.jsx:108`, `src/pages/OrderDetailPage.jsx:11-102`, `src/components/order/OrderDetailMain.jsx:1-460`).
- **Điều kiện hiển thị:** Bọc trong `<CustomerRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/don-hang/{orderCode}` | Tải chi tiết đơn; hiển thị stepper 5 bước (`Đã tiếp nhận` → `Chờ xác nhận` → `Đã xác nhận` → `Đang giao hàng` → `Đã giao hàng`), sản phẩm, địa chỉ, bảng tiền | `GET /api/users/orders/{cleanCode}` (nếu `id === "chi-tiet"` thì gọi `GET /api/users/orders` lấy đơn đầu) | `src/pages/OrderDetailPage.jsx:24-54`, `src/services/userService.js:71-74` |
| 2 | (Nếu `order.status === "DELIVERED"`) | Gọi kiểm tra điều kiện hậu mãi từng sản phẩm | `afterSalesService.getEligibility(order.orderCode)` *(hàm chưa tồn tại trong `afterSalesService.js`)* | `src/components/order/OrderDetailMain.jsx:149-164` |

### Điểm cần lưu ý
- `OrderDetailMain.jsx:198` hiển thị thanh toán chỉ check `order.paymentStatus === "PAID" ? "Đã thanh toán" : "Chưa thanh toán"` (nên `REFUND_PENDING` bị hiển thị sai thành `"Chưa thanh toán"`).
- `OrderDetailMain.jsx:338-347` hardcode tĩnh `"Giao hàng tiêu chuẩn"`, `"Đơn vị vận chuyển: Chưa cập nhật"`, `"Mã vận đơn: Chưa có"`.
- `App.jsx:106` khai báo `<Route path="/hoan-tat" element={<OrderCompletePage />} />` không có `:orderCode`, nhưng `OrderCompletePage.jsx:38` gọi `useParams()` lấy `orderCode` nên vào `/hoan-tat` sẽ luôn lỗi không tìm thấy đơn.

---

## UC35 – Hủy đơn (Customer)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/don-hang` (`OrdersPage.jsx:263-267`, `OrdersList.jsx:95-103`) và `/don-hang/:id` (`OrderDetailMain.jsx:401-421`) → `CancelReasonForm` (`src/components/order/CancelReasonForm.jsx:1-97`).
- **Điều kiện hiển thị:** Tại `OrdersList.jsx:95`: `order.canCancel === true`; tại `OrderDetailMain.jsx:401`: `effectiveStatus === "PENDING"`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"HỦY ĐƠN HÀNG"` | Mở form `CancelReasonForm` | — | `src/components/orders/OrdersList.jsx:96-102`, `src/components/order/OrderDetailMain.jsx:402-415` |
| 2 | Chọn 1 trong 5 lý do có sẵn hoặc chọn `"Lý do khác..."` và nhập textarea (`maxLength={1000}`) | Cập nhật `selectedReason` / `customReason` | — | `src/components/order/CancelReasonForm.jsx:4-10, 44-80` |
| 3 | Nhấn `"Xác nhận hủy"` | Kiểm tra lý do; cập nhật trạng thái đơn sang `CANCELLED` và hiện banner `"Hủy đơn hàng {orderCode} thành công."` | `POST /api/orders/{orderCode}/cancel` với `{ reason }` | `src/components/order/CancelReasonForm.jsx:25-42`, `src/services/orderService.js:32-38`, `src/pages/OrdersPage.jsx:263-267` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Lý do hủy | `!reason` (chưa chọn hoặc lý do khác rỗng) | `"Vui lòng chọn lý do hủy đơn."` | `src/components/order/CancelReasonForm.jsx:27-30` |

### Điểm cần lưu ý
- `OrderDetailMain.jsx:401` chỉ kiểm tra `effectiveStatus === "PENDING"` mà không kiểm tra `order.canCancel`, nên đơn `PENDING_PAYMENT` có nút hủy ở `/don-hang` nhưng không có ở `/don-hang/:id`.

---

## UC31 – Xem danh sách đơn (Admin), UC32 – Tìm kiếm đơn, UC33 – Lọc đơn
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/orders` → `AdminOrderManagement` (`src/App.jsx:72`, `src/pages/admin/AdminOrderManagement.jsx:351-670`, `src/services/adminOrderService.js:11-38`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/orders` (UC31) | Tải 10 đơn/trang (`size = 10`, mặc định `createdAt desc`) và hiển thị 4 thẻ thống kê | `GET /api/admin/orders?page=0&size=10&sortBy=createdAt&sortDirection=desc` | `src/pages/admin/AdminOrderManagement.jsx:385-426`, `src/services/adminOrderService.js:11-31` |
| 2 | Nhập từ khóa vào ô tìm mã đơn/tên/SĐT (UC32) | Debounce `350ms`, reset `page = 0` | `GET /api/admin/orders?search=...` | `src/pages/admin/AdminOrderManagement.jsx:416-418, 540-545` |
| 3 | Chọn tab trạng thái (`Tất cả`, `Chờ thanh toán`, `Chờ xác nhận`, `Đã xác nhận`, `Đang giao`, `Đã giao`, `Đã hủy`) hoặc dropdown sắp xếp (UC33) | Reset `page = 0` và tải lại bảng | `GET /api/admin/orders?status=...&sortBy=...&sortDirection=...` | `src/pages/admin/AdminOrderManagement.jsx:351-359, 555-560` |
| 4 | Nhấn icon mắt trên dòng đơn (UC31) | Mở `OrderDialog` xem chi tiết đơn | `GET /api/admin/orders/{orderCode}` | `src/pages/admin/AdminOrderManagement.jsx:168`, `src/services/adminOrderService.js:35-38` |

---

## UC34 – Cập nhật trạng thái đơn & UC36 – Hủy đơn bởi Admin
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/orders` → `OrderDialog` → `StatusUpdatePanel`, `CancelReasonModal` (`src/pages/admin/AdminOrderManagement.jsx:45-155, 461-470`, `src/services/adminOrderService.js:46-64`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`. Các nút chuyển trạng thái chỉ hiển thị theo bảng chuyển hợp lệ `ORDER_STATUS_TRANSITIONS[order.status]`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `OrderDialog` và nhấn nút chuyển trạng thái (vd: `Đã xác nhận`, `Đang giao`, `Đã giao`) (UC34) | Cập nhật trạng thái đơn trong dialog & bảng, hiện toast `"Đã cập nhật trạng thái đơn {orderCode}."` | `PATCH /api/admin/orders/{orderCode}/status` với `{ status }` | `src/pages/admin/AdminOrderManagement.jsx:103-155, 461-470`, `src/services/adminOrderService.js:46-53` |
| 2 | Nhấn nút `"Hủy đơn"` (UC36) | Mở `CancelReasonModal` (`AdminOrderManagement.jsx:45-82`) | — | `src/pages/admin/AdminOrderManagement.jsx:110-112` |
| 3 | Nhập lý do hủy (`maxLength={1000}`) và nhấn `"Xác nhận hủy đơn"` | Đóng modal, cập nhật đơn sang `CANCELLED` và hiện toast | `PATCH /api/admin/orders/{orderCode}/status` với `{ status: "CANCELLED", note: reason }` | `src/pages/admin/AdminOrderManagement.jsx:64-78, 461-470` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Lý do hủy (Admin) | `!reason.trim()`, `maxLength={1000}` | Nút `"Xác nhận hủy đơn"` bị `disabled` | `src/pages/admin/AdminOrderManagement.jsx:64, 74` |

---

## UC55 – Tự động xác nhận giao hàng (Tác vụ nền)
- **Trạng thái hiển thị trên FE:** FE không có polling/WebSocket cho tác vụ này. Kết quả chỉ hiển thị khi tải lại `/don-hang`, `/don-hang/:id` hoặc `/admin/orders`: trạng thái đơn thành `DELIVERED` (`Hoàn thành` / `Đã giao`), đồng thời mở khóa nút `"ĐÁNH GIÁ"` và `"YÊU CẦU TRẢ HÀNG/ĐỔI HÀNG"` (`OrdersList.jsx:48-76, 111-124`).

## UC56 – Gửi email thông báo (Tác vụ nền)
- **Trạng thái hiển thị trên FE:** FE không có màn hình hay nhật ký email khách hàng. Tại `/thanh-toan` (`CheckoutForm.jsx:71-73`), FE bắt buộc nhập `customerEmail` để gửi kèm `POST /api/orders`.

## UC57 – Tự động hủy đơn quá hạn thanh toán (Tác vụ nền)
- **Trạng thái hiển thị trên FE:** FE không có đồng hồ đếm ngược tự động hủy. Trước khi quá hạn, `/don-hang` hiển thị `"Thanh toán trước HH:mm để giữ đơn"` khi `o.canPay && o.paymentDeadline` (`OrdersPage.jsx:95-96`), và `/admin/orders` hiển thị `order.paymentDeadline` (`AdminOrderManagement.jsx:302-304`). Sau khi BE tự động hủy, khi tải lại trang đơn mang trạng thái `CANCELLED` (`Đã hủy`) và hiển thị `o.cancelReason` (`OrdersPage.jsx:98-100`).

---

## UC47 – Quản lý mã giảm giá
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/promotions` → `AdminPromotionManagement` (`CouponForm`, `DetailDialog`) (`src/App.jsx:74`, `src/pages/admin/AdminPromotionManagement.jsx:71-730`, `src/services/adminCouponService.js:1-94`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`. Nút `"Xóa"` trong `DetailDialog` chỉ hiện khi `coupon.usageCount === 0 || coupon.usageCount == null` (`AdminPromotionManagement.jsx:333, 441`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/promotions` | Tải 10 mã/trang; hỗ trợ tìm kiếm debounce `350ms`, lọc tab (`Tất cả`, `Đang hoạt động`, `Tạm dừng`), sắp xếp (`newest`, `oldest`, `expires`) | `GET /api/admin/coupons?page=0&size=10&...` | `src/pages/admin/AdminPromotionManagement.jsx:515, 651-653`, `src/services/adminCouponService.js:10-33` |
| 2 | Nhấn `"Tạo mã mới"` hoặc sửa mã → điền thông tin và submit | Kiểm tra `code`, lưu và tải lại danh sách | `POST /api/admin/coupons` hoặc `PUT /api/admin/coupons/{id}` | `src/pages/admin/AdminPromotionManagement.jsx:71-299`, `src/services/adminCouponService.js:41-55` |
| 3 | Nhấn xem chi tiết → nhấn `"Xóa"` (khi chưa có lượt dùng) | Hiện xác nhận xóa rồi xóa mã | `GET /api/admin/coupons/{id}`, `DELETE /api/admin/coupons/{id}` | `src/pages/admin/AdminPromotionManagement.jsx:303-455`, `src/services/adminCouponService.js:35-62` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| `code` | Tự bỏ dấu, viết hoa, bỏ ký tự ngoài `A-Z0-9`; rỗng khi submit | `"Vui lòng nhập mã khuyến mãi."` | `src/pages/admin/AdminPromotionManagement.jsx:106-123` |
| `code` định dạng | `!/^[A-Z0-9]+$/.test(cleanCode)` | `"Mã khuyến mãi chỉ được chứa chữ in hoa không dấu và số, viết liền (VD: QUOCKHANH29)."` | `src/pages/admin/AdminPromotionManagement.jsx:124-127` |
| Các trường khác (`name`, `discountValue`, `startsAt`, `expiresAt`) | Form đặt thuộc tính `noValidate`, nên HTML5 `required`/`min`/`max` bị vô hiệu hóa ở trình duyệt | Lỗi do BE trả về hiển thị tại `formError` | `src/pages/admin/AdminPromotionManagement.jsx:164` |

---

## UC48 – Áp dụng mã giảm giá
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/gio-hang` (`CartSummary.jsx:22-61, 82-110`), `/thanh-toan` (`CheckoutPage.jsx:190-226`, `CheckoutSummary.jsx:82-124`).
- **Điều kiện hiển thị:** Ô nhập mã luôn hiển thị trên `CartSummary` và `CheckoutSummary`; nút `"ÁP DỤNG"` bị `disabled` khi `!coupon.trim()` hoặc đang tải.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập mã (tự viết hoa, `maxLength={50}`) và nhấn `"ÁP DỤNG"` | Gọi API kiểm tra mã theo `subtotal` | `POST /api/coupons/preview` với `{ code, subtotal }` | `src/components/cart/CartSummary.jsx:36-60`, `src/pages/CheckoutPage.jsx:190-205`, `src/services/orderService.js:41-44` |
| 2 | (Mã hợp lệ) | Hiện mô tả từ `describeCoupon()` + số tiền giảm `Math.min(discountAmount, subtotal)` và đổi nút thành `"BỎ MÃ"` | — | `src/utils/couponText.js:4-13`, `src/pages/CheckoutPage.jsx:187` |
| 3 | (Chuyển từ giỏ hàng sang thanh toán) | `couponCode` truyền qua `location.state.couponCode` và tự gọi `applyCoupon` lại khi `subtotal > 0` | `POST /api/coupons/preview` | `src/components/cart/CartSummary.jsx:71`, `src/pages/CheckoutPage.jsx:218-226` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Chưa chọn sản phẩm (ở Giỏ hàng) | `!hasItems` | `"Vui lòng chọn sản phẩm trước khi áp dụng mã"` | `src/components/cart/CartSummary.jsx:40-43` |
| Mã trống | `!coupon.trim()` | Nút `"ÁP DỤNG"` bị `disabled` | `src/components/cart/CartSummary.jsx:95` |

### Luồng thay thế / ngoại lệ
- **Thay đổi `subtotal`:** `appliedCoupon` tự reset về `null` để khách áp lại (`CartSummary.jsx:29-31`, `CheckoutPage.jsx:213-215`).
- **Lỗi API (hết hạn, không đủ điều kiện...):** Hiện `getOrderErrorMessage(error)` ngay dưới ô nhập mã (`role="alert"`).

---

## UC37 – Xem danh sách (Khách hàng - Admin)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/customers` → `AdminCustomerManagement` (`src/App.jsx:73`, `src/pages/admin/AdminCustomerManagement.jsx:272-580`, `src/services/adminCustomerService.js:7-36`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`. Dropdown lọc trạng thái bị `disabled` khi `activeTab === 'locked'` (`AdminCustomerManagement.jsx:462`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/customers` | Tải 4 thẻ thống kê và bảng 9 khách hàng/trang (`PAGE_SIZE = 9`, mặc định `sortDirection: 'desc'`) | `GET /api/admin/customers/stats`, `GET /api/admin/customers?page=0&size=9&sortDirection=desc` | `src/pages/admin/AdminCustomerManagement.jsx:13, 296-341`, `src/services/adminCustomerService.js:7-36` |
| 2 | Chuyển tab (`Tất cả`/`Đã khóa`), lọc trạng thái (`active`/`locked`), đổi sắp xếp (`newest`/`oldest`) hoặc phân trang | Reset `page = 0` (trừ phân trang) và tải lại bảng | `GET /api/admin/customers?...` | `src/pages/admin/AdminCustomerManagement.jsx:343-363, 446-559` |
| 3 | Nhấn nút xuất CSV | Xuất các dòng được chọn hoặc trang hiện tại ra CSV | — | `src/pages/admin/AdminCustomerManagement.jsx:372-382` |

### Luồng thay thế / ngoại lệ
- **Lỗi `getCustomers()`:** Hiện toast `err?.message || 'Không thể tải danh sách khách hàng.'` (`AdminCustomerManagement.jsx:325-326`).
- **Danh sách rỗng:** Hiện `"Không tìm thấy khách hàng phù hợp."` (`AdminCustomerManagement.jsx:539-541`).

---

## UC38 – Tìm kiếm (Khách hàng - Admin)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/customers` → `AdminCustomerManagement.jsx:287, 318, 336-341, 355-358, 456-459`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhập tên, mã KH, email hoặc SĐT vào ô tìm kiếm | Debounce `200ms`, reset `page = 0` và tải lại bảng | `GET /api/admin/customers?search={query.trim()}` | `src/pages/admin/AdminCustomerManagement.jsx:318, 336-341, 355-358, 456-459` |

---

## UC39 – Xem chi tiết (Khách hàng - Admin)
- **Trạng thái cài đặt:** MỘT PHẦN (mở modal xem trực tiếp dữ liệu từ hàng danh sách; không gọi API chi tiết).
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/customers` → `AdminCustomerManagement.jsx:145-269, 531-534, 566-568`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn icon mắt hoặc menu 3 chấm → `"Xem chi tiết"` | Mở modal `CustomerDialog` hiển thị Thông tin cá nhân, Tài khoản, Lịch sử mua hàng từ object `c` có sẵn | — (không gọi API) | `src/pages/admin/AdminCustomerManagement.jsx:64-66, 145-269, 531-534` |

### Điểm cần lưu ý
- `adminCustomerService.getCustomerDetail(id)` (`GET /api/admin/customers/${id}`, `src/services/adminCustomerService.js:38-41`) đã được viết nhưng **không được gọi** trong `AdminCustomerManagement.jsx`.

---

## UC40 – Thống kê sản phẩm, UC41 – Thống kê đơn hàng, UC43 – Thống kê doanh thu
- **Trạng thái cài đặt:** MỘT PHẦN (dữ liệu chủ yếu là **hardcode/giả lập** trên `AdminStatistics.jsx`; riêng số liệu tổng quan theo ngày có thật ở `AdminDashboard.jsx` thuộc UC42).
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/statistics` → `AdminStatistics` (`src/App.jsx:75`, `src/pages/admin/AdminStatistics.jsx:1-152`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/statistics` | Render 4 thẻ KPI, `RevenueChart`, `CategoryChart` từ mảng hardcode; riêng bảng sản phẩm bán chạy gọi API lấy 5 sản phẩm | `GET /api/products?pageSize=5&sortBy=viewCount&sortDirection=desc` | `src/pages/admin/AdminStatistics.jsx:17-60, 67-100, 134-141` |
| 2 | Chọn kỳ (`7 ngày` / `30 ngày` / `Tháng này`) hoặc lọc danh mục hoặc xuất CSV | Đổi text `dateRange` (không gọi lại API); lọc danh mục client-side; xuất `bao-cao-thong-ke.csv` | — | `src/pages/admin/AdminStatistics.jsx:102-131` |

### Điểm cần lưu ý
- **Dữ liệu giả / hardcode nghiêm trọng:**
  - `AdminStatistics.jsx:134-141`: 4 KPI (`128.400.000 ₫`, `214`, `326`, `600.000 ₫`), `revenueByDay`, `ordersByDay`, `categories` (`lines 25-60`) đều là số liệu tĩnh.
  - `AdminStatistics.jsx:73-90` (UC40): dù gọi `GET /api/products`, số lượng bán (`units = [12, 10, 8, 6, 4]`), tỷ trọng và tăng trưởng (`+15%`, `+19%`...) đều tính giả lập từ hằng số.
  - Nút `"Theo ngày"` (`line 32`) và `.stats-date-range` (`line 130`) không gắn handler. Timestamp footer hardcode `"23:59, 25/10/2026"` (`line 148`).

---

## UC42 – Báo cáo tổng quan
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin`, `/admin/dashboard` → `AdminDashboard` (`src/App.jsx:68-69`, `src/pages/admin/AdminDashboard.jsx:1-330`, `src/services/adminDashboardService.js:6-14`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin` hoặc `/admin/dashboard` (mặc định `days = 7`) | Hiển thị 4 `MetricCard`, biểu đồ SVG `RevenueChart`, khối `"Cần xử lý"`, bảng `"Đơn hàng gần đây"`, danh sách `"Sản phẩm bán chạy"` | `GET /api/admin/dashboard?days=7` | `src/pages/admin/AdminDashboard.jsx:177-193, 224-318`, `src/services/adminDashboardService.js:10-13` |
| 2 | Đổi dropdown kỳ (`7 ngày` / `30 ngày` / `90 ngày`) | Tải lại dữ liệu theo `days` mới | `GET /api/admin/dashboard?days={days}` | `src/pages/admin/AdminDashboard.jsx:14-18, 234-237` |
| 3 | Nhấn các mục `"Cần xử lý"` hoặc dòng `"Đơn hàng gần đây"` | Điều hướng sang `/admin/orders` hoặc `/admin/products` | — | `src/pages/admin/AdminDashboard.jsx:240-257, 274` |

### Luồng thay thế / ngoại lệ
- **Lỗi API:** Hiện `<p className="admin-error" role="alert">` với `err?.message || 'Không tải được dữ liệu tổng quan.'` (`AdminDashboard.jsx:189, 222`).

---

## UC58 – Tạo yêu cầu (Đổi trả & hoàn tiền)
- **Trạng thái cài đặt:** MỘT PHẦN (tạo yêu cầu trả hàng hoạt động trên `/don-hang`; trên `/don-hang/:id` thiếu modal và gọi hàm `getEligibility` không tồn tại; chỉ gửi yêu cầu trả hàng, không có chọn loại đổi hàng/bảo hành).
- **Actor truy cập được (theo code):** Customer (`CustomerRoute`).
- **Route / màn hình / component:** `/don-hang` (`OrdersList.jsx:111-124, 180-188`) → `ReturnRequestModal` (`src/components/order/ReturnRequestModal.jsx:1-470`, `src/services/afterSalesService.js:4-32`).
- **Điều kiện hiển thị:** Nút `"YÊU CẦU TRẢ HÀNG/ĐỔI HÀNG"` hiển thị khi `isDelivered` (`order.rawStatus === "DELIVERED" || (!order.rawStatus && order.status === "delivered")`, `OrdersList.jsx:16, 111`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn `"YÊU CẦU TRẢ HÀNG/ĐỔI HÀNG"` trên đơn đã giao tại `/don-hang` | Mở `ReturnRequestModal` (chọn sẵn sản phẩm đầu tiên, `quantity = 1`, `reasonCode = "DEFECTIVE"`) | — | `src/components/orders/OrdersList.jsx:112-123`, `src/components/order/ReturnRequestModal.jsx:22-26` |
| 2 | Chọn sản phẩm, số lượng, lý do (`DEFECTIVE`, `WRONG_ITEM`, `DAMAGED_IN_SHIPPING`, `NOT_AS_DESCRIBED`), nhập mô tả, chọn 1–5 ảnh | Kiểm tra file ảnh; hiển thị danh sách tên file đã chọn (có nút `x` xóa từng ảnh) | — | `src/components/order/ReturnRequestModal.jsx:6-13, 45-75, 250-435` |
| 3 | Nhấn `"GỬI YÊU CẦU"` | Kiểm tra token & validation; gửi form multipart | `POST /api/after-sales/returns` (`FormData`: `orderCode`, `orderItemId`, `quantity`, `reasonCode`, `description`, `images[]`) | `src/components/order/ReturnRequestModal.jsx:126-144`, `src/services/afterSalesService.js:4-32` |
| 4 | (API thành công) | Hiện màn hình thành công `"Tạo yêu cầu trả hàng thành công!"` kèm `requestCode`, `status` và reload danh sách đơn | `GET /api/users/orders` | `src/components/order/ReturnRequestModal.jsx:146-151, 218-248` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Số lượng ảnh khi chọn | `selectedFiles.length > 5` hoặc `images.length > 5` | `"Chỉ được tải tối đa 5 ảnh."` | `src/components/order/ReturnRequestModal.jsx:51-57, 112-114` |
| Loại file ảnh | `!file.type.startsWith("image/")` | `"Chỉ chấp nhận tệp hình ảnh."` | `src/components/order/ReturnRequestModal.jsx:60-71` |
| Thiếu ảnh khi submit | `images.length === 0` | `"Vui lòng tải lên ít nhất một ảnh minh chứng."` | `src/components/order/ReturnRequestModal.jsx:108-110` |
| Sản phẩm / Số lượng | `!selectedProduct?.id` / `< 1` hoặc `> selectedProduct.quantity` | `"Vui lòng chọn sản phẩm cần trả."` / `"Số lượng trả không hợp lệ."` | `src/components/order/ReturnRequestModal.jsx:84-94` |
| Lý do | `!reasonCode` | `"Vui lòng chọn lý do trả hàng."` | `src/components/order/ReturnRequestModal.jsx:96-98` |
| Mô tả | `!description.trim()` / `> 2000` ký tự | `"Vui lòng mô tả tình trạng sản phẩm."` / `"Mô tả không được vượt quá 2000 ký tự."` | `src/components/order/ReturnRequestModal.jsx:100-106` |

### Luồng thay thế / ngoại lệ
- **Chưa đăng nhập / HTTP 401:** Chuyển `/dang-nhap` hoặc `authService.logout("/dang-nhap")` (`ReturnRequestModal.jsx:127-129, 160-163`).
- **HTTP 400:** Map lỗi từng trường từ `responseData.data` (`ReturnRequestModal.jsx:165-171`).

### Điểm cần lưu ý
- `OrderDetailMain.jsx:153` gọi `afterSalesService.getEligibility(order.orderCode)` nhưng **hàm này không tồn tại** trong `afterSalesService.js` (lỗi bị nuốt im lặng tại dòng 158-160).
- `ReturnRequestModal.jsx` không kiểm tra dung lượng file (5 MB) và không giới hạn chỉ JPG/PNG (chỉ check `image/*`).

---

## UC59 – Theo dõi yêu cầu (Đổi trả & hoàn tiền)
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có trang, modal hay API phía Customer để xem danh sách/trạng thái yêu cầu trả hàng đã tạo).

## UC60 – Hủy yêu cầu (Đổi trả & hoàn tiền)
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có nút hay API cho phép Customer hủy yêu cầu đổi trả trên FE).

---

## UC61 – Quản lý yêu cầu (Admin)
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/after-sales` → `AdminAfterSalesManagement` (`src/App.jsx:80`, `src/pages/admin/AdminAfterSalesManagement.jsx:1-700`, `src/services/adminAfterSalesService.js:1-74`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/after-sales` | Tải toàn bộ yêu cầu, tính 4 thẻ thống kê, lọc/sắp xếp/phân trang 10 dòng/trang (`PAGE_SIZE = 10`) | `GET /api/admin/after-sales/returns` | `src/pages/admin/AdminAfterSalesManagement.jsx:65, 147-225`, `src/services/adminAfterSalesService.js:14-28` |
| 2 | Tìm kiếm (debounce `300ms`), chọn tab trạng thái, sắp xếp (`newest`/`oldest`) | Lọc client-side trên dữ liệu đã tải | — | `src/pages/admin/AdminAfterSalesManagement.jsx:177-214, 347-390` |
| 3 | Nhấn icon mắt trên dòng yêu cầu | Mở modal chi tiết hiển thị mô tả, thông tin khách, ảnh minh chứng (`imageUrls`), ghi chú và các nút xử lý | `GET /api/admin/after-sales/returns/{id}` | `src/pages/admin/AdminAfterSalesManagement.jsx:236-248, 521-700`, `src/services/adminAfterSalesService.js:30-33` |

---

## UC62 – Duyệt/từ chối
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/after-sales` → `AdminAfterSalesManagement.jsx:276-285, 613-633`, `adminAfterSalesService.js:35-49`.
- **Điều kiện hiển thị:** `selectedRequest.status === "PENDING"` (`AdminAfterSalesManagement.jsx:613`).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | (Duyệt) Nhập ghi chú tùy chọn (`#asm-note`) và nhấn `"Chấp nhận yêu cầu"` | Hiện toast `"Đã chấp nhận yêu cầu."`, tải lại chi tiết và danh sách | `PUT /api/admin/after-sales/returns/{id}/approve` với `{ adminNote? }` | `src/pages/admin/AdminAfterSalesManagement.jsx:276-277, 615-621`, `src/services/adminAfterSalesService.js:35-41` |
| 2 | (Từ chối) Nhập lý do từ chối (`#asm-reject`) và nhấn `"Từ chối yêu cầu"` | Hiện toast `"Đã từ chối yêu cầu."`, tải lại chi tiết và danh sách | `PUT /api/admin/after-sales/returns/{id}/reject` với `{ rejectReason }` | `src/pages/admin/AdminAfterSalesManagement.jsx:279-285, 624-630`, `src/services/adminAfterSalesService.js:43-49` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Lý do từ chối | `!rejectReason.trim()` | Nút `"Từ chối yêu cầu"` bị `disabled`; hoặc hiện `"Vui lòng nhập lý do từ chối."` | `src/pages/admin/AdminAfterSalesManagement.jsx:280-283, 628` |

---

## UC63 – Nhận & kiểm tra hàng trả
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/after-sales` → `AdminAfterSalesManagement.jsx:287-305, 635-678`, `adminAfterSalesService.js:51-73`.
- **Điều kiện hiển thị:** Theo từng trạng thái: `APPROVED` (Nhận hàng), `RECEIVED` (Bắt đầu kiểm tra), `INSPECTING` (Hoàn tất kiểm tra).

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | (`APPROVED`) Nhập mã vận đơn trả (`#asm-tracking`, tùy chọn), ghi chú (`#asm-receive-note`, tùy chọn) và nhấn `"Xác nhận đã nhận hàng"` | Toast `"Đã xác nhận nhận hàng."`, tải lại | `PUT /api/admin/after-sales/returns/{id}/receive` với `{ returnTrackingCode, adminNote }` | `src/pages/admin/AdminAfterSalesManagement.jsx:287-291, 635-650` |
| 2 | (`RECEIVED`) Nhập ghi chú kiểm tra (`#asm-inspect`, tùy chọn) và nhấn `"Bắt đầu kiểm tra"` | Toast `"Đã bắt đầu kiểm tra sản phẩm."`, tải lại | `PUT /api/admin/after-sales/returns/{id}/inspect` với `{ inspectionNote }` | `src/pages/admin/AdminAfterSalesManagement.jsx:292-295, 652-664` |
| 3 | (`INSPECTING`) Nhập kết luận kiểm tra (`#asm-conclusion`) và nhấn `"Hoàn tất kiểm tra"` | Toast `"Đã hoàn tất kiểm tra. Yêu cầu đang chờ quản lý quyết định hoàn tiền."`, tải lại | `PUT /api/admin/after-sales/returns/{id}/complete-inspection` với `{ inspectionNote }` | `src/pages/admin/AdminAfterSalesManagement.jsx:296-305, 666-678` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Kết luận kiểm tra (`INSPECTING`) | `!inspectionNote.trim()` | Nút `"Hoàn tất kiểm tra"` bị `disabled`; hoặc `"Vui lòng nhập kết luận kiểm tra sản phẩm."` | `src/pages/admin/AdminAfterSalesManagement.jsx:297-300, 673` |

### Điểm cần lưu ý
- `WAITING_RETURN` bị liệt kê trong `TERMINAL_STATUSES` (`AdminAfterSalesManagement.jsx:63`), nên nếu yêu cầu ở trạng thái `WAITING_RETURN`, Admin sẽ thấy thông báo không có thao tác khả dụng thay vì nút `"Xác nhận đã nhận hàng"`.

---

## UC64 – Gửi hàng đổi
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có nút, form hay API gửi hàng đổi trên FE).

## UC65 – Xử lý hoàn tiền
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY TRÊN FE (xử lý qua Telegram ngoài hệ thống).
- **Chi tiết trong code:** Khi yêu cầu ở trạng thái `WAITING_REFUND_APPROVAL`, màn hình Admin hiển thị thông báo: `"Đang chờ quản lý quyết định hoàn tiền"` — `"Kết quả kiểm tra đã được gửi đến quản lý qua Telegram. ADMIN không quyết định hoàn tiền tại trang này."` (`src/pages/admin/AdminAfterSalesManagement.jsx:680-685`).

## UC66 – Đóng yêu cầu hết hạn (Tác vụ nền)
- **Trạng thái hiển thị trên FE:** FE không có cơ chế đếm ngược hay thông báo riêng. Nếu BE tự đóng/hủy/từ chối yêu cầu quá hạn, Admin thấy trạng thái tương ứng (`CANCELLED` → `"Đã hủy"`, `REJECTED` → `"Đã từ chối"`) trong tab `"Từ chối / Hủy"` của `/admin/after-sales` (`AdminAfterSalesManagement.jsx:59-62`). Customer không có màn hình theo dõi yêu cầu.

## UC67 – Bổ sung thông tin tài khoản nhận hoàn tiền
- **Trạng thái cài đặt:** KHÔNG TÌM THẤY (không có form, modal hay API nhập thông tin ngân hàng nhận hoàn tiền trên FE).

---

## UC68 – Trò chuyện, UC69 – Tư vấn sản phẩm, UC70 – Giải đáp chính sách, UC71 – Tra cứu đơn qua chatbot
- **Trạng thái cài đặt:** ĐẦY ĐỦ (cả 4 UC dùng chung một widget Chatbot gọi duy nhất `POST /api/chat`).
- **Actor truy cập được (theo code):** Guest / Customer / Admin (hiển thị trên toàn bộ Storefront trong `<Layout />`, không hiển thị ở `/admin/*`).
- **Route / màn hình / component:** `Layout.jsx:14` → `ChatBot.jsx:1-402`, `chatService.js:1-47`.
- **Điều kiện hiển thị:** Nút mở chat nổi luôn hiển thị trên mọi trang Storefront; cửa sổ chat mở khi `isOpen === true`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Nhấn nút trigger mở Chatbot | Mở khung chat, cuộn xuống cuối và focus ô input sau `150ms`; hiển thị tin nhắn chào (kèm link `/ban-phim/1`, `/ban-phim`) và 5 chip gợi ý nhanh (tư vấn sp UC69, chính sách UC70, kiểm tra đơn UC71) | — | `src/components/common/ChatBot.jsx:13-32, 58-73` |
| 2 | Nhập tin nhắn hoặc nhấn 1 trong 5 chip `QUICK_PROMPTS` và nhấn gửi | Sinh `conversationId` lưu vào `sessionStorage.thread_chat_conversation_id` (nếu chưa có), hiện tin nhắn user, bật trạng thái typing (`isTyping = true`) | `POST /api/chat` với `{ message, conversationId }` (tự gắn JWT nếu đã đăng nhập, không gắn nếu là Guest) | `src/components/common/ChatBot.jsx:42-48, 78-112`, `src/services/chatService.js:10-26`, `src/services/api.js:15-20` |
| 3 | (Nhận phản hồi từ AI) | Render nội dung bot hỗ trợ `**bold**` và `[label](url)` (link nội bộ dùng `navigate(path)`, link ngoài mở tab mới) | — | `src/components/common/ChatBot.jsx:104-112, 149-202` |
| 4 | Nhấn nút `"Làm mới cuộc trò chuyện"` | Sinh `conversationId` mới, reset danh sách tin nhắn về `INITIAL_MESSAGES` | — | `src/components/common/ChatBot.jsx:142-147` |

### Validation phía FE
| Trường/thao tác | Quy tắc kiểm tra | Thông báo lỗi hiển thị (nguyên văn) | file:dòng |
|---|---|---|---|
| Tin nhắn rỗng / đang chờ | `!inputValue.trim() \|\| isTyping` | Nút gửi bị `disabled`; `handleSendMessage` return sớm | `src/components/common/ChatBot.jsx:80, 368` |

### Luồng thay thế / ngoại lệ
- **Phản hồi rỗng từ API:** `chatService.js:36-39` throw `"Không nhận được nội dung phản hồi từ trợ lý."`.
- **Lỗi API / mất mạng:** Hiện tin nhắn bot lỗi `` `**Không thể kết nối**: ${error.message || "Máy chủ không phản hồi."}` `` (`ChatBot.jsx:120-121`).

---

## UC49 – Xem Audit Log
- **Trạng thái cài đặt:** ĐẦY ĐỦ.
- **Actor truy cập được (theo code):** Admin (`AdminRoute`).
- **Route / màn hình / component:** `/admin/logs` → `AdminJournal` (`src/App.jsx:76`, `src/pages/admin/AdminJournal.jsx:1-438`, `src/services/adminAuditService.js:1-43`).
- **Điều kiện hiển thị:** Bọc trong `<AdminRoute />`.

### Luồng chính (theo đúng thứ tự thao tác thực tế)
| # | Người dùng làm gì (click/nhập) | Giao diện phản hồi gì | API gọi (method + URL + payload chính) | file:dòng |
|---|---|---|---|---|
| 1 | Mở `/admin/logs` | Tải 4 thẻ thống kê và bảng nhật ký (mặc định `page = 0`, `size = 10`) | `GET /api/admin/audit-logs`, `GET /api/admin/audit-logs/stats` | `src/pages/admin/AdminJournal.jsx:143-172`, `src/services/adminAuditService.js:4-31` |
| 2 | Nhập từ khóa & submit, tick `"Chỉ hiện bất thường"`, chọn Phân hệ/Trạng thái, đổi `size` (`10`/`25`/`50`) | Đặt `page = 0` (khi lọc/tìm) và tải lại bảng | `GET /api/admin/audit-logs?...` | `src/pages/admin/AdminJournal.jsx:190-282, 417-432` |
| 3 | Nhấn `"Xem"` / `"Ẩn"` trên dòng nhật ký | Mở rộng hàng chi tiết hiển thị `details`, `targetTable`/`targetId`, bảng diff `oldValues`/`newValues` và `aiExplanation` | — | `src/pages/admin/AdminJournal.jsx:87-100, 352-410` |
| 4 | Nhấn `"Tóm tắt AI"` | Hiển thị khung tóm tắt AI | `POST /api/admin/audit-logs/summarize` (`timeout: 30000`) | `src/pages/admin/AdminJournal.jsx:178-188, 229-237`, `src/services/adminAuditService.js:33-42` |
| 5 | Nhấn `"Xuất nhật kí"` | Tải về file `nhat-ki-he-thong.csv` của trang hiện tại | — | `src/pages/admin/AdminJournal.jsx:102-135, 223` |

### Luồng thay thế / ngoại lệ
- **Lỗi tải log:** `catch` đặt `logs = []` và hiện `"Không tìm thấy hoạt động phù hợp với bộ lọc."` (không hiện banner lỗi riêng, `AdminJournal.jsx:167-168, 413`).
- **Lỗi tóm tắt AI:** Hiện `'Không thể tạo tóm tắt AI: ' + (e.message || 'Lỗi kết nối')` (`AdminJournal.jsx:184`).

---

# BƯỚC 2: Các giá trị nghiệp vụ thực tế trong code

| Quy tắc | Giá trị trong FE | file:dòng |
|---|---|---|
| Số địa chỉ giao hàng tối đa | Không có ở FE (không kiểm tra giới hạn số lượng) | `src/pages/AddressBookPage.jsx`, `src/components/address/AddressPanel.jsx` |
| Bắt buộc chọn 1 địa chỉ mặc định | UI ghi chú `"Chỉ có một địa chỉ mặc định"`, không có nút bỏ mặc định trực tiếp trên địa chỉ đang mặc định; tại Checkout tự điền địa chỉ `isDefault` hoặc địa chỉ đầu tiên | `src/components/address/AddressPanel.jsx:20, 47-48`, `src/pages/CheckoutPage.jsx:126-127` |
| Thời hạn OTP | Không có ở FE (phụ thuộc lỗi từ BE) | `src/components/login/OtpVerificationForm.jsx` |
| Số lần nhập sai OTP | Không có ở FE | `src/components/login/OtpVerificationForm.jsx` |
| Nút gửi lại OTP & Cooldown | Có nút `"Gửi lại mã"`, cooldown **60 giây** ở cả đăng ký và quên mật khẩu | `src/components/login/OtpVerificationForm.jsx:8, 74`, `src/components/login/ForgotPasswordForm.jsx:24, 50` |
| Đổi trả: số ngày cho phép (7) | Không có hằng số ở FE (gọi `afterSalesService.getEligibility` nhưng hàm chưa tồn tại) | `src/components/order/OrderDetailMain.jsx:153` |
| Đổi trả: loại ảnh (JPG/PNG) | Input `accept="image/*"`, JS chỉ kiểm tra `file.type.startsWith("image/")` (không giới hạn chỉ JPG/PNG); riêng Admin upload ảnh sản phẩm giới hạn `image/jpeg`, `image/png`, `image/webp` | `src/components/order/ReturnRequestModal.jsx:61, 401`, `src/pages/admin/AdminProductManagement.jsx:134` |
| Đổi trả: dung lượng ảnh tối đa (5 MB) | Không có ở FE (Admin upload ảnh sản phẩm giới hạn `10 MB`) | `src/components/order/ReturnRequestModal.jsx`, `src/pages/admin/AdminProductManagement.jsx:138` |
| Đổi trả: số ảnh tối đa | `MAX_IMAGES = 5` (tối thiểu 1 ảnh); mô tả tối đa `2000` ký tự | `src/components/order/ReturnRequestModal.jsx:13, 104, 108` |
| Đổi trả: các lý do đổi trả | `DEFECTIVE` (`Sản phẩm bị lỗi`), `WRONG_ITEM` (`Giao sai sản phẩm`), `DAMAGED_IN_SHIPPING` (`Sản phẩm bị hư hỏng khi vận chuyển`), `NOT_AS_DESCRIBED` (`Sản phẩm không đúng mô tả`) | `src/components/order/ReturnRequestModal.jsx:6-11` |
| Đổi trả: trạng thái được phép hủy yêu cầu | Không có ở FE | — |
| Thời gian giữ hàng / hết hạn thanh toán (15 phút), đếm ngược | Không hardcode 15 phút và không có đếm ngược ở FE; chỉ hiển thị `o.paymentDeadline` (`"Thanh toán trước HH:mm để giữ đơn"`) | `src/pages/OrdersPage.jsx:94-97`, `src/pages/admin/AdminOrderManagement.jsx:302-304` |
| Phương thức giao hàng & tính phí vận chuyển | Lấy động từ `GET /api/shipping-methods`; mặc định chọn phương thức đầu tiên; phí = `Number(selectedShipping?.baseCost \|\| 0)` (`0` hiện `"Miễn phí"`) | `src/pages/CheckoutPage.jsx:76-82, 184-185`, `src/components/checkout/CheckoutForm.jsx:132` |
| Phương thức thanh toán (COD, VNPAY, MoMo) & luồng quay lại | Lấy từ `GET /api/payments/methods` (fallback COD); online gọi `POST /api/payments/{orderCode}/start`, lưu `pendingPaymentOrderCode` vào `sessionStorage`; quay lại `/don-hang` với `vnp_TxnRef` hoặc `partnerCode` → xóa query URL → `POST /api/payments/{orderCode}/confirm-return` | `src/pages/CheckoutPage.jsx:95-105, 255-268`, `src/services/paymentService.js:6-39`, `src/pages/OrdersPage.jsx:149-155, 198-219` |
| Điều kiện áp mã giảm giá & thông báo lỗi | Kiểm tra qua `POST /api/coupons/preview` với `{ code, subtotal }`; tại Giỏ hàng nếu `!hasItems` báo `"Vui lòng chọn sản phẩm trước khi áp dụng mã"`; lỗi điều kiện do BE trả về qua `getOrderErrorMessage(error)` | `src/components/cart/CartSummary.jsx:36-60`, `src/pages/CheckoutPage.jsx:190-205`, `src/services/orderService.js:41-60` |
| Khoảng đánh giá sao & điều kiện được đánh giá | Số nguyên `1` đến `5` sao (mặc định `5`); đơn phải ở trạng thái `DELIVERED`, sản phẩm chưa `reviewed` và có `id` + `productId` | `src/components/orders/ReviewModal.jsx:24, 79-83`, `src/components/orders/OrdersList.jsx:48-76`, `src/components/order/OrderDetailMain.jsx:261-306` |
| Chatbot: giới hạn tin nhắn, lỗi/ngoài phạm vi, hành vi với Guest | Không có `maxLength` hay giới hạn số tin nhắn (chỉ chặn rỗng và `isTyping`); không check ngoài phạm vi ở FE; lỗi mạng/rỗng hiện `"**Không thể kết nối**: ..."` hoặc `"Không nhận được nội dung phản hồi từ trợ lý."`; Guest được gửi `POST /api/chat` bình thường (không kèm JWT) | `src/components/common/ChatBot.jsx:80, 120-121, 353-368`, `src/services/chatService.js:23-39`, `src/services/api.js:15-20` |
| Trạng thái đơn hàng (Customer & Admin) | Customer: `PENDING_PAYMENT` (`Chờ thanh toán`), `PENDING` (`Chờ xác nhận`), `CONFIRMED` (`Đang xử lý`), `SHIPPING` (`Đang giao hàng`), `DELIVERED` (`Hoàn thành`), `CANCELLED` (`Đã hủy`). Admin: `PENDING_PAYMENT` (`Chờ thanh toán`, `info`), `PENDING` (`Chờ xác nhận`, `pending`), `CONFIRMED` (`Đã xác nhận`, `success`), `SHIPPING` (`Đang giao`, `info`), `DELIVERED` (`Đã giao`, `success`), `CANCELLED` (`Đã hủy`, `danger`) | `src/constants/orderStatus.js:5-12`, `src/services/adminOrderService.js:67-75`, `src/pages/admin/AdminOrderManagement.jsx:33-41` |
| Chuyển trạng thái đơn hàng cho phép (Admin) | `PENDING_PAYMENT` → `["CANCELLED"]`; `PENDING` → `["CONFIRMED", "CANCELLED"]`; `CONFIRMED` → `["SHIPPING", "CANCELLED"]`; `SHIPPING` → `["DELIVERED"]`; `DELIVERED` → `[]`; `CANCELLED` → `[]` | `src/services/adminOrderService.js:57-64` |
| Trạng thái yêu cầu đổi trả (Admin) | `PENDING` (`Chờ duyệt`, `pending` `#ddb76a`/`#2a2316`), `APPROVED` (`Đã chấp nhận`, `success` `#68c79a`/`#14261d`), `REJECTED` (`Đã từ chối`, `danger` `#f02b24`/`#2e1716`), `WAITING_RETURN` (`Chờ gửi hàng`, `pending`), `RECEIVED` (`Đã nhận hàng`, `info` `#86acdf`/`#182231`), `INSPECTING` (`Đang kiểm tra`, `info`), `WAITING_REFUND_APPROVAL` (`Chờ duyệt hoàn tiền`, `pending`), `REFUND_REJECTED` (`Từ chối hoàn tiền`, `danger`), `COMPLETED` (`Hoàn tất`, `success`), `CANCELLED` (`Đã hủy`, `danger`) | `src/pages/admin/AdminAfterSalesManagement.jsx:14-38`, `src/pages/admin/AdminOrderManagement.css:79-82` |
| Trạng thái hoàn tiền trên đơn hàng | Customer (`orderStatus.js`): `PAID` (`Đã thanh toán`), `UNPAID` (`Chưa thanh toán`), `REFUND_PENDING` (`Đang chờ hoàn tiền`). Admin: thêm `REFUNDED` (`Đã hoàn tiền`, `success`) | `src/constants/orderStatus.js:24-28`, `src/services/adminOrderService.js:77-82`, `src/pages/admin/AdminOrderManagement.jsx:35-36` |
| Các bắt buộc nhập lý do / kết luận | Khóa tài khoản: bắt buộc `reason.trim()` (max 500); Hủy đơn Admin: bắt buộc `reason.trim()` (max 1000); Hủy đơn Customer: bắt buộc chọn/nhập `reason` (max 1000); Từ chối đổi trả: bắt buộc `rejectReason.trim()`; Hoàn tất kiểm tra hàng trả: bắt buộc `inspectionNote.trim()` | `AdminCustomerManagement.jsx:120,133`, `AdminOrderManagement.jsx:64,74`, `CancelReasonForm.jsx:27-30`, `AdminAfterSalesManagement.jsx:280-283, 297-300` |

---

# BƯỚC 3: Phát hiện lệch ở cấp độ cấu trúc

## 1. Màn hình / nút / route có trong FE nhưng không thuộc UC nào trong danh sách
1. **Trang công khai:**
   - `/ve-8threads-team` (`TeamPage`, `src/App.jsx:114`) — trang giới thiệu nhóm 8Threads (nội dung tĩnh).
   - `/chinh-sach`, `/chinh-sach/:slug` (`PoliciesPage`, `PolicyDetailPage`, `src/App.jsx:115-116`) — 7 trang chính sách tĩnh.
   - `/` (`LandingPage`, `src/App.jsx:85`) — trang chủ giới thiệu sản phẩm, màu sắc, bộ sưu tập.
2. **Trang / route quản trị Admin:**
   - `/admin/settings` (`AdminSettings`, `src/App.jsx:77`) — cài đặt thông báo và kênh nhận (`EMAIL`, `TELEGRAM` ghi chú sắp hỗ trợ).
   - `/admin/help` (`AdminHelp`, `src/App.jsx:78`) — trung tâm trợ giúp FAQ tĩnh.
   - `/admin/profile` (`AdminProfile`, `src/App.jsx:79`) — cập nhật hồ sơ cá nhân của Admin.
   - `/admin/login` (`AdminLoginPage`, `src/App.jsx:67`) — cổng đăng nhập riêng cho Admin.
3. **Nút chức năng phụ trong các màn hình Admin / Storefront:**
   - Xuất CSV ở `/admin/orders` (`AdminOrderManagement.jsx:439-459`), `/admin/products` (`AdminProductManagement.jsx:1080-1105`), `/admin/customers` (`AdminCustomerManagement.jsx:372-382`), `/admin/statistics` (`AdminStatistics.jsx:111-119`), `/admin/logs` (`AdminJournal.jsx:102-135`).
   - Nút `"Tóm tắt AI"` trong `/admin/logs` (`AdminJournal.jsx:178-188`).
   - Nút xóa cứng sản phẩm (`IconTrash` → `DELETE /api/admin/products/{id}`, `AdminProductManagement.jsx:1032-1042`).
   - Route `/hoan-tat` (`OrderCompletePage`, `src/App.jsx:106`) — không được điều hướng tới từ Checkout và thiếu param `:orderCode` trên route.

## 2. UC có trong danh sách nhưng không có giao diện (hoặc không có phần tương ứng)
- **UC17 – Quản lý nhập kho:** `KHÔNG TÌM THẤY` giao diện (chỉ cho sửa trực tiếp `stockQuantity` trong form sửa sản phẩm).
- **UC52 – Xem lịch sử nhập kho:** `KHÔNG TÌM THẤY` giao diện.
- **UC22 – Xóa (Danh mục):** `KHÔNG TÌM THẤY` nút xóa trên UI (`categoryService.deleteCategory` chưa được gắn vào `AdminCategoryManagement.jsx`).
- **UC28 – Xác nhận đã nhận hàng (Customer):** `KHÔNG TÌM THẤY` nút/luồng xác nhận đã nhận hàng của khách hàng.
- **UC59 – Theo dõi yêu cầu (Đổi trả & hoàn tiền - Customer):** `KHÔNG TÌM THẤY` giao diện danh sách/chi tiết yêu cầu đổi trả cho khách hàng.
- **UC60 – Hủy yêu cầu (Đổi trả & hoàn tiền - Customer):** `KHÔNG TÌM THẤY` nút/luồng hủy yêu cầu đổi trả.
- **UC64 – Gửi hàng đổi:** `KHÔNG TÌM THẤY` giao diện/API gửi hàng đổi.
- **UC65 – Xử lý hoàn tiền:** `KHÔNG TÌM THẤY` thao tác trên FE (UI ghi rõ quản lý xử lý qua Telegram).
- **UC67 – Bổ sung thông tin tài khoản nhận hoàn tiền:** `KHÔNG TÌM THẤY` giao diện nhập thông tin ngân hàng nhận hoàn tiền.

## 3. Các luồng nhạy cảm về phân quyền (chỉ nêu theo code)
1. **`CustomerRoute` kiểm tra role không đồng nhất với `authService.isAdmin`:**
   - `CustomerRoute.jsx:4-7` chỉ kiểm tra `user.roles` là mảng chứa `"ADMIN"` hoặc `"ROLE_ADMIN"`. Trong khi đó `authService.isAdmin` (`authService.js:80-99`) còn nhận diện Admin qua `roleId === 2`, `role_id === 2`, `user.role === "ADMIN"`, `user.authorities`. Nếu tài khoản Admin chỉ có `user.role === "ADMIN"` hoặc `roleId === 2` (không có mảng `user.roles`), `CustomerRoute` không chặn và vẫn cho Admin truy cập `/gio-hang`, `/thanh-toan`, `/ho-so`, `/don-hang`, `/so-dia-chi`, `/doi-mat-khau`.
2. **`AdminLoginPage` `useEffect` kiểm tra role không đồng nhất:**
   - `AdminLoginPage.jsx:45` chỉ kiểm tra `user.role === 'ADMIN' || user.role === 'ROLE_ADMIN'` để tự redirect `/admin`, trong khi hàm `isAdminUser` ở dòng `14-32` hỗ trợ nhiều định dạng role hơn.
3. **Chatbot `/api/chat` mở cho Guest:**
   - `ChatBot.jsx` được gắn trong `Layout.jsx:14` nên Guest cũng gửi được `POST /api/chat` (kể cả chip `"Kiểm tra đơn hàng của tôi"` tại `ChatBot.jsx:31`) mà không có JWT; việc kiểm soát quyền tra cứu đơn phụ thuộc hoàn toàn vào backend.
4. **Không có cơ chế tự động logout khi API trả 401/403 ở `api.js`:**
   - `src/services/api.js:32-62` không xử lý HTTP 401/403 tập trung; nếu token hết hạn hoặc tài khoản bị khóa giữa phiên, người dùng vẫn ở trong giao diện được bảo vệ cho đến khi tự đăng xuất hoặc gặp lỗi API (ngoại trừ `ReturnRequestModal.jsx:160-163` và `ReviewModal.jsx:125-128`).
