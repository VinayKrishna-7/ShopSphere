# ShopSphere — Java Full Stack Interview & Architecture Guide

This guide explains every microservice, database table, API endpoint, code pattern, and distributed systems concept implemented in **ShopSphere** so you can explain it confidently in Java Full Stack interviews.

---

## Part 1: Core Architecture Concepts (Interview Q&A)

### 1. Monolithic vs. Microservices Architecture
- **Monolithic:** All modules (Users, Products, Cart, Orders, Payments, Notifications) live in one codebase, deploy as a single JAR/WAR, and share one database. Easy to start, but scaling one bottleneck (e.g., Product Search during a flash sale) forces scaling the entire app, and a bug in Payments can crash the whole server.
- **Microservices (ShopSphere):** Each business domain is an independent Spring Boot application with its own database schema (`Database-per-Service`). You can scale `product-service` independently, deploy `payment-service` without touching `order-service`, and isolate failures.

### 2. Synchronous vs. Asynchronous Communication
- **Synchronous (REST + OpenFeign):** The caller sends an HTTP request and waits for a response. Used when an immediate answer is required:
  - `cart-service` -> `product-service` (needs current price & name right now)
  - `order-service` -> `inventory-service` (must know stock is reserved before taking payment)
  - `order-service` -> `payment-service` (must know payment succeeded before confirming order)
- **Asynchronous (Apache Kafka):** The producer emits an event (`order-events`, `payment-events`) to a Kafka topic and immediately continues. Consumers (`notification-service`) process events at their own pace without slowing down checkout.

### 3. Apache Kafka Producer and Consumer
- **Producer (`order-service`, `payment-service`):** Uses Spring's `KafkaTemplate<String, String>` to send JSON events (`OrderEvent`, `PaymentEvent`) keyed by `orderNumber` (guaranteeing events for the same order stay ordered in the same partition).
- **Consumer (`notification-service`):** Uses `@KafkaListener(topics = "order-events", groupId = "notification-group")` to read messages, parse JSON with `ObjectMapper`, and persist records in `shopsphere_notifications`.

### 4. API Gateway (`api-gateway`, Port `8080`)
- **Why:** Clients should not track 7+ service ports or handle JWT validation in every service.
- **How it works in ShopSphere:** Built on **Spring Cloud Gateway** (reactive WebFlux).
  - Routes `/api/products/**` -> `lb://PRODUCT-SERVICE` (load-balanced via Eureka).
  - `JwtAuthenticationFilter` (`GlobalFilter`) validates `Authorization: Bearer <token>` once at the edge, extracts `userId`, `email`, and `role`, and forwards them as `X-User-Id`, `X-User-Email`, and `X-User-Role` headers.
  - Configures global CORS for the React frontend and Resilience4j `/fallback/{service}` endpoints.

### 5. Netflix Eureka Service Discovery (`eureka-server`, Port `8761`)
- **Why:** In Docker or cloud environments, container IPs and ports change dynamically. Hardcoding URLs breaks communication.
- **How:** Every microservice registers itself with Eureka on startup. When `order-service` calls `@FeignClient(name = "inventory-service")`, Spring Cloud LoadBalancer queries Eureka for healthy instances of `INVENTORY-SERVICE` and distributes traffic.

### 6. Circuit Breaker (Resilience4j)
- **Why:** If `product-service` or `payment-service` hangs or crashes, waiting threads pile up and cause cascading failure across the system.
- **How:** `@CircuitBreaker(name = "paymentServiceCB", fallbackMethod = "paymentFallback")` monitors failure rates (e.g., 50% failures across a sliding window of 10 calls). When tripped (`OPEN`), calls immediately route to the fallback method without waiting for timeouts, giving the downstream service time to recover.

### 7. Distributed Transactions & The Saga Pattern
- **Problem:** In microservices, each service has its own MySQL database. You cannot use a single ACID `@Transactional` or heavy Two-Phase Commit (2PC) across `order-service`, `inventory-service`, and `payment-service`.
- **Solution — Orchestrated Saga in `OrderService`:**
  1. **Create Order (`PENDING`)** in `shopsphere_orders`.
  2. **Reserve Stock** in `inventory-service` (moves `availableQuantity` -> `reservedQuantity`).
  3. **Process Payment** in `payment-service`.
  4. **Happy Path:** Payment returns `SUCCESS` -> confirm stock (`confirmStock`), clear cart (`clearCart`), update order to `CONFIRMED`, publish `OrderEvent` to Kafka.
  5. **Failure Path (Compensating Transaction):** Payment returns `FAILED` (e.g., card ending `0000`) -> `OrderService` calls `inventoryClient.releaseStock(...)` to return reserved units back to `availableQuantity`, sets order status to `PAYMENT_FAILED`, and publishes a Kafka failure event.

