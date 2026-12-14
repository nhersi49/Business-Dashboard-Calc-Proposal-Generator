-- Run this file in MySQL to set up the RenoCalc database
-- Command: mysql -u root -p < db/schema.sql

CREATE DATABASE IF NOT EXISTS renocalc;
USE renocalc;

-- Categories table (Tile Installation, Painting, Fixtures, etc.)
CREATE TABLE IF NOT EXISTS categories (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(100) NOT NULL UNIQUE,
  created_at DATETIME DEFAULT NOW()
);

-- Services table (individual line items with labor and material costs)
CREATE TABLE IF NOT EXISTS services (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  category_id    INT NOT NULL,
  name           VARCHAR(200) NOT NULL,
  unit           VARCHAR(50) NOT NULL,
  labor_cost     DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  material_cost  DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  is_active      TINYINT(1) DEFAULT 1,
  updated_at     DATETIME DEFAULT NOW() ON UPDATE NOW(),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Quotes table (one row per saved quote; each quote is also a proposal)
-- status: 'in_progress' | 'client_agreed' | 'completed' | 'not_interested'
-- Only 'client_agreed' and 'completed' quotes feed the dashboard.
CREATE TABLE IF NOT EXISTS quotes (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  client_name       VARCHAR(200),
  client_address    VARCHAR(300),
  client_email      VARCHAR(200),
  client_phone      VARCHAR(50),
  project_title     VARCHAR(200),
  description       TEXT,
  quote_date        DATE,
  markup_pct        DECIMAL(5,2) NOT NULL DEFAULT 30.00,
  subtotal          DECIMAL(10,2),
  total             DECIMAL(10,2),
  profit_margin_pct DECIMAL(5,2),
  status            VARCHAR(20) DEFAULT 'in_progress',
  change_orders     INT NOT NULL DEFAULT 0,
  created_at        DATETIME DEFAULT NOW(),
  updated_at        DATETIME DEFAULT NOW() ON UPDATE NOW()
);

-- Quote line items (one row per service added to a quote)
-- Costs are snapshotted so old quotes are not affected by future price updates
CREATE TABLE IF NOT EXISTS quote_line_items (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  quote_id                INT NOT NULL,
  service_id              INT NOT NULL,
  quantity                DECIMAL(10,2) NOT NULL,
  labor_cost_snapshot     DECIMAL(10,2) NOT NULL,
  material_cost_snapshot  DECIMAL(10,2) NOT NULL,
  line_total              DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
  FOREIGN KEY (service_id) REFERENCES services(id)
);

-- Indexes for faster lookups
CREATE INDEX idx_services_category ON services(category_id);
CREATE INDEX idx_line_items_quote  ON quote_line_items(quote_id);

-- Seed data: default categories
INSERT IGNORE INTO categories (name) VALUES
  ('Tile Installation'),
  ('Painting'),
  ('Fixtures'),
  ('Flooring'),
  ('Drywall');

-- Seed data: starter services
INSERT INTO services (category_id, name, unit, labor_cost, material_cost) VALUES
  (1, 'Floor tile (per sq ft)',      'sq ft', 4.50, 3.20),
  (1, 'Wall tile (per sq ft)',       'sq ft', 6.00, 4.00),
  (1, 'Tile removal (per sq ft)',    'sq ft', 2.50, 0.00),
  (2, 'Interior wall paint (per sq ft)', 'sq ft', 1.50, 0.80),
  (2, 'Ceiling paint (per sq ft)',   'sq ft', 2.00, 0.90),
  (2, 'Cabinet painting (per door)', 'door',  35.00, 12.00),
  (3, 'Toilet installation',         'unit',  150.00, 220.00),
  (3, 'Faucet installation',         'unit',  85.00, 120.00),
  (3, 'Light fixture installation',  'unit',  65.00,  90.00),
  (4, 'Hardwood install (per sq ft)','sq ft', 5.50, 7.00),
  (4, 'LVP install (per sq ft)',     'sq ft', 3.00, 3.50),
  (5, 'Drywall patch (per sq ft)',   'sq ft', 4.00, 1.50),
  (5, 'Full drywall install (per sq ft)', 'sq ft', 3.50, 2.00);
