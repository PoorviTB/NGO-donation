-- Verdant Hope NGO Donation Management System
-- MySQL 8.0+ Normalized Relational Database Schema
-- Note: Strictly excludes sensitive payment information (no card numbers, CVV, or bank secrets).

CREATE DATABASE IF NOT EXISTS ngo_donation_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ngo_donation_db;

CREATE TABLE IF NOT EXISTS ngo_info (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  tagline VARCHAR(255) NOT NULL,
  registration_number VARCHAR(80) NOT NULL,
  tax_exemption_code VARCHAR(80) NOT NULL,
  mission TEXT NOT NULL,
  vision TEXT NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address VARCHAR(255) NOT NULL,
  program_allocation_pct TINYINT UNSIGNED NOT NULL DEFAULT 86,
  operations_pct TINYINT UNSIGNED NOT NULL DEFAULT 9,
  fundraising_pct TINYINT UNSIGNED NOT NULL DEFAULT 5,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(40) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('donor', 'admin') NOT NULL DEFAULT 'donor',
  phone VARCHAR(40) DEFAULT '',
  address VARCHAR(200) DEFAULT '',
  city VARCHAR(80) DEFAULT '',
  country VARCHAR(80) DEFAULT '',
  newsletter_opt_in BOOLEAN NOT NULL DEFAULT TRUE,
  status ENUM('Active', 'Suspended') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role_status (role, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS campaigns (
  id VARCHAR(40) PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  category ENUM('Clean Water', 'Education', 'Healthcare', 'Environment', 'Emergency Relief') NOT NULL,
  location VARCHAR(120) NOT NULL,
  summary VARCHAR(300) NOT NULL,
  description TEXT NOT NULL,
  goal_amount DECIMAL(12, 2) NOT NULL,
  raised_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  donor_count INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('Active', 'Completed', 'Paused') NOT NULL DEFAULT 'Active',
  image_url VARCHAR(255) DEFAULT '',
  end_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_campaigns_category_status (category, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
  id VARCHAR(40) PRIMARY KEY,
  receipt_number VARCHAR(32) NOT NULL UNIQUE,
  donor_id VARCHAR(40) NULL,
  donor_name VARCHAR(120) NOT NULL,
  donor_email VARCHAR(160) NOT NULL,
  campaign_id VARCHAR(40) NULL,
  campaign_title VARCHAR(140) NOT NULL,
  purpose VARCHAR(120) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  frequency ENUM('One-Time', 'Monthly') NOT NULL DEFAULT 'One-Time',
  payment_method ENUM('Simulated Card', 'Simulated Bank Transfer', 'Simulated Digital Wallet') NOT NULL DEFAULT 'Simulated Card',
  simulated_ref VARCHAR(32) NOT NULL,
  dedication_note VARCHAR(240) DEFAULT '',
  status ENUM('Completed', 'Pending', 'Refunded') NOT NULL DEFAULT 'Completed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_donations_donor FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_donations_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL,
  CONSTRAINT chk_donations_positive_amount CHECK (amount >= 1.00),
  INDEX idx_donations_donor (donor_id),
  INDEX idx_donations_campaign (campaign_id),
  INDEX idx_donations_created_status (created_at, status)
) ENGINE=InnoDB;