### 8. Redis Caching
- Used in `product-service` (`@Cacheable(value = "products", ...)` & `@CacheEvict` on create/update/delete) and `cart-service` (`@Cacheable(value = "carts", key = "#userId")`) with `GenericJackson2JsonRedisSerializer` and a 10-minute TTL to reduce MySQL reads on high-traffic catalog and cart endpoints.

---

## Part 2: Service-by-Service Breakdown

### 1. Eureka Server (`eureka-server`, Port `8761`)
- **Responsibility:** Central service registry where all microservices register and discover peers.
- **Why Separate:** Dedicated infrastructure registry (`@EnableEurekaServer`) decoupled from business logic.
- **Communication:** Receives heartbeats from all services on `/eureka/`.
- **Database:** None (in-memory registry).
- **Code Summary:** `EurekaServerApplication.java` enables `@EnableEurekaServer`; `application.yml` sets `register-with-eureka: false` and `fetch-registry: false`.

### 2. API Gateway (`api-gateway`, Port `8080`)
- **Responsibility:** Single entry point, dynamic routing, JWT verification, CORS, and gateway-level circuit breaking.
- **Why Separate:** Centralizes cross-cutting edge concerns (security, CORS, routing) so business services stay clean.
- **Communication:** Queries Eureka for service instances and forwards HTTP requests with `X-User-Id`, `X-User-Email`, `X-User-Role`.
- **Database:** None.
- **Code Summary:** `JwtAuthenticationFilter` skips public routes (`/api/users/login`, `/api/users/register`, `GET /api/products/**`) and validates JWT signatures with `JwtUtil`. `FallbackController` returns `503` JSON when downstream services are unreachable.

### 3. User Service (`user-service`, Port `8081`)
- **Responsibility:** Customer registration, login, JWT issuance, profile retrieval/updates, and admin user listing.
- **Why Separate:** Isolates sensitive credentials, BCrypt hashing, and RBAC security rules.
- **Communication:** Called via API Gateway; issues JWT tokens signed with the shared HMAC secret.
- **Database (`shopsphere_users`):**
  - `users` (`id`, `full_name`, `email` UNIQUE, `password`, `phone`, `address`, `role`, `created_at`)
- **API Endpoints:**
  - `POST /api/users/register` — Register user & return JWT
  - `POST /api/users/login` — Authenticate & return JWT
  - `GET /api/users/profile` — Get current profile
  - `PUT /api/users/profile` — Update profile
  - `GET /api/users` — List all users (`ROLE_ADMIN`)
- **Code Summary:** `SecurityConfig` configures stateless Spring Security + `BCryptPasswordEncoder`. `JwtService` signs tokens containing `userId`, `sub` (email), and `role`. `DataSeeder` creates `admin@shopsphere.com` and `john@shopsphere.com`.

### 4. Product Service (`product-service`, Port `8082`)
- **Responsibility:** Product CRUD, category management, keyword/category/price search with pagination, and Redis caching.
- **Why Separate:** Catalog reads are 100x heavier than writes; separating it lets us scale instances and attach Redis caching independently.
- **Communication:** Called by API Gateway and `cart-service` (via OpenFeign). Uses Redis (`6379`).
- **Database (`shopsphere_products`):**
  - `categories` (`id`, `name` UNIQUE, `description`)
  - `products` (`id`, `name`, `description`, `price`, `brand`, `image_url`, `rating`, `featured`, `category_id` FK, `created_at`)
- **API Endpoints:**
  - `GET /api/products` — All products (cached)
  - `GET /api/products/featured` — Featured products
  - `GET /api/products/{id}` — Product details (cached)
  - `GET /api/products/search?keyword=&categoryId=&minPrice=&maxPrice=&page=&size=` — Filtered & paginated search
  - `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}` — Admin CRUD
  - `GET /api/categories`, `POST /api/categories` — Category APIs
- **Code Summary:** `ProductRepository` uses a JPQL `@Query` with optional parameters for flexible search. `ProductService` annotates reads with `@Cacheable` and mutations with `@CacheEvict(allEntries = true)`.

### 5. Cart Service (`cart-service`, Port `8083`)
- **Responsibility:** Manage user cart items, quantities, and calculate subtotal, 8% tax, shipping fee, and grand total.
- **Why Separate:** High write/read churn from browsing shoppers; cached in Redis independently from order fulfillment.
- **Communication:** Calls `product-service` using OpenFeign (`ProductClient`) wrapped in `@CircuitBreaker(name = "productServiceCB")`. Called by `order-service` to clear the cart after checkout.
- **Database (`shopsphere_cart`):**
  - `cart_items` (`id`, `user_id`, `product_id`, `product_name`, `image_url`, `unit_price`, `quantity`, UNIQUE `(user_id, product_id)`)
