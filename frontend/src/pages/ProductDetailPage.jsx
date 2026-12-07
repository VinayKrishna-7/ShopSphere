import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { products, inventoryMap, addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState('');

  const product = products.find((p) => String(p.id) === String(id));
  if (!product) {
    return (
      <div className="container py-5 text-center">
        <h4>Product not found</h4>
        <Link to="/products" className="btn btn-dark rounded-pill mt-3 px-4">Back to Shop</Link>
      </div>
    );
  }

  const stock = inventoryMap[product.id]?.availableQuantity ?? 0;

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(product, quantity);
      setMessage('Added to your bag.');
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <div className="container py-5">
      <Link to="/products" className="text-decoration-none text-body-secondary small mb-4 d-inline-block">
        <i className="bi bi-arrow-left me-1"></i>Back to Shop
      </Link>

      <div className="row g-5 align-items-center">
        <div className="col-md-6">
          <div className="hero-frame bg-light">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="img-fluid w-100"
              style={{ maxHeight: '460px', objectFit: 'cover' }}
            />
          </div>
        </div>
        <div className="col-md-6">
          <div className="text-uppercase text-body-secondary small mb-2" style={{ letterSpacing: '0.08em' }}>
            {product.categoryName} &middot; {product.brand}
          </div>
          <h2 className="fw-bold mb-2">{product.name}</h2>
          <div className="small text-body-secondary mb-3">
            <i className="bi bi-star-fill text-warning me-1"></i>
            <span className="fw-semibold text-body">{product.rating}</span> / 5.0
          </div>
          <h3 className="fw-bold price-text mb-3">${Number(product.price).toFixed(2)}</h3>
          <p className="text-body-secondary mb-4 lh-base">{product.description}</p>

          <div className="mb-4 small">
            <span className={stock > 0 ? 'text-success fw-medium' : 'text-danger fw-medium'}>
              {stock > 0 ? `In stock (${stock} available)` : 'Out of stock'}
            </span>
          </div>

          {message && (
            <div className="alert border small d-flex justify-content-between align-items-center rounded-3">
              <span>{message}</span>
              <Link to="/cart" className="btn btn-sm btn-dark rounded-pill px-3">View Bag</Link>
            </div>
          )}

          <div className="d-flex align-items-center gap-3 mb-4">
            <div className="input-group" style={{ width: '132px' }}>
              <button
                className="btn btn-outline-secondary"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                -
              </button>
              <input type="text" className="form-control text-center" value={quantity} readOnly />
              <button
                className="btn btn-outline-secondary"
                onClick={() => setQuantity((q) => Math.min(stock || 1, q + 1))}
              >
                +
              </button>
            </div>
            <button
              className="btn btn-dark btn-lg rounded-pill flex-grow-1 fs-6"
              disabled={stock <= 0}
              onClick={handleAddToCart}
            >
              Add to Bag
            </button>
          </div>

          <div className="border-top pt-3 small text-body-secondary d-grid gap-2">
            <div><i className="bi bi-truck me-2"></i>Complimentary shipping on orders over $100</div>
            <div><i className="bi bi-shield-check me-2"></i>30-day hassle-free returns</div>
          </div>
        </div>
      </div>
    </div>
  );
}
