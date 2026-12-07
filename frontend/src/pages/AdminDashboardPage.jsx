import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function AdminDashboardPage() {
  const { products, inventoryMap, orders, fetchAllOrdersAdmin, updateOrderStatus, updateStockAdmin } = useStore();
  const [adminOrders, setAdminOrders] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [statusMsg, setStatusMsg] = useState('');

  const loadOrders = async () => {
    try {
      const data = await fetchAllOrdersAdmin();
      setAdminOrders(data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadOrders();
  }, [orders]);

  const handleStatusChange = async (orderId, newStatus) => {
    await updateOrderStatus(orderId, newStatus);
    setStatusMsg(`Order #${orderId} updated to ${newStatus}`);
    loadOrders();
  };

  const handleStockSave = async (productId) => {
    const qty = stockDrafts[productId] ?? inventoryMap[productId]?.availableQuantity ?? 0;
    await updateStockAdmin(productId, qty);
    setStatusMsg(`Stock updated for Product #${productId}`);
  };

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="fw-semibold mb-0">Store Operations</h3>
        <Link to="/admin/products" className="btn btn-dark rounded-pill px-4 btn-sm">
          Manage Products
        </Link>
      </div>

      {statusMsg && <div className="alert alert-success small">{statusMsg}</div>}

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <span className="text-muted small">Total Products</span>
            <h3 className="fw-bold mb-0">{products.length}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <span className="text-muted small">Total Orders</span>
            <h3 className="fw-bold mb-0">{adminOrders.length}</h3>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 p-3">
            <span className="text-muted small">Total Inventory Units</span>
            <h3 className="fw-bold mb-0">
              {Object.values(inventoryMap).reduce((s, i) => s + (i.availableQuantity || 0), 0)}
            </h3>
          </div>
        </div>
      </div>

      {/* Order Status Management */}
      <div className="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h5 className="fw-bold mb-3">Order Fulfillment Management</h5>
        {adminOrders.length === 0 ? (
          <p className="text-muted small mb-0">No orders placed yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle small">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {adminOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="fw-bold">{o.orderNumber}</td>
                    <td>{o.userEmail || `User #${o.userId}`}</td>
                    <td>${Number(o.totalAmount).toFixed(2)}</td>
                    <td><span className="badge bg-secondary">{o.status}</span></td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ width: '160px' }}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      >
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="PROCESSING">PROCESSING</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inventory Stock Management */}
      <div className="card border-0 shadow-sm rounded-4 p-4">
        <h5 className="fw-bold mb-3">Inventory Stock Control</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle small">
            <thead>
              <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Available Stock</th>
                <th>Reserved</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const inv = inventoryMap[p.id] || { availableQuantity: 0, reservedQuantity: 0 };
                return (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td className="fw-semibold">{p.name}</td>
                    <td>
                      <input
                        type="number"
                        className="form-control form-control-sm"
                        style={{ width: '90px' }}
                        value={stockDrafts[p.id] ?? inv.availableQuantity}
                        onChange={(e) => setStockDrafts({ ...stockDrafts, [p.id]: e.target.value })}
                      />
                    </td>
                    <td>{inv.reservedQuantity}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleStockSave(p.id)}
                      >
                        Save Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
