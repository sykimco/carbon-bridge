-- Local-only admin company list benchmark.
-- Creates 100 synthetic companies and a few records for detail count checks.
-- Expected listing / active negotiation / received report counts:
-- PERF Company 001: 1 / 1 / 1
-- PERF Company 002: 0 / 1 / 0
-- PERF Company 003: 0 / 0 / 0

START TRANSACTION;

INSERT INTO users (login_id, password_hash, role)
WITH RECURSIVE fixture_numbers (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM fixture_numbers WHERE n < 100
)
SELECT CONCAT('perf-company-', LPAD(n, 3, '0'), '@example.invalid'),
       '${seed_password_hash}', 'COMPANY'
FROM fixture_numbers;

INSERT INTO companies (user_id, company_name, business_number)
WITH RECURSIVE fixture_numbers (n) AS (
    SELECT 1
    UNION ALL
    SELECT n + 1 FROM fixture_numbers WHERE n < 100
)
SELECT u.user_id,
       CONCAT('PERF Company ', LPAD(f.n, 3, '0')),
       CONCAT('9861200', LPAD(f.n, 3, '0'))
FROM fixture_numbers f
JOIN users u
    ON u.login_id = CONCAT('perf-company-', LPAD(f.n, 3, '0'), '@example.invalid');

SET @bench_company_001 = (SELECT company_id FROM companies WHERE business_number = '9861200001');
SET @bench_company_002 = (SELECT company_id FROM companies WHERE business_number = '9861200002');
SET @bench_company_003 = (SELECT company_id FROM companies WHERE business_number = '9861200003');

-- Only the first listing should be counted because the second is soft-deleted.
INSERT INTO trade_posts (company_id, side, title, vintage_year, quantity, unit_price, description)
VALUES (@bench_company_001, 'BUY', '[PERF] Active listing', 2026, 100, 14000.00, 'Synthetic benchmark listing.');

SET @bench_listing = LAST_INSERT_ID();

INSERT INTO trade_posts (company_id, side, title, vintage_year, quantity, unit_price, description, deleted_at)
VALUES (@bench_company_001, 'BUY', '[PERF] Deleted listing', 2026, 100, 14000.00,
        'Synthetic listing for the soft-delete count check.', CURRENT_TIMESTAMP(6));

INSERT INTO negotiation_rooms (post_id, requester_company_id, recipient_company_id, status, responded_at)
VALUES (@bench_listing, @bench_company_002, @bench_company_001, 'ACTIVE', CURRENT_TIMESTAMP(6));

SET @bench_room = LAST_INSERT_ID();

INSERT INTO negotiation_rooms (post_id, requester_company_id, recipient_company_id, status)
VALUES (@bench_listing, @bench_company_003, @bench_company_001, 'PENDING');

INSERT INTO reports (negotiation_id, reporter_company_id, reported_company_id, reason, description)
VALUES (@bench_room, @bench_company_002, @bench_company_001, 'OTHER', 'Synthetic benchmark report.');

COMMIT;
