-- rc.7 walk source table. Run by the live lane only, after Amr approves the target schema.
-- Replace WALK_CATALOG.WALK_SCHEMA (suggested: amrali_semunity.inspire_walk_rc7). Plain CREATE on purpose:
-- it fails if the table already exists, so nothing is overwritten.
--
-- Caveat: currency is derived from the franchise country. total_price is NOT converted.
-- Use this table to test the per-currency split and the brand scope only, never for money values.
CREATE TABLE WALK_CATALOG.WALK_SCHEMA.walk_multibrand_sales AS
SELECT
  t.transactionID AS transaction_id,
  t.dateTime AS transaction_ts,
  t.franchiseID AS franchise_id,
  f.name AS brand,
  f.country AS country,
  CASE f.country
    WHEN 'US' THEN 'USD'
    WHEN 'Japan' THEN 'JPY'
    WHEN 'Australia' THEN 'AUD'
    WHEN 'Canada' THEN 'CAD'
    WHEN 'Germany' THEN 'EUR'
    WHEN 'France' THEN 'EUR'
    WHEN 'Italy' THEN 'EUR'
    WHEN 'Netherlands' THEN 'EUR'
    WHEN 'Sweden' THEN 'SEK'
    ELSE 'UNKNOWN'
  END AS currency,
  t.product AS product,
  t.quantity AS quantity,
  t.unitPrice AS unit_price,
  t.totalPrice AS total_price,
  t.paymentMethod AS payment_method
FROM samples.bakehouse.sales_transactions t
JOIN samples.bakehouse.sales_franchises f ON t.franchiseID = f.franchiseID;
