-- ShopSphere MySQL 8 Database Initialization Script
-- Each microservice owns a logically independent database schema (Database-per-Service pattern)

CREATE DATABASE IF NOT EXISTS shopsphere_users;
CREATE DATABASE IF NOT EXISTS shopsphere_products;
CREATE DATABASE IF NOT EXISTS shopsphere_cart;
CREATE DATABASE IF NOT EXISTS shopsphere_inventory;
CREATE DATABASE IF NOT EXISTS shopsphere_orders;
CREATE DATABASE IF NOT EXISTS shopsphere_payments;
CREATE DATABASE IF NOT EXISTS shopsphere_notifications;

-- Grant full privileges to application user (when running via Docker)
GRANT ALL PRIVILEGES ON shopsphere_users.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_products.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_cart.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_inventory.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_orders.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_payments.* TO 'shopsphere'@'%';
GRANT ALL PRIVILEGES ON shopsphere_notifications.* TO 'shopsphere'@'%';
FLUSH PRIVILEGES;
