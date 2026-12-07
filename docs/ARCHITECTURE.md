# ShopSphere — Microservices Architecture & Communication Design (Phases 1 & 2)

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    Client["React.js Frontend (Port 3000)"] -->|REST + JWT| GW["API Gateway (Port 8080)<br/>Spring Cloud Gateway + JWT Filter"]

    GW <-->|Service Lookup| Eureka["Eureka Server (Port 8761)<br/>Service Discovery"]

    GW -->|/api/users/**| User["User Service (8081)<br/>MySQL: shopsphere_users"]
    GW -->|/api/products/**, /api/categories/**| Product["Product Service (8082)<br/>MySQL: shopsphere_products"]
    GW -->|/api/cart/**| Cart["Cart Service (8083)<br/>MySQL: shopsphere_cart"]
    GW -->|/api/inventory/**| Inventory["Inventory Service (8084)<br/>MySQL: shopsphere_inventory"]
    GW -->|/api/orders/**| Order["Order Service (8085)<br/>MySQL: shopsphere_orders"]
    GW -->|/api/payments/**| Payment["Payment Service (8086)<br/>MySQL: shopsphere_payments"]
    GW -->|/api/notifications/**| Notification["Notification Service (8087)<br/>MySQL: shopsphere_notifications"]

    Product <-->|Catalog Cache| Redis["Redis Cache (6379)"]
    Cart <-->|Cart Cache| Redis

    Cart -->|OpenFeign + CircuitBreaker| Product
    Order -->|OpenFeign: Check/Fetch| Product
    Order -->|OpenFeign + Saga: Reserve/Confirm/Release| Inventory
    Order -->|OpenFeign + Saga: Process Payment| Payment
    Order -->|OpenFeign: Clear Cart| Cart

    Order -->|Publish: order-events| Kafka["Apache Kafka (9092)"]
    Payment -->|Publish: payment-events| Kafka
    Kafka -->|Consume: order-events & payment-events| Notification
```

## 2. Service Port & Database Mapping

| Service | Spring Application Name | Port | Database Schema | Key Patterns |
|---|---|---|---|---|
| Eureka Server | `eureka-server` | `8761` | None | Service Registry |
| API Gateway | `api-gateway` | `8080` | None | Gateway Routing, JWT Auth Filter, CORS |
| User Service | `user-service` | `8081` | `shopsphere_users` | Spring Security, BCrypt, JWT, RBAC |
| Product Service | `product-service` | `8082` | `shopsphere_products` | Redis Caching, Search & Filtering, Pagination |
| Cart Service | `cart-service` | `8083` | `shopsphere_cart` | Redis Caching, OpenFeign, Resilience4j |
| Inventory Service | `inventory-service` | `8084` | `shopsphere_inventory` | Pessimistic Locking, Reserve/Confirm/Release |
| Order Service | `order-service` | `8085` | `shopsphere_orders` | Saga Orchestrator, OpenFeign, Kafka Producer |
| Payment Service | `payment-service` | `8086` | `shopsphere_payments` | Simulated Gateway, Kafka Producer |
| Notification Service | `notification-service` | `8087` | `shopsphere_notifications` | Kafka Consumer, Async Alerts |

## 3. Order Placement Saga Flow (Distributed Transaction)

```mermaid
sequenceDiagram
    participant C as React Frontend
    participant G as API Gateway
    participant O as Order Service (Orchestrator)
    participant I as Inventory Service
    participant P as Payment Service
    participant Ca as Cart Service
    participant K as Kafka Broker
    participant N as Notification Service

    C->>G: POST /api/orders (with JWT)
    G->>O: Forward with X-User-Id & X-User-Email
    O->>O: Create Order (status = PENDING)
    O->>I: POST /api/inventory/reserve
    alt Stock Unavailable
        I-->>O: 409 Conflict
        O->>O: Update Order (status = CANCELLED)
        O-->>C: 409 Insufficient Stock
    else Stock Reserved
        I-->>O: 200 Reserved
        O->>P: POST /api/payments/process
        alt Payment Failed
            P-->>O: FAILED
            O->>I: POST /api/inventory/release (Compensating Action)
            O->>O: Update Order (status = PAYMENT_FAILED)
            O->>K: Publish OrderEvent (PAYMENT_FAILED)
            O-->>C: 402 Payment Failed
        else Payment Succeeded
            P-->>O: SUCCESS
            P->>K: Publish PaymentEvent (SUCCESS)
            O->>I: POST /api/inventory/confirm
            O->>Ca: DELETE /api/cart (Clear Cart)
            O->>O: Update Order (status = CONFIRMED)
            O->>K: Publish OrderEvent (CONFIRMED)
            K-->>N: Consume OrderEvent & PaymentEvent
            N->>N: Save & Log Notifications
            O-->>C: 201 Order Confirmed
        end
    end
```
