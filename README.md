<<<<<<< HEAD
# 8ThreadTech - E-commerce Computer Store Frontend

> WWW Course Project - React 19 + Vite + TypeScript Single Page Application (SPA)

This is the frontend user interface for the 8ThreadTech E-commerce Computer Store project, built with React and TypeScript, fully compatible with the Spring Boot backend service.

## Repository Overview
- **Framework**: React 19 + Vite + TypeScript
- **Styling & Animations**: Modern CSS + GSAP (`gsap`, `@gsap/react`) + `@tabler/icons-react` + `@fontsource-variable/inter`
- **HTTP Client**: Axios (`src/api/axios.ts`)
- **Default Port**: `5173`
- **Backend Service**: Spring Boot REST API (`http://localhost:8080`)

## Project Structure

```
ecommerce-computer-store-frontend/
├── src/
│   ├── api/
│   │   └── axios.ts             # Configured Axios instance for Spring Boot backend
│   ├── assets/                  # High-resolution product images, keyboards, branding assets
│   ├── components/
│   │   └── product-detail/      # Product detail section components (Hero, Purchase, Reviews, etc.)
│   ├── hooks/                   # Custom animation and layout hooks (GSAP, Navbar, Parallax, etc.)
│   ├── layouts/                 # Page layouts (Layout.jsx)
│   ├── lib/                     # Libraries & GSAP configuration
│   ├── pages/                   # Storefront & Account pages
│   │   ├── admin/               # Admin pages (Dashboard, Products, Orders, Customers, Categories)
│   │   ├── LandingPage.jsx      # Showcase landing page
│   │   ├── ProductList.jsx      # Product listing with filters
│   │   ├── ProductDetailPage.jsx# Product detail and customization
│   │   ├── CartPage.jsx         # Shopping cart
│   │   ├── CheckoutPage.jsx     # Checkout workflow
│   │   ├── LoginPage.jsx        # Authentication (connected to backend API)
│   │   ├── RegisterPage.jsx     # Account registration
│   │   ├── OrdersPage.jsx       # Order history
│   │   ├── OrderDetailPage.jsx  # Order details & tracking
│   │   ├── ProfilePage.jsx      # User profile management
│   │   ├── AddressBookPage.jsx  # Address book management
│   │   ├── ChangePasswordPage.jsx # Password management
│   │   └── TeamPage.jsx         # 8Threads team introduction
│   ├── App.tsx                  # Core router & application layout
│   ├── App.css                  # Global component & theme styles
│   ├── index.css                # Base typography & layout
│   ├── main.tsx                 # Application entry point
│   └── vite-env.d.ts            # Vite client type declarations
├── index.html                   # HTML entry template
├── tsconfig.json                # TypeScript compiler configuration
├── vite.config.ts               # Vite configuration & API proxy settings
├── package.json                 # Project dependencies & scripts
└── README.md
```

## Running the Frontend

### Prerequisites
- Node.js (v18+) & npm
=======
# 8ThreadTech — Frontend

<div align="center">

**Nền tảng thương mại điện tử chuyên biệt cho bàn phím cơ, keycap và phụ kiện công nghệ**

