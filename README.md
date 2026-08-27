# E-commerce Computer Store - Frontend

> WWW Course Project - React + Vite Single Page Application (SPA)

This is the frontend user interface for the E-commerce Computer Store project, separated into its own repository.

## Repository Overview
- **Framework**: React 19 + Vite
- **HTTP Client**: Axios (`axios`)
- **Default Port**: `5173`
- **Backend Service**: Spring Boot REST API (`http://localhost:8080`)

## Project Structure

```
ecommerce-computer-store-frontend/
├── src/
│   ├── api/
│   │   └── axios.js       # Configured Axios instance for API communication
│   ├── assets/            # Static media and image assets
│   ├── App.jsx            # Core Application Component
│   ├── App.css            # Component styles
│   ├── main.jsx           # Entry point
│   └── index.css          # Global styles
├── index.html             # HTML entry template
├── vite.config.js         # Vite configuration & API proxy settings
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

### Production Build
```bash
npm run build
```

## Backend Communication & Proxy
- API calls use the dedicated Axios client in `src/api/axios.js`.
- During development, requests to `/api/*` are proxied to `http://localhost:8080` via Vite server proxy configuration (`vite.config.js`).
- Can also target custom backend URLs via `VITE_API_BASE_URL` environment variable.
