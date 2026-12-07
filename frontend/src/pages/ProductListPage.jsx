import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export default function ProductListPage() {
  const { products, categories, inventoryMap, addToCart } = useStore();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setCategoryId(searchParams.get('category') || '');
  }, [searchParams]);

  const filtered = useMemo(() => {
    return products
      .filter((p) => {
        const matchesKeyword =
          !keyword ||
          p.name.toLowerCase().includes(keyword.toLowerCase()) ||
          p.brand?.toLowerCase().includes(keyword.toLowerCase()) ||
          p.description?.toLowerCase().includes(keyword.toLowerCase());
        const matchesCategory = !categoryId || String(p.categoryId) === String(categoryId);
        const matchesPrice = !maxPrice || Number(p.price) <= Number(maxPrice);
        return matchesKeyword && matchesCategory && matchesPrice;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return a.id - b.id;
      });
  }, [products, keyword, categoryId, maxPrice, sortBy]);

  const handleAdd = async (product) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      await addToCart(product, 1);
      setToast(`Added "${product.name}" to your bag.`);
      setTimeout(() => setToast(''), 2500);
    } catch (err) {
      setToast(err.message);
    }
  };

  return (
    <div className="container py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-2">
        <div>
          <h3 className="fw-bold mb-1">Shop All</h3>
          <p className="text-body-secondary small mb-0">{filtered.length} products</p>
        </div>
        {toast && <div className="alert alert-dark py-2 px-3 mb-0 small rounded-pill">{toast}</div>}
      </div>

      {/* Filters */}
      <div className="card border rounded-4 mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-sm-6 col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-transparent border-end-0 text-body-secondary">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search products or brands..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            </div>
            <div className="col-sm-6 col-lg-3">
              <select
                className="form-select"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="col-sm-6 col-lg-2">
              <input
                type="number"
                className="form-control"
                placeholder="Max price ($)"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
            <div className="col-sm-6 col-lg-3">
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="default">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-5 text-body-secondary">
          No products matched your search.
        </div>
      ) : (
        <div className="row g-4">
          {filtered.map((product) => {
            const stock = inventoryMap[product.id]?.availableQuantity ?? 0;
            return (
              <div key={product.id} className="col-sm-6 col-lg-3">
                <div className="card h-100 overflow-hidden product-card">
                  <Link to={`/products/${product.id}`} className="product-img-wrap d-block">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="product-img"
                      loading="lazy"
                    />
                  </Link>
                  <div className="card-body p-3 d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-center mb-1 small text-body-secondary">
                      <span className="text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                        {product.categoryName}
                      </span>
                      <span>
                        <i className="bi bi-star-fill text-warning me-1"></i>{product.rating}
                      </span>
                    </div>
                    <Link to={`/products/${product.id}`} className="text-decoration-none text-body">
                      <h6 className="fw-semibold mb-1 text-truncate">{product.name}</h6>
                    </Link>
                    <p className="text-body-secondary small flex-grow-1 mb-3">
                      {product.description?.slice(0, 68)}...
                    </p>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="fw-semibold price-text">${Number(product.price).toFixed(2)}</span>
                      <span className={`small fw-medium ${stock > 0 ? 'text-success' : 'text-danger'}`}>
                        {stock > 0 ? 'In stock' : 'Sold out'}
                      </span>
                    </div>
                    <button
                      className="btn btn-dark btn-sm rounded-pill w-100 py-2"
                      disabled={stock <= 0}
                      onClick={() => handleAdd(product)}
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
