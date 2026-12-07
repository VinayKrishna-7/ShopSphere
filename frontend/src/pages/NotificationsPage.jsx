import React from 'react';
import { useStore } from '../context/StoreContext';

export default function NotificationsPage() {
  const { notifications, markNotificationRead } = useStore();

  return (
    <div className="container py-5">
      <h3 className="fw-semibold mb-1">Notifications</h3>
      <p className="text-muted small mb-4">Order and payment activity updates.</p>

      {notifications.length === 0 ? (
        <div className="card border rounded-3 p-5 text-center text-muted small">
          You have no notifications yet.
        </div>
      ) : (
        <div className="list-group rounded-3 border">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`list-group-item d-flex justify-content-between align-items-center p-3 ${
                n.readStatus ? 'bg-white' : 'bg-light'
              }`}
            >
              <div>
                <div className="fw-medium">{n.message}</div>
                <div className="small text-muted mt-1">Order {n.orderNumber}</div>
              </div>
              {!n.readStatus && (
                <button
                  className="btn btn-sm btn-outline-dark rounded-pill px-3"
                  onClick={() => markNotificationRead(n.id)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
