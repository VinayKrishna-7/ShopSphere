import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-body border-top py-4 mt-5">
      <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 small text-body-secondary">
        <div>
          <span className="fw-semibold text-body">ShopSphere</span> &copy; {new Date().getFullYear()}
        </div>
        <div className="d-flex gap-4">
          <Link to="/products" className="text-body-secondary text-decoration-none">Shop</Link>
          <Link to="/orders/track" className="text-body-secondary text-decoration-none">Track Order</Link>
          <Link to="/login" className="text-body-secondary text-decoration-none">Account</Link>
        </div>
      </div>
    </footer>
  );
}
