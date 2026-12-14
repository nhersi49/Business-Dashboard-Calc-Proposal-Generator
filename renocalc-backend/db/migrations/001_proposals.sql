-- Run this ONCE on an existing renocalc database to add Proposal Generator fields.
-- (New installs don't need it: schema.sql already includes these columns.)
-- Command: mysql -u root -p < db/migrations/001_proposals.sql

USE renocalc;

-- Client details + proposal info, so a saved quote can become a proposal.
ALTER TABLE quotes
  ADD COLUMN client_address VARCHAR(300) NULL AFTER client_name,
  ADD COLUMN client_email   VARCHAR(200) NULL AFTER client_address,
  ADD COLUMN client_phone   VARCHAR(50)  NULL AFTER client_email,
  ADD COLUMN project_title  VARCHAR(200) NULL AFTER client_phone,
  ADD COLUMN description    TEXT         NULL AFTER project_title,
  ADD COLUMN quote_date     DATE         NULL AFTER description,
  ADD COLUMN change_orders  INT NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN updated_at     DATETIME DEFAULT NOW() ON UPDATE NOW(),
  MODIFY status VARCHAR(20) DEFAULT 'in_progress';

-- Old statuses -> new proposal statuses
--   draft / sent -> in_progress, accepted -> client_agreed, declined -> not_interested
UPDATE quotes
SET status = CASE status
  WHEN 'accepted' THEN 'client_agreed'
  WHEN 'declined' THEN 'not_interested'
  ELSE 'in_progress'
END
WHERE status IN ('draft', 'sent', 'accepted', 'declined');

-- Give older quotes a date so they show up correctly on the dashboard
UPDATE quotes SET quote_date = DATE(created_at) WHERE quote_date IS NULL;