[![React](https://img.shields.io/badge/React-19.2.7-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.1.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![React Router](https://img.shields.io/badge/React_Router-7.18.5-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![TanStack Query](https://img.shields.io/badge/TanStack_Query-5.108.2-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)](https://tanstack.com/query)
[![Axios](https://img.shields.io/badge/Axios-1.21.1-5A29E4?style=for-the-badge&logo=axios&logoColor=white)](https://axios-http.com/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15.1-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com/)
[![pnpm](https://img.shields.io/badge/pnpm-10.14.0-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.22.0-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

</div>

---

## Mục lục

1. [Giới thiệu](#giới-thiệu)
2. [Công nghệ sử dụng](#công-nghệ-sử-dụng)
3. [Tính năng chính](#tính-năng-chính)
4. [Hướng dẫn cài đặt và chạy dự án](#hướng-dẫn-cài-đặt-và-chạy-dự-án)
5. [Cấu trúc thư mục](#cấu-trúc-thư-mục)
6. [Hệ thống đường dẫn (Routes)](#hệ-thống-đường-dẫn-routes)
7. [Các lệnh thường dùng](#các-lệnh-thường-dùng)
8. [Xử lý sự cố thường gặp](#xử-lý-sự-cố-thường-gặp)
9. [Đội ngũ phát triển](#đội-ngũ-phát-triển)

---

## Giới thiệu

**8ThreadTech** là ứng dụng web frontend (Single Page Application) xây dựng bằng **React 19** và **Vite**, phục vụ hệ thống bán lẻ bàn phím cơ (nổi bật với dòng **THREAD 75**), keycap và phụ kiện. Dự án được thiết kế tách biệt hai phân hệ:

- **Storefront (Khách hàng):** Landing page tương tác cao kết hợp GSAP, danh mục sản phẩm, tìm kiếm ngữ nghĩa AI, giỏ hàng đồng bộ tức thì, thanh toán đa phương thức (COD, VNPAY, MoMo), quản lý đơn hàng, đánh giá sản phẩm, yêu cầu đổi trả và trợ lý ảo Chatbot.
- **Admin Portal (Quản trị viên):** Bảng điều khiển tổng quan, quản lý sản phẩm & biến thể (tải ảnh Cloudinary), danh mục, đơn hàng, yêu cầu hậu mãi (đổi trả/hoàn tiền), khách hàng, mã khuyến mãi, thống kê và nhật ký hệ thống (Audit Log kèm tóm tắt AI).

---

## Công nghệ sử dụng

| Hạng mục | Công nghệ | Phiên bản | Mục đích |
|---|---|---|---|
| Core Framework | React | `19.2.7` | Xây dựng giao diện người dùng theo hướng component |
| Build Tool | Vite | `8.1.0` | Dev server tốc độ cao và đóng gói production |
| Routing | React Router DOM | `7.18.5` | Điều hướng SPA và phân quyền route (`CustomerRoute`, `AdminRoute`) |
| Server State | TanStack React Query | `5.108.2` | Cache, prefetch và quản lý trạng thái truy vấn sản phẩm |
| HTTP Client | Axios | `1.21.1` | Giao tiếp REST API, tự động đính kèm JWT và chuẩn hóa lỗi |
| Authentication | `@react-oauth/google` | `0.13.5` | Tích hợp đăng nhập bằng tài khoản Google (OAuth 2.0) |
| Animation | GSAP & `@gsap/react` | `3.15.1` | Hiệu ứng cuộn trang (ScrollTrigger) và chuyển động mượt |
| Icon Set | `@tabler/icons-react` | `3.44.0` | Bộ biểu tượng giao diện đồng nhất |
| Typography | `@fontsource-variable/inter` | `5.2.8` | Font chữ hệ thống cho giao diện tiếng Việt |
| Package Manager | pnpm | `10.14.0` | Quản lý thư viện phụ thuộc |

---

## Tính năng chính

### Phân hệ Khách hàng (Storefront)
- **Tài khoản & Bảo mật:** Đăng ký kèm xác thực OTP 6 chữ số qua email, đăng nhập thường / Google OAuth, quên mật khẩu, cập nhật hồ sơ, sổ địa chỉ giao hàng (chọn Tỉnh/Thành phố & Phường/Xã), đổi mật khẩu.
- **Khám phá & Tìm kiếm:** Danh mục động, bộ lọc đa tiêu chí (khoảng giá, layout, chuẩn kết nối, loại switch, tình trạng kho), sắp xếp, tìm kiếm ngữ nghĩa AI (Semantic Search) ngay trên thanh điều hướng.
- **Mua sắm & Thanh toán:** Chọn biến thể màu sắc/switch, thêm vào giỏ (Optimistic UI), mua ngay, áp dụng mã giảm giá (xem trước mức giảm), chọn phương thức vận chuyển và thanh toán qua COD, VNPAY hoặc MoMo.
- **Hậu mãi & Tương tác:** Theo dõi tiến độ đơn hàng, hủy đơn có lý do, đánh giá sản phẩm (1–5 sao kèm nhận xét và thẻ gợi ý), tạo yêu cầu trả hàng kèm ảnh minh chứng, trò chuyện với Chatbot AI (tư vấn sản phẩm, chính sách, tra cứu đơn hàng).

### Phân hệ Quản trị (Admin)
- **Tổng quan & Giám sát:** Báo cáo tổng quan theo chu kỳ (7 / 30 / 90 ngày), biểu đồ doanh thu, danh sách việc cần xử lý, nhật ký Audit Log có lọc bất thường và tóm tắt AI.
- **Quản lý vận hành:** CRUD sản phẩm kèm nhiều biến thể và upload ảnh; quản lý danh mục; xử lý đơn hàng theo luồng trạng thái hợp lệ; duyệt/từ chối và kiểm tra hàng trả; khóa/mở khóa tài khoản khách hàng; tạo/sửa/xóa mã khuyến mãi; xuất báo cáo CSV.

---

## Hướng dẫn cài đặt và chạy dự án

Thực hiện tuần tự các bước dưới đây để khởi chạy ứng dụng trên máy cục bộ.

### Bước 1: Kiểm tra môi trường yêu cầu

Đảm bảo máy đã cài đặt:
- **Node.js:** phiên bản `>= 22.22.0` (kiểm tra bằng lệnh `node -v`)
- **pnpm:** phiên bản `10.x` (kiểm tra bằng lệnh `pnpm -v`)

Nếu chưa có `pnpm`, kích hoạt nhanh bằng Corepack (đi kèm sẵn với Node.js) hoặc cài qua `npm`:

```bash
corepack enable
# Hoặc cài trực tiếp qua npm:
npm install -g pnpm@10.14.0
```

> **Lưu ý về Backend:** Dự án Frontend giao tiếp với Backend qua tiền tố `/api` (mặc định proxy tới `http://127.0.0.1:8080` trong `vite.config.js`). Để sử dụng đầy đủ dữ liệu thật (đăng nhập, sản phẩm, giỏ hàng, đặt hàng, admin), hãy khởi chạy Backend trên cổng `8080` trước khi thao tác.

---

### Bước 2: Cài đặt thư viện phụ thuộc

Mở terminal tại thư mục gốc của dự án (thư mục chứa file `package.json`) và chạy:

```bash
pnpm install
```

*(Trong trường hợp không dùng `pnpm`, có thể thay thế bằng `npm install`, nhưng khuyến nghị sử dụng `pnpm` để khớp với `pnpm-lock.yaml`.)*

---

### Bước 3: Cấu hình biến môi trường

Tạo file `.env` tại thư mục gốc dự án (nếu chưa có) với các biến sau:

```env
# Để trống để dùng proxy /api -> http://127.0.0.1:8080 khi chạy dev,
# hoặc điền URL backend triển khai thực tế (ví dụ: http://localhost:8080)
VITE_API_BASE_URL=

# Google OAuth Client ID (tùy chọn, dùng cho tính năng Đăng nhập bằng Google)
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

- Nếu để trống `VITE_API_BASE_URL`, Vite dev server sẽ tự động chuyển tiếp mọi request `/api/*` sang `http://127.0.0.1:8080`.
- Nếu chưa cấu hình `VITE_GOOGLE_CLIENT_ID`, ứng dụng vẫn chạy bình thường với các tính năng đăng nhập email/mật khẩu.

---

### Bước 4: Khởi chạy ứng dụng

Chạy máy chủ phát triển (Development Server):

```bash
pnpm dev
```

Khi terminal hiển thị thông báo Vite đã sẵn sàng, mở trình duyệt và truy cập:

- **Trang chủ cửa hàng:** `http://localhost:5173`
- **Trang danh sách sản phẩm:** `http://localhost:5173/ban-phim`
- **Cổng đăng nhập quản trị:** `http://localhost:5173/admin/login`

---

### Bước 5: Đóng gói và xem bản Production (Tùy chọn)

Để kiểm tra bản build hoàn chỉnh:
>>>>>>> upstream/main

### Installation
```bash
npm install
```

<<<<<<< HEAD
### Development Server
```bash
npm run dev
```
The frontend will be available at `http://localhost:5173`.

### Type Checking
```bash
npm run type-check
```

### Production Build
```bash
npm run build
```

## Backend Communication & Proxy
- API requests use the configured Axios instance in `src/api/axios.ts`.
- During development, requests to `/api/*` are proxied to `http://localhost:8080` via Vite's proxy configuration in `vite.config.ts`.
- The backend port is `8080`, and CORS is configured for `http://localhost:5173`.
- You can also target custom backend URLs using the `VITE_API_BASE_URL` environment variable.
=======
Bản build tĩnh sẽ được xuất ra thư mục `dist/`.

---

## Cấu trúc thư mục

```text
8ThreadsTech/
├── docs/                   # Tài liệu phân tích luồng nghiệp vụ Frontend
├── public/                 # Tài nguyên tĩnh công khai
├── src/
│   ├── assets/             # Hình ảnh sản phẩm, logo, vector minh họa
│   ├── components/         # Các UI component phân theo chức năng
│   │   ├── address/        # Quản lý sổ địa chỉ
│   │   ├── admin/          # Guard và Sidebar cho khu vực Admin
│   │   ├── cart/           # Giao diện giỏ hàng
│   │   ├── checkout/       # Giao diện thanh toán
│   │   ├── common/         # Navbar, ChatBot, CustomerRoute, LocationPicker...
│   │   ├── landing/        # Các section của trang Landing Page
│   │   ├── login/          # Form đăng nhập, đăng ký, OTP, quên mật khẩu
│   │   ├── order/          # Chi tiết đơn, modal trả hàng, hủy đơn
│   │   ├── orders/         # Danh sách đơn hàng, modal đánh giá
│   │   ├── product-detail/ # Chi tiết sản phẩm và đánh giá
│   │   ├── product-list/   # Danh sách, bộ lọc, phân trang sản phẩm
│   │   ├── profile/        # Hồ sơ và đổi mật khẩu
│   │   └── team/           # Trang giới thiệu đội ngũ
│   ├── constants/          # Hằng số bộ lọc sản phẩm và trạng thái đơn hàng
│   ├── hooks/              # Custom React hooks (useCart, useProducts, GSAP...)
│   ├── layouts/            # Layout bọc chung Storefront và Chatbot
│   ├── lib/                # Cấu hình thư viện ngoài (GSAP)
│   ├── pages/              # Các trang chính (bao gồm thư mục con pages/admin/)
│   ├── services/           # Tầng gọi API (Axios instance và các service)
│   ├── styles/             # Stylesheet CSS cho từng màn hình
│   ├── utils/              # Hàm tiện ích (format text mã giảm giá, xử lý ảnh)
│   ├── App.jsx             # Định nghĩa toàn bộ Router
│   └── main.jsx            # Điểm khởi chạy ứng dụng React
├── index.html              # File HTML gốc
├── package.json            # Khai báo phụ thuộc và scripts
└── vite.config.js          # Cấu hình Vite server, port 5173 và proxy /api
```

---

## Hệ thống đường dẫn (Routes)

### Nhóm trang công khai & Khách hàng
| Đường dẫn | Mô tả | Yêu cầu đăng nhập |
|---|---|---|
| `/` | Trang chủ giới thiệu sản phẩm (Landing Page) | Không |
| `/ban-phim`, `/keycap`, `/phu-kien`, `/san-pham` | Danh sách, tìm kiếm và lọc sản phẩm | Không |
| `/ban-phim/:id`, `/keycap/:id`, `/phu-kien/:id`, `/san-pham/:id` | Chi tiết sản phẩm và đánh giá | Không |
| `/dang-nhap`, `/dang-ky`, `/xac-thuc-otp`, `/quen-mat-khau` | Xác thực tài khoản và khôi phục mật khẩu | Không |
| `/ve-8threads-team`, `/chinh-sach`, `/chinh-sach/:slug` | Thông tin đội ngũ và chính sách | Không |
| `/gio-hang`, `/thanh-toan` | Giỏ hàng và đặt hàng | Có (Customer) |
| `/don-hang`, `/don-hang/:id` | Lịch sử, chi tiết đơn hàng, đánh giá và đổi trả | Có (Customer) |
| `/ho-so`, `/so-dia-chi`, `/doi-mat-khau` | Quản lý thông tin tài khoản cá nhân | Có (Customer) |

### Nhóm trang Quản trị viên (Admin)
| Đường dẫn | Mô tả | Yêu cầu đăng nhập |
|---|---|---|
| `/admin/login` | Đăng nhập cổng quản trị | Không |
| `/admin`, `/admin/dashboard` | Báo cáo tổng quan | Có (Admin) |
| `/admin/products`, `/admin/categories` | Quản lý sản phẩm và danh mục | Có (Admin) |
| `/admin/orders`, `/admin/after-sales` | Quản lý đơn hàng và yêu cầu trả hàng | Có (Admin) |
| `/admin/customers`, `/admin/promotions` | Quản lý khách hàng và mã khuyến mãi | Có (Admin) |
| `/admin/statistics`, `/admin/logs` | Thống kê và nhật ký hệ thống (Audit Log) | Có (Admin) |
| `/admin/settings`, `/admin/help`, `/admin/profile` | Cài đặt, trợ giúp và hồ sơ Admin | Có (Admin) |

---

## Các lệnh thường dùng

| Lệnh | Mô tả |
|---|---|
| `pnpm dev` | Khởi chạy dev server tại cổng `5173` (cho phép truy cập qua mạng LAN với `--host 0.0.0.0`) |
| `pnpm build` | Biên dịch và tối ưu hóa mã nguồn cho môi trường production |
| `pnpm preview` | Chạy thử bản build production cục bộ |

---

## Xử lý sự cố thường gặp

1. **Lỗi cổng `5173` đã được sử dụng (`Port 5173 is already in use`):**
   - Trong `vite.config.js`, thuộc tính `strictPort: true` được bật cố định tại cổng `5173`. Hãy tắt tiến trình đang chiếm cổng `5173` trước khi chạy lại `pnpm dev`.
2. **Giao diện báo `"Không thể kết nối đến máy chủ backend"`:**
   - Kiểm tra xem Backend API đã chạy trên `http://127.0.0.1:8080` chưa, hoặc kiểm tra lại giá trị `VITE_API_BASE_URL` trong file `.env`.
3. **Lỗi không nhận diện lệnh `pnpm`:**
   - Chạy `corepack enable` với quyền terminal phù hợp hoặc cài đặt bằng `npm install -g pnpm`.

---

## Đội ngũ phát triển

Dự án được phát triển bởi **8Threads Team**:

>>>>>>> upstream/main