- **API Endpoints:**
  - `GET /api/cart` — Get cart & totals (cached per `userId`)
  - `POST /api/cart/items` — Add item to cart
  - `PUT /api/cart/items/{productId}` — Update item quantity
  - `DELETE /api/cart/items/{productId}` — Remove item
  - `DELETE /api/cart` — Clear entire cart
- **Code Summary:** `CartService` fetches authoritative product price/name from `product-service`, falls back cleanly if the circuit breaker opens, and computes totals using `BigDecimal` with `RoundingMode.HALF_UP`.

### 6. Inventory Service (`inventory-service`, Port `8084`)
- **Responsibility:** Track available and reserved stock, prevent overselling under concurrency, and support Saga `reserve`/`confirm`/`release`.
- **Why Separate:** Isolates high-contention row-level locking from product browsing so catalog reads stay fast.
- **Communication:** Called synchronously by `order-service` via OpenFeign (`InventoryClient`).
- **Database (`shopsphere_inventory`):**
  - `inventory` (`id`, `product_id` UNIQUE, `available_quantity`, `reserved_quantity`, `updated_at`)
- **API Endpoints:**
  - `GET /api/inventory` — All stock rows
  - `GET /api/inventory/{productId}` — Stock for one product
  - `PUT /api/inventory/{productId}` — Set stock (Admin)
  - `POST /api/inventory/reserve` — Reserve stock (`available -> reserved`)
  - `POST /api/inventory/confirm` — Finalize stock (`reserved -= qty`)
  - `POST /api/inventory/release` — Compensate (`reserved -> available`)
- **Code Summary:** `InventoryRepository.findByProductIdForUpdate` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) inside `@Transactional` so two concurrent checkouts cannot buy the last item.

### 7. Order Service (`order-service`, Port `8085`)
- **Responsibility:** Orchestrate checkout Saga, persist orders and order items, serve order history/tracking, and manage admin status transitions.
- **Why Separate:** Acts as the central workflow coordinator without owning product, stock, or payment tables.
- **Communication:** Synchronous OpenFeign to `inventory-service`, `payment-service`, and `cart-service` (with Resilience4j Circuit Breakers). Asynchronous Kafka producer to `order-events`.
- **Database (`shopsphere_orders`):**
  - `orders` (`id`, `order_number` UNIQUE, `user_id`, `user_email`, `shipping_address`, `payment_method`, `status`, `total_amount`, `transaction_id`, `failure_reason`, `created_at`, `updated_at`)
  - `order_items` (`id`, `order_id` FK, `product_id`, `product_name`, `unit_price`, `quantity`)
- **API Endpoints:**
  - `POST /api/orders` — Place order (Saga)
  - `GET /api/orders/my-orders` — User order history
  - `GET /api/orders` — All orders (Admin)
  - `GET /api/orders/track/{orderNumber}` — Order tracking
  - `PUT /api/orders/{orderId}/status` — Update order status (Admin)

### 8. Payment Service (`payment-service`, Port `8086`)
- **Responsibility:** Simulate payment gateway authorization (success & failure), generate transaction IDs, store payment history, and publish payment events.
- **Why Separate:** Payment integrations have strict security, auditing, and retry requirements separate from order lifecycle.
- **Communication:** Called synchronously by `order-service`; publishes `PaymentEvent` asynchronously to Kafka topic `payment-events`.
- **Database (`shopsphere_payments`):**
  - `payments` (`id`, `order_id`, `order_number`, `user_id`, `user_email`, `amount`, `payment_method`, `status`, `transaction_id` UNIQUE, `failure_reason`, `created_at`)
- **API Endpoints:**
  - `POST /api/payments/process` — Process payment (card ending `0000` or `simulateFailure=true` triggers failure)
  - `GET /api/payments/order/{orderId}` — Latest payment for an order
  - `GET /api/payments/my-payments` — User payment history

### 9. Notification Service (`notification-service`, Port `8087`)
- **Responsibility:** Consume order and payment Kafka events asynchronously and store user-facing notifications.
- **Why Separate:** Email/alert delivery should never block checkout latency or fail an order if a mail server is slow.
- **Communication:** Subscribes to Kafka topics `order-events` and `payment-events`.
- **Database (`shopsphere_notifications`):**
  - `notifications` (`id`, `user_id`, `user_email`, `order_number`, `type`, `message`, `read_status`, `created_at`)
- **API Endpoints:**
  - `GET /api/notifications/my-notifications` — Get user notifications
  - `PUT /api/notifications/{id}/read` — Mark notification as read
