import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function CartPage() {
  const { cart, updateCartQuantity, removeFromCart } = useStore();
  const navigate = useNavigate();

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container py-5 text-center">
        <i className="bi bi-bag display-4 text-body-secondary"></i>
        <h4 className="mt-3 fw-semibold">Your bag is empty</h4>
        <p className="text-body-secondary small">Browse our collection to add items to your bag.</p>
        <Link to="/products" className="btn btn-dark rounded-pill px-4 mt-2">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h3 className="fw-bold mb-4">Shopping Bag ({cart.totalItems})</h3>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card border rounded-4 overflow-hidden">
            <div className="card-body p-0">
              {cart.items.map((item) => (
                <div
                  key={item.productId}
                  className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between p-3 p-md-4 border-bottom gap-3"
                >
                  <div className="d-flex align-items-center gap-3">
                    <img
                      src={item.imageUrl || 'https://via.placeholder.com/80'}
                      alt={item.productName}
                      className="rounded-3"
                      style={{ width: '76px', height: '76px', objectFit: 'cover' }}
                    />
                    <div>
                      <h6 className="fw-semibold mb-1">{item.productName}</h6>
                      <span className="text-body-secondary small price-text">
                        ${Number(item.unitPrice).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-3">
                    <div className="input-group input-group-sm" style={{ width: '112px' }}>
                      <button
                        className="btn btn-outline-secondary"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                      >
                        -
                      </button>
                      <input type="text" className="form-control text-center" value={item.quantity} readOnly />
                      <button
                        className="btn btn-outline-secondary"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <span className="fw-semibold price-text" style={{ minWidth: '80px', textAlign: 'right' }}>
                      ${Number(item.lineTotal).toFixed(2)}
                    </span>
                    <button
                      className="btn btn-link text-body-secondary btn-sm p-1"
                      onClick={() => removeFromCart(item.productId)}
                      title="Remove item"
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card border rounded-4 sticky-top" style={{ top: '90px' }}>
            <div className="card-body p-4">
              <h5 className="fw-semibold mb-3">Order Summary</h5>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-body-secondary">Subtotal</span>
                <span className="price-text">${Number(cart.subtotal).toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between small mb-2">
                <span className="text-body-secondary">Estimated Tax</span>
                <span className="price-text">${Number(cart.tax).toFixed(2)}</span>
              </div>
              <div className="d-flex justify-content-between small mb-3">
                <span className="text-body-secondary">Shipping</span>
                <span>
                  {Number(cart.shippingFee) === 0 ? (
                    <span className="text-success fw-medium">Free</span>
                  ) : (
                    <span className="price-text">${Number(cart.shippingFee).toFixed(2)}</span>
                  )}
                </span>
              </div>
              <hr />
              <div className="d-flex justify-content-between fw-bold fs-5 mb-4">
                <span>Total</span>
                <span className="price-text">${Number(cart.grandTotal).toFixed(2)}</span>
              </div>
              <button
                className="btn btn-dark w-100 rounded-pill py-2 fw-medium"
                onClick={() => navigate('/checkout')}
              >
                Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
