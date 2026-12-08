CREATE DATABASE shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE analytics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shop;

CREATE TABLE customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  country CHAR(2) NOT NULL,
  newsletter TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  platform ENUM('steam','gog','epic','xbox','psn','nintendo') NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  description TEXT NULL,
  KEY idx_platform (platform)
) ENGINE=InnoDB;

CREATE TABLE orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id INT UNSIGNED NOT NULL,
  status ENUM('pending','paid','refunded','cancelled') NOT NULL DEFAULT 'pending',
  total DECIMAL(10,2) NOT NULL,
  created_at DATETIME NOT NULL,
  KEY idx_created (created_at),
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB;

CREATE TABLE order_items (
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity SMALLINT UNSIGNED NOT NULL,
  unit_price DECIMAL(8,2) NOT NULL,
  PRIMARY KEY (order_id, product_id),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB;

INSERT INTO customers (email, full_name, country, newsletter, created_at)
SELECT CONCAT('user', seq, '@example.com'),
       CONCAT(ELT(1 + seq % 8, 'Alice', 'Bruno', 'Chen', 'Dalia', 'Emil', 'Fatou', 'Goran', 'Hana'), ' ',
              ELT(1 + seq % 7, 'Martin', 'Silva', 'Nguyen', 'Kowalski', 'Haddad', 'Okafor', 'Larsen')),
       ELT(1 + seq % 6, 'FR', 'DE', 'US', 'BR', 'TH', 'PL'), seq % 3 = 0,
       NOW() - INTERVAL seq DAY
FROM seq_1_to_120;

INSERT INTO products (sku, name, platform, price, stock, active, description)
SELECT CONCAT('SKU-', LPAD(seq, 5, '0')),
       CONCAT(ELT(1 + seq % 6, 'Starfall', 'Iron Tide', 'Neon Drift', 'Hollow Crown', 'Quiet Orbit', 'Ember Road'),
              ' ', ELT(1 + seq % 4, 'Standard Edition', 'Deluxe Edition', 'Season Pass', 'Soundtrack')),
       ELT(1 + seq % 6, 'steam', 'gog', 'epic', 'xbox', 'psn', 'nintendo'),
       ROUND(4.99 + (seq * 7.37) % 65, 2), (seq * 13) % 400, seq % 9 <> 0,
       IF(seq % 4 = 0, NULL, 'Digital key delivered by email right after payment.')
FROM seq_1_to_80;

INSERT INTO orders (customer_id, status, total, created_at)
SELECT 1 + seq % 120, ELT(1 + seq % 4, 'paid', 'paid', 'pending', 'refunded'),
       ROUND(9.99 + (seq * 11.3) % 140, 2), NOW() - INTERVAL seq HOUR
FROM seq_1_to_400;

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, 1 + (o.id * 7) % 80, 1 + o.id % 3, p.price
FROM orders o JOIN products p ON p.id = 1 + (o.id * 7) % 80;

CREATE VIEW paid_revenue_by_day AS
SELECT DATE(created_at) AS day, COUNT(*) AS orders, SUM(total) AS revenue
FROM orders WHERE status = 'paid' GROUP BY DATE(created_at);

USE analytics;
CREATE TABLE page_views (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  path VARCHAR(255) NOT NULL,
  referrer VARCHAR(255) NULL,
  viewed_at DATETIME NOT NULL
) ENGINE=InnoDB;
INSERT INTO page_views (path, referrer, viewed_at)
SELECT CONCAT('/game/', 1 + seq % 80), IF(seq % 5 = 0, 'https://www.google.com/', NULL), NOW() - INTERVAL seq MINUTE
FROM seq_1_to_500;
