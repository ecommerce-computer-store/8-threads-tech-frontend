# E-commerce Computer Store - Frontend

> WWW Course Project - React + Vite + TypeScript Single Page Application (SPA)

This is the frontend user interface for the E-commerce Computer Store project, built with React and TypeScript, separated into its own repository.

## Repository Overview
- **Framework**: React 19 + Vite + TypeScript
- **HTTP Client**: Axios (`axios`)
- **Default Port**: `5173`
- **Backend Service**: Spring Boot REST API (`http://localhost:8080`)

## Project Structure

```
ecommerce-computer-store-frontend/
├── src/
│   ├── api/
│   │   └── axios.ts       # Configured Axios instance with TypeScript types
│   ├── assets/            # Static media and image assets
│   ├── App.tsx            # Core Application Component
│   ├── App.css            # Component styles
│   ├── main.tsx           # Entry point
│   ├── index.css          # Global styles
│   └── vite-env.d.ts      # Vite client type declarations
├── index.html             # HTML entry template
├── tsconfig.json          # TypeScript compiler configuration
├── vite.config.ts         # Vite configuration & API proxy settings
├── package.json           # Project dependencies & scripts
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
- API calls use the dedicated Axios client in `src/api/axios.ts`.
- During development, requests to `/api/*` are proxied to `http://localhost:8080` via Vite server proxy configuration (`vite.config.ts`).
- Can also target custom backend URLs via `VITE_API_BASE_URL` environment variable.
