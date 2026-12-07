import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { cart, notifications } = useStore();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar navbar-expand-lg glass-navbar sticky-top py-3">
      <div className="container">
        <Link className="navbar-brand fw-bold text-body d-flex align-items-center gap-2" to="/">
          <img src="/favicon.svg" alt="" width="24" height="24" className="rounded-2" />
          <span>ShopSphere</span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 ms-lg-4 gap-lg-2">
            <li className="nav-item">
              <NavLink className="nav-link text-body-secondary fw-medium" to="/">Home</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link text-body-secondary fw-medium" to="/products">Shop</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link text-body-secondary fw-medium" to="/orders/track">Track Order</NavLink>
            </li>
            {user && (
              <li className="nav-item">
                <NavLink className="nav-link text-body-secondary fw-medium" to="/orders">Orders</NavLink>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item dropdown">
                <a
                  className="nav-link dropdown-toggle text-body fw-medium"
                  href="#admin"
                  role="button"
                  data-bs-toggle="dropdown"
                >
                  Admin
                </a>
                <ul className="dropdown-menu border shadow-sm">
                  <li>
                    <Link className="dropdown-item" to="/admin">Dashboard &amp; Orders</Link>
                  </li>
                  <li>
                    <Link className="dropdown-item" to="/admin/products">Products</Link>
                  </li>
                </ul>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-link text-body p-1 border-0 text-decoration-none"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
            >
              <i className={`bi ${isDark ? 'bi-sun' : 'bi-moon'}`}></i>
            </button>

            <Link to="/cart" className="text-body text-decoration-none position-relative small fw-medium">
              <i className="bi bi-bag me-1"></i>Bag
              {cart.totalItems > 0 && (
                <span className="ms-1 badge rounded-pill bg-dark">
                  {cart.totalItems}
                </span>
              )}
            </Link>

            {user ? (
              <>
                <Link to="/notifications" className="text-body text-decoration-none position-relative">
                  <i className="bi bi-bell"></i>
                  {unreadCount > 0 && (
                    <span
                      className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                      style={{ fontSize: '0.6rem' }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <div className="dropdown">
                  <button
                    className="btn btn-outline-dark btn-sm dropdown-toggle rounded-pill px-3"
                    data-bs-toggle="dropdown"
                  >
                    {(user.fullName || user.email || 'Account').split(' ')[0]}
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end border shadow-sm">
                    <li className="dropdown-item-text small text-muted">{user.email}</li>
                    <li><hr className="dropdown-divider" /></li>
                    <li><Link className="dropdown-item" to="/orders">Order History</Link></li>
                    <li><Link className="dropdown-item" to="/payment-simulation">Payments</Link></li>
                    <li><Link className="dropdown-item" to="/notifications">Notifications</Link></li>
                    <li><hr className="dropdown-divider" /></li>
                    <li>
                      <button className="dropdown-item text-danger" onClick={handleLogout}>
                        Sign Out
                      </button>
                    </li>
                  </ul>
                </div>
              </>
            ) : (
              <div className="d-flex align-items-center gap-2">
                <Link to="/login" className="btn btn-link text-body text-decoration-none btn-sm fw-medium">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn-dark btn-sm rounded-pill px-3">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
