import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export default function HomePage() {
  const { products, categories } = useStore();
  const featured = products.filter((p) => p.featured).slice(0, 4);

  return (
    <div>
      {/* Editorial Hero */}
      <section className="minimal-hero py-5">
        <div className="container py-lg-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <p
                className="text-uppercase small fw-semibold text-body-secondary mb-2"
                style={{ letterSpacing: '0.1em', fontSize: '0.75rem' }}
              >
                Curated Essentials
              </p>
              <h1 className="display-5 fw-bold text-body mb-3 lh-sm">
                Thoughtful design for everyday life.
              </h1>
              <p className="text-body-secondary fs-5 mb-4 fw-normal">
                Timeless electronics, wardrobe staples, and modern home pieces crafted to last.
              </p>
              <div className="d-flex flex-wrap align-items-center gap-3">
                <Link to="/products" className="btn btn-dark btn-lg rounded-pill px-4 fs-6">
                  Shop Collection
                </Link>
                <Link to="/orders/track" className="btn btn-outline-dark btn-lg rounded-pill px-4 fs-6">
                  Track Order
                </Link>
              </div>
              <div className="d-flex flex-wrap gap-4 mt-4 pt-2 small text-body-secondary">
                <span><i className="bi bi-truck me-2"></i>Free shipping over $100</span>
                <span><i className="bi bi-arrow-repeat me-2"></i>30-day returns</span>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero-frame">
                <img
                  src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900"
                  alt="ShopSphere Featured Collection"
                  className="img-fluid w-100"
                  style={{ maxHeight: '400px', objectFit: 'cover' }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="container pt-5 pb-3">
        <div className="row g-3">
          {categories.map((cat) => (
            <div key={cat.id} className="col-6 col-md-3">
              <Link to={`/products?category=${cat.id}`} className="text-decoration-none text-body">
                <div className="category-pill-card p-3 h-100 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold">{cat.name}</span>
                    <i className="bi bi-arrow-up-right small text-body-secondary"></i>
                  </div>
                  <span className="small text-body-secondary text-truncate">{cat.description}</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Selection */}
      <section className="container py-5">
        <div className="d-flex justify-content-between align-items-baseline mb-4">
          <h4 className="fw-semibold mb-0">Featured</h4>
          <Link to="/products" className="text-body text-decoration-none small fw-medium">
            View all products <i className="bi bi-arrow-right ms-1"></i>
          </Link>
        </div>
        <div className="row g-4">
          {featured.map((product) => (
            <div key={product.id} className="col-sm-6 col-lg-3">
              <Link to={`/products/${product.id}`} className="text-decoration-none text-body">
                <div className="card h-100 overflow-hidden product-card">
                  <div className="product-img-wrap">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="product-img"
                      loading="lazy"
                    />
                  </div>
                  <div className="card-body p-3">
                    <div className="text-uppercase text-body-secondary mb-1" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                      {product.categoryName}
                    </div>
                    <h6 className="fw-semibold mb-2 text-truncate">{product.name}</h6>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-semibold price-text">${Number(product.price).toFixed(2)}</span>
                      <span className="small text-body-secondary">
                        <i className="bi bi-star-fill text-warning me-1"></i>{product.rating}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
