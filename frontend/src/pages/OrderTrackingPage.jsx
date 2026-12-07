import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const STEPS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export default function OrderTrackingPage() {
  const { orderNumber: routeOrderNumber } = useParams();
  const { trackOrder } = useStore();

  const [orderNumber, setOrderNumber] = useState(routeOrderNumber || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const handleTrack = async (targetNumber) => {
    if (!targetNumber) return;
    setError('');
    try {
      const data = await trackOrder(targetNumber.trim());
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => {
    if (routeOrderNumber) {
      setOrderNumber(routeOrderNumber);
      handleTrack(routeOrderNumber);
    }
  }, [routeOrderNumber]);

  const currentStepIdx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h3 className="fw-semibold mb-3">Track Order</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleTrack(orderNumber);
            }}
            className="input-group mb-4"
          >
            <input
              type="text"
              className="form-control form-control-lg"
              placeholder="Enter order number (e.g. ORD-A1B2C3D4)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
            <button className="btn btn-dark px-4">Track</button>
          </form>

          {error && <div className="alert alert-danger small">{error}</div>}

          {order && (
            <div className="card border rounded-4 p-4">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                  <h5 className="fw-semibold mb-1">{order.orderNumber}</h5>
                  <span className="text-muted small">Delivery address: {order.shippingAddress}</span>
                </div>
                <span className="badge bg-dark">{order.status}</span>
              </div>

              {order.status === 'PAYMENT_FAILED' || order.status === 'CANCELLED' ? (
                <div className="alert alert-danger small">
                  Status: <strong>{order.status}</strong> — {order.failureReason}
                </div>
              ) : (
                <div className="d-flex justify-content-between align-items-center my-4">
                  {STEPS.map((step, idx) => {
                    const completed = idx <= currentStepIdx;
                    return (
                      <div key={step} className="tracking-step">
                        <div
                          className={`tracking-dot mb-2 ${
                            completed ? 'bg-dark text-white' : 'bg-light text-muted border'
                          }`}
                        >
                          {completed ? <i className="bi bi-check-lg"></i> : idx + 1}
                        </div>
                        <div className={`small fw-medium ${completed ? 'text-dark' : 'text-muted'}`}>
                          {step}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <hr />
              <div className="d-flex justify-content-between fw-semibold">
                <span>Order Total</span>
                <span>${Number(order.totalAmount).toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
