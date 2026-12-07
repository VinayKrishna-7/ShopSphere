import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const STATUS_BADGE = {
  CONFIRMED: 'bg-success-subtle text-success',
  PROCESSING: 'bg-info-subtle text-info-emphasis',
  SHIPPED: 'bg-primary-subtle text-primary',
  DELIVERED: 'bg-success-subtle text-success',
  PENDING: 'bg-warning-subtle text-warning-emphasis',
  PAYMENT_FAILED: 'bg-danger-subtle text-danger',
  CANCELLED: 'bg-secondary-subtle text-secondary',
};

export default function OrderHistoryPage() {
  const { orders } = useStore();

  return (
    <div className="container py-5">
      <h3 className="fw-semibold mb-4">Order History</h3>

      {orders.length === 0 ? (
        <div className="card border rounded-4 p-5 text-center">
          <i className="bi bi-bag display-5 text-muted"></i>
          <h5 className="mt-3 fw-semibold">No orders yet</h5>
          <p className="text-muted small">Your completed orders will appear here.</p>
          <Link to="/products" className="btn btn-dark rounded-pill px-4 align-self-center">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {orders.map((order) => (
            <div key={order.id} className="card border rounded-3 p-4">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 gap-2">
                <div className="d-flex align-items-center gap-3">
                  <span className="fw-semibold fs-5">{order.orderNumber}</span>
                  <span className={`badge ${STATUS_BADGE[order.status] || 'bg-secondary-subtle text-secondary'}`}>
                    {order.status}
                  </span>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className="fw-semibold">${Number(order.totalAmount).toFixed(2)}</span>
                  <Link
                    to={`/orders/track/${order.orderNumber}`}
                    className="btn btn-outline-dark btn-sm rounded-pill px-3"
                  >
                    Track
                  </Link>
                </div>
              </div>

              <div className="small text-muted mb-3">
                Ship to: {order.shippingAddress}
                {order.transactionId && (
                  <span className="ms-3">Ref: <code>{order.transactionId}</code></span>
                )}
              </div>

              {order.failureReason && (
                <div className="alert alert-danger py-2 px-3 small mb-3">{order.failureReason}</div>
              )}

              <div className="table-responsive">
                <table className="table table-sm mb-0 small">
                  <thead>
                    <tr className="text-muted">
                      <th>Item</th>
                      <th>Qty</th>
                      <th className="text-end">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items?.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.productName}</td>
                        <td>{item.quantity}</td>
                        <td className="text-end">${Number(item.unitPrice).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
