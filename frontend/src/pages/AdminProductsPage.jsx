import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

const INITIAL_FORM = {
  name: '',
  description: '',
  price: '',
  brand: '',
  imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600',
  categoryId: '1',
  featured: false,
};

export default function AdminProductsPage() {
  const { products, categories, saveProductAdmin, deleteProductAdmin } = useStore();
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await saveProductAdmin(
      {
        ...form,
        price: Number(form.price),
        categoryId: Number(form.categoryId),
      },
      editingId
    );
    setMessage(editingId ? 'Product updated successfully' : 'Product created successfully');
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || '',
      price: String(p.price),
      brand: p.brand || '',
      imageUrl: p.imageUrl || '',
      categoryId: String(p.categoryId || 1),
      featured: Boolean(p.featured),
    });
  };

  return (
    <div className="container py-5">
      <h3 className="fw-semibold mb-4">Product Management</h3>
      {message && <div className="alert alert-success small">{message}</div>}

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h5 className="fw-bold mb-3">{editingId ? 'Edit Product' : 'Add New Product'}</h5>
            <form onSubmit={handleSubmit}>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Name</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Brand</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control form-control-sm"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    required
                  />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">Category</label>
                  <select
                    className="form-select form-select-sm"
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Image URL</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                />
              </div>
              <div className="mb-2">
                <label className="form-label small fw-semibold">Description</label>
                <textarea
                  rows={2}
                  className="form-control form-control-sm"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-check mb-3">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="featuredCheck"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                <label className="form-check-label small" htmlFor="featuredCheck">Featured Product</label>
              </div>
              <div className="d-flex gap-2">
                <button className="btn btn-primary btn-sm flex-grow-1">
                  {editingId ? 'Update Product' : 'Create Product'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      setEditingId(null);
                      setForm(INITIAL_FORM);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card border-0 shadow-sm rounded-4 p-4">
            <h5 className="fw-bold mb-3">Catalog Items ({products.length})</h5>
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td>
                      <td className="fw-semibold">{p.name}</td>
                      <td>{p.categoryName}</td>
                      <td>${Number(p.price).toFixed(2)}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => handleEdit(p)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => deleteProductAdmin(p.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
