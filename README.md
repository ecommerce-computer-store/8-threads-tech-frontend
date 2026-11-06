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

### Installation
```bash
npm install
```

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
