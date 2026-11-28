
import { useEffect, useRef, useState } from "react";
import {
  useLocation,
  useNavigate,
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  IconArrowRight,
  IconLayoutDashboard,
  IconPhotoOff,
  IconSearch,
  IconShoppingBag,
  IconSparkles,
  IconUser,
  IconX,
} from "@tabler/icons-react";

import { useNavbar } from "../../hooks/useNavbar";
import { useSemanticSearch } from "../../hooks/useSemanticSearch";
import logo from "../../assets/thread-logo.png";
import NoticeToast from "../product-detail/NoticeToast";
import { authService } from "../../services/authService";
import { categoryService } from "../../services/categoryService";

import { useCart } from "../../hooks/useCart";

export default function Navbar({ quantity, onSearch }) {
  const navRef = useNavbar();
  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [notice, setNotice] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(authService.getToken()));
  const [isAdmin, setIsAdmin] = useState(() => authService.isAdmin());

  const { cartCount } = useCart();

  useEffect(() => {
    const handleAuthChange = () => {
      setIsLoggedIn(Boolean(authService.getToken()));
      setIsAdmin(authService.isAdmin());
    };
    window.addEventListener("auth:state-change", handleAuthChange);
    return () => window.removeEventListener("auth:state-change", handleAuthChange);
  }, []);

  const displayQuantity = cartCount;

  // Danh sách danh mục lấy từ Backend
  const [categories, setCategories] = useState(() =>
    categoryService.getCachedParentCategories()
  );

  useEffect(() => {
    categoryService.getParentCategories()
      .then(setCategories)
      .catch(console.error);
  }, []);

  // Xác định danh mục đang được chọn theo URL slug
  const isActiveCategory = (slug) => {
    return pathname === `/${slug}` ||
      pathname.startsWith(`/${slug}/`);
  };

  const isProductPage =
    pathname === "/ban-phim" ||
    pathname.startsWith("/ban-phim/") ||
    pathname === "/san-pham" ||
    pathname.startsWith("/san-pham/");

  const isTeamPage = pathname === "/ve-8threads-team";

  const isAccountPage =
    pathname === "/ho-so" ||
    pathname === "/so-dia-chi" ||
    pathname === "/doi-mat-khau" ||
    pathname === "/don-hang" ||
    pathname.startsWith("/don-hang/") ||
    pathname === "/dang-nhap" ||
    pathname === "/dang-ky";

  const isCartPage =
    pathname === "/gio-hang" ||
    pathname === "/thanh-toan" ||
    pathname === "/hoan-tat";

  // Lấy danh mục cha từ Backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await categoryService.getParentCategories();
        setCategories(data);
      } catch (error) {
        console.error("Không thể tải danh mục:", error);
        setNotice("Không thể tải danh sách danh mục.");
      }
    };

    fetchCategories();
  }, []);

  // Tìm kiếm sản phẩm
  const submitSearch = (event) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) {
      searchInputRef.current?.focus();
      return;
    }

    if (onSearch) {
      onSearch(query);
    } else {
      navigate(`/ban-phim?q=${encodeURIComponent(query)}&che-do=ai`);
    }

    setSearchQuery("");
    setSearchOpen(false);
  };

  // Tự động focus ô tìm kiếm & đóng khi click ra ngoài
  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    } else {
      setDebouncedQuery("");
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return undefined;

    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setDebouncedQuery("");
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchOpen, searchQuery]);

  useEffect(() => {
    if (!searchOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [searchOpen]);

  const {
    products: semanticResults,
    loading: semanticLoading,
    error: semanticError,
  } = useSemanticSearch(debouncedQuery, {
    enabled: searchOpen && debouncedQuery.length >= 2,
  });

  const showDropdown = searchOpen && searchQuery.trim().length >= 2;
  const isWaitingDebounce = searchQuery.trim() !== debouncedQuery;

  const handleSelectProduct = (product) => {
    const targetId = product.slug || product.numericId;
    if (!targetId) return;
    setSearchQuery("");
    setDebouncedQuery("");
    setSearchOpen(false);
    navigate(`/san-pham/${targetId}`);
  };

  return (
    <>
      <header ref={navRef} className="landing-header">
        <a
          className="landing-brand"
          href="/"
          aria-label="8ThreadTech trang chủ"
        >
          <img src={logo} alt="" />
          <span>8ThreadTech</span>
        </a>

        <nav aria-label="Danh mục">
          {categories.map((category) => {
            const isActive = isActiveCategory(category.slug);

            return (
              <Link
                key={category.id}
                className={isActive ? "active" : ""}
                to={`/${category.slug}`}
                aria-current={isActive ? "page" : undefined}
              >
                {category.name.toUpperCase()}
              </Link>
            );
          })}

          <a
            className={isTeamPage ? "active" : ""}
            href="/ve-8threads-team"
            aria-current={isTeamPage ? "page" : undefined}
          >
            VỀ 8THREADS TEAM
          </a>
        </nav>

        <div className="landing-tools">
          <div ref={searchBoxRef} className={`navbar-search${searchOpen ? " is-open" : ""}`}>
            <form
              className="navbar-search-form"
              role="search"
              aria-hidden={!searchOpen}
              onSubmit={submitSearch}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearchOpen(false);
                }
              }}
            >
              <label
                className="navbar-search-label"
                htmlFor="navbar-search-input"
              >
                Tìm kiếm sản phẩm
              </label>

              <input
                ref={searchInputRef}
                id="navbar-search-input"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm sản phẩm..."
                tabIndex={searchOpen ? 0 : -1}
                disabled={!searchOpen}
              />

              {searchQuery && (
                <button
                  type="button"
                  className="navbar-search-clear"
                  aria-label="Xóa nội dung tìm kiếm"
                  onClick={() => {
                    setSearchQuery("");
                    searchInputRef.current?.focus();
                  }}
                >
                  <IconX size={15} />
                </button>
              )}

              <button
                type="submit"
                aria-label="Tìm kiếm"
                disabled={!searchOpen}
              >
                <IconArrowRight size={18} />
              </button>
            </form>

            {showDropdown && (
              <div className="navbar-search-results" role="region" aria-label="Kết quả tìm kiếm gợi ý">

                {semanticLoading || isWaitingDebounce ? (
                  <p className="navbar-search-status">Đang tìm sản phẩm phù hợp...</p>
                ) : semanticError ? (
                  <p className="navbar-search-status is-error">
                    Không thể tìm kiếm lúc này. Vui lòng thử lại.
                  </p>
                ) : semanticResults.length === 0 ? (
                  <p className="navbar-search-status">Không tìm thấy sản phẩm phù hợp.</p>
                ) : (
                  <ul className="navbar-search-list">
                    {semanticResults.map((product) => {
                      const metaParts = [product.brandName, product.categoryName, product.variant]
                        .filter(Boolean)
                        .slice(0, 2);
                      return (
                        <li key={product.id}>
                          <button
                            type="button"
                            className="navbar-search-item"
                            onClick={() => handleSelectProduct(product)}
                          >
                            <span className="navbar-search-thumb">
                              {product.image ? (
                                <img src={product.image} alt={product.name} loading="lazy" />
                              ) : (
                                <IconPhotoOff size={16} stroke={1.6} />
                              )}
                            </span>
                            <span className="navbar-search-meta">
                              <strong>{product.name}</strong>
                              {metaParts.length > 0 && <small>{metaParts.join(" · ")}</small>}
                            </span>
                            {product.price > 0 && (
                              <span className="navbar-search-price">
                                {Number(product.price).toLocaleString("vi-VN")} đ
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <button
                  type="button"
                  className="navbar-search-all"
                  onClick={submitSearch}
                >
                  <span>Xem tất cả kết quả cho “{searchQuery.trim()}”</span>
                  <IconArrowRight size={14} />
                </button>
              </div>
            )}

            <button
              type="button"
              className="navbar-search-toggle"
              aria-label={searchOpen ? "Đóng tìm kiếm" : "Mở tìm kiếm"}
              aria-expanded={searchOpen}
              aria-controls="navbar-search-input"
              onClick={() => setSearchOpen((open) => !open)}
            >
              {searchOpen ? (
                <IconX size={22} />
              ) : (
                <IconSearch size={22} />
              )}
            </button>
          </div>

          <a
            href="/gio-hang"
            aria-label={`Giỏ hàng: ${displayQuantity} sản phẩm`}
            aria-current={isCartPage ? "page" : undefined}
          >
            <IconShoppingBag size={22} />
            <span>{displayQuantity}</span>
          </a>

          {isLoggedIn && isAdmin && (
            <Link
              to="/admin"
              aria-label="Trang quản trị"
              title="Trang quản trị"
            >
              <IconLayoutDashboard size={22} />
            </Link>
          )}

          {isLoggedIn ? (
            <Link
              to="/ho-so"
              aria-label="Tài khoản cá nhân"
              aria-current={isAccountPage ? "page" : undefined}
              style={isAccountPage ? { color: "var(--color-primary, #fff)" } : undefined}
            >
              <IconUser size={22} />
            </Link>
          ) : (
            <Link
              to="/dang-nhap"
              aria-label="Đăng nhập"
              aria-current={pathname === "/dang-nhap" ? "page" : undefined}
            >
              <IconUser size={22} />
            </Link>
          )}
        </div>
      </header>

      <div className="navbar-spacer" aria-hidden="true" />

      <NoticeToast
        message={notice}
        onClose={() => setNotice("")}
      />
    </>
  );
}
