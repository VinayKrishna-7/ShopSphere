import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export default function PaymentSimulationPage() {
  const { payments, simulateStandalonePayment } = useStore();
  const [form, setForm] = useState({
    orderId: '101',
    amount: '149.99',
    paymentMethod: 'CARD',
    cardLastFour: '4242',
    simulateFailure: false,
  });
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await simulateStandalonePayment(form);
    setResult(res);
  };

  return (
    <div className="container py-5">
      <h3 className="fw-semibold mb-4">Payments &amp; Billing History</h3>
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card border rounded-3 p-4">
            <h6 className="fw-semibold mb-3">Process Payment</h6>
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small text-muted">Order ID</label>
                <input
                  type="number"
                  className="form-control"
                  value={form.orderId}
                  onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-control"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Method</label>
                <select
                  className="form-select"
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                >
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="UPI">UPI</option>
                  <option value="WALLET">Digital Wallet</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label small text-muted">Card Last 4 Digits</label>
                <input
                  type="text"
                  maxLength={4}
                  className="form-control"
                  value={form.cardLastFour}
                  onChange={(e) => setForm({ ...form, cardLastFour: e.target.value })}
                />
              </div>
              <div className="form-check mb-3">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="paySimFail"
                  checked={form.simulateFailure}
                  onChange={(e) => setForm({ ...form, simulateFailure: e.target.checked })}
                />
                <label className="form-check-label small text-muted" htmlFor="paySimFail">
                  Test declined payment
                </label>
              </div>
              <button className="btn btn-dark rounded-pill w-100">Submit Payment</button>
            </form>

            {result && (
              <div className={`alert mt-3 mb-0 small ${result.status === 'SUCCESS' ? 'alert-success' : 'alert-danger'}`}>
                <strong>{result.status}</strong> — Reference <code>{result.transactionId}</code>
                {result.failureReason && <div>{result.failureReason}</div>}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card border rounded-3 p-4">
            <h6 className="fw-semibold mb-3">Recent Transactions</h6>
            {payments.length === 0 ? (
              <p className="text-muted small mb-0">No transactions yet.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle small">
                  <thead>
                    <tr className="text-muted">
                      <th>Reference</th>
                      <th>Order</th>
                      <th>Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td><code>{p.transactionId}</code></td>
                        <td>{p.orderNumber}</td>
                        <td>{p.paymentMethod}</td>
                        <td className="fw-medium">${Number(p.amount).toFixed(2)}</td>
                        <td>
                          <span className={`badge ${p.status === 'SUCCESS' ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'}`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
