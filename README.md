# ShopSphere

Full-stack E-Commerce platform built with **Java 17**, **Spring Boot 3**, **Spring Cloud**, **Apache Kafka**, **Redis**, **MySQL 8**, **Docker**, and **React.js**.

## Services

| Service | Port | Purpose |
|---|---|---|
| `eureka-server` | `8761` | Service discovery |
| `api-gateway` | `8080` | Routing & JWT authentication |
| `user-service` | `8081` | Registration, login & profiles |
| `product-service` | `8082` | Catalog, search & Redis cache |
| `cart-service` | `8083` | Shopping cart & totals |
| `inventory-service` | `8084` | Stock control & reservations |
| `order-service` | `8085` | Order Saga orchestrator |
| `payment-service` | `8086` | Payment processing & history |
| `notification-service` | `8087` | Kafka event notifications |
| `frontend` | `3000` | React + Bootstrap UI |

## Run with Docker

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- API Gateway: `http://localhost:8080`
- Eureka Dashboard: `http://localhost:8761`

## Run Frontend Locally

```bash
cd frontend
npm install
npm run dev
```

## Documentation

- [Architecture & Sequence Diagrams](docs/ARCHITECTURE.md)
- [Interview & Service Guide](docs/INTERVIEW_GUIDE.md)
