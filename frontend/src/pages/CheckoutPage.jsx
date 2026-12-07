import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, placeOrder } = useStore();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(
    user?.address || '42 Market Street, Austin, TX 78701'
  );
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [cardLastFour, setCardLastFour] = useState('4242');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resultOrder, setResultOrder] = useState(null);

  if ((!cart.items || cart.items.length === 0) && !resultOrder) {
    return (
      <div className="container py-5 text-center">
        <h4>Your bag is empty</h4>
        <Link to="/products" className="btn btn-dark rounded-pill px-4 mt-3">Shop Products</Link>
      </div>
    );
  }

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await placeOrder({
        shippingAddress,
        paymentMethod,
        cardLastFour,
        simulatePaymentFailure: simulateFailure,
      });
      setResultOrder(order);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (resultOrder) {
    const isSuccess = resultOrder.status === 'CONFIRMED';
    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="card border rounded-4 text-center p-4 p-md-5">
              <div className={`display-4 mb-3 ${isSuccess ? 'text-success' : 'text-danger'}`}>
                <i className={`bi ${isSuccess ? 'bi-check-circle' : 'bi-x-circle'}`}></i>
              </div>
              <h3 className="fw-semibold">
                {isSuccess ? 'Thank you for your order' : 'Payment could not be completed'}
              </h3>
              <p className="text-muted">
                Order reference: <strong className="text-dark">{resultOrder.orderNumber}</strong>
              </p>
              {!isSuccess && (
                <div className="alert alert-warning small text-start">
                  {resultOrder.failureReason}. Reserved items have been returned to inventory.
                </div>
              )}
              {resultOrder.transactionId && (
                <p className="small text-muted">Reference ID: <code>{resultOrder.transactionId}</code></p>
              )}
              <div className="d-flex justify-content-center gap-3 mt-3">
                <button
                  className="btn btn-dark rounded-pill px-4"
                  onClick={() => navigate(`/orders/track/${resultOrder.orderNumber}`)}
                >
                  Track Order
                </button>
                <Link to="/orders" className="btn btn-outline-secondary rounded-pill px-4">
                  Order History
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h3 className="fw-semibold mb-4">Checkout</h3>
      {error && <div className="alert alert-danger small">{error}</div>}

      <div className="row g-4">
        <div className="col-lg-7">
          <form onSubmit={handleCheckout} className="card border rounded-3 p-4">
            <h6 className="fw-semibold mb-3">Shipping Address</h6>
            <div className="mb-4">
              <textarea
                className="form-control"
                rows={2}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
              />
            </div>

            <h6 className="fw-semibold mb-3">Payment Details</h6>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label small text-muted">Payment Method</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="UPI">UPI</option>
                  <option value="WALLET">Digital Wallet</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label small text-muted">Card Last 4 Digits</label>
                <input
                  type="text"
                  className="form-control"
                  maxLength={4}
                  value={cardLastFour}
                  onChange={(e) => setCardLastFour(e.target.value)}
                />
              </div>
            </div>

            <div className="form-check mb-4">
              <input
                className="form-check-input"
                type="checkbox"
                id="simFail"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
              />
              <label className="form-check-label small text-muted" htmlFor="simFail">
                Test declined payment flow
              </label>
            </div>

            <button className="btn btn-dark btn-lg rounded-pill w-100 fs-6" disabled={submitting}>
              {submitting ? 'Placing Order...' : `Place Order — $${Number(cart.grandTotal).toFixed(2)}`}
            </button>
          </form>
        </div>

        <div className="col-lg-5">
          <div className="card border rounded-3 p-4">
            <h6 className="fw-semibold mb-3">Order Summary ({cart.totalItems} items)</h6>
            {cart.items.map((item) => (
              <div key={item.productId} className="d-flex justify-content-between small mb-2">
                <span>
                  {item.productName} &times; {item.quantity}
                </span>
                <span className="fw-medium">${Number(item.lineTotal).toFixed(2)}</span>
              </div>
            ))}
            <hr />
            <div className="d-flex justify-content-between small mb-1">
              <span className="text-muted">Subtotal</span>
              <span>${Number(cart.subtotal).toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between small mb-1">
              <span className="text-muted">Tax</span>
              <span>${Number(cart.tax).toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between small mb-2">
              <span className="text-muted">Shipping</span>
              <span>${Number(cart.shippingFee).toFixed(2)}</span>
            </div>
            <div className="d-flex justify-content-between fs-5 fw-semibold mt-2">
              <span>Total</span>
              <span>${Number(cart.grandTotal).toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
