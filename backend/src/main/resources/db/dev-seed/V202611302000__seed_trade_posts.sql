INSERT INTO trade_posts (
    company_id,
    side,
    title,
    vintage_year,
    quantity,
    unit_price,
    description,
    seller_attested_at,
    status,
    visibility,
    created_at,
    updated_at
)
SELECT
    c.company_id,
    seed.side,
    seed.title,
    seed.vintage_year,
    seed.quantity,
    seed.unit_price,
    seed.description,
    CASE
        WHEN seed.side = 'SELL'
        THEN DATE_SUB(CURRENT_TIMESTAMP(6), INTERVAL seed.days_ago DAY)
        ELSE NULL
    END,
    seed.status,
    seed.visibility,
    DATE_SUB(CURRENT_TIMESTAMP(6), INTERVAL seed.days_ago DAY),
    DATE_SUB(CURRENT_TIMESTAMP(6), INTERVAL seed.days_ago DAY)
FROM (
    SELECT
        'company1@demo.local' AS login_id,
        'SELL' AS side,
        'KAU 2025 배출권 매도' AS title,
        2025 AS vintage_year,
        5000 AS quantity,
        14200.00 AS unit_price,
        '개발용 예시 매물입니다. 수량과 단가는 시연을 위한 값입니다.' AS description,
        'OPEN' AS status,
        'PUBLIC' AS visibility,
        9 AS days_ago

    UNION ALL SELECT
        'company1@demo.local', 'BUY', 'KAU 2026 배출권 매수',
        2026, 3000, 13900.00,
        '개발용 예시 매수 매물입니다. 거래 조건은 협의 대상입니다.',
        'OPEN', 'PUBLIC', 8

    UNION ALL SELECT
        'company1@demo.local', 'SELL', 'KAU 2024 배출권 소량 매도',
        2024, 1200, 13750.00,
        '개발용 예시 매물입니다. 실제 배출권 보유량을 나타내지 않습니다.',
        'OPEN', 'PUBLIC', 7

    UNION ALL SELECT
        'company1@demo.local', 'BUY', 'KAU 2025 배출권 매수 완료 건',
        2025, 8000, 14100.00,
        '모집 종료 화면 확인을 위한 개발용 매물입니다.',
        'CLOSED', 'PUBLIC', 6

    UNION ALL SELECT
        'company1@demo.local', 'SELL', 'KAU 2026 비공개 테스트 매물',
        2026, 2500, 14500.00,
        '비공개 매물 조회 권한 확인을 위한 개발용 데이터입니다.',
        'OPEN', 'HIDDEN', 5

    UNION ALL SELECT
        'company2@demo.local', 'BUY', 'KAU 2024 배출권 매수',
        2024, 4000, 13600.00,
        '개발용 예시 매물입니다. 수량과 단가는 시연을 위한 값입니다.',
        'OPEN', 'PUBLIC', 4

    UNION ALL SELECT
        'company2@demo.local', 'SELL', 'KAU 2026 배출권 매도',
        2026, 6500, 14800.00,
        '개발용 예시 매도 매물입니다. 거래 조건은 협의 대상입니다.',
        'OPEN', 'PUBLIC', 3

    UNION ALL SELECT
        'company2@demo.local', 'BUY', 'KAU 2025 배출권 대량 매수',
        2025, 12000, 14000.00,
        '개발용 예시 매물입니다. 실제 거래 주문이 아닙니다.',
        'OPEN', 'PUBLIC', 2

    UNION ALL SELECT
        'company2@demo.local', 'SELL', 'KAU 2024 배출권 매도 종료 건',
        2024, 1800, 13500.00,
        '모집 종료 상태를 확인하기 위한 개발용 매물입니다.',
        'CLOSED', 'PUBLIC', 1

    UNION ALL SELECT
        'company2@demo.local', 'BUY', 'KAU 2026 배출권 추가 매수',
        2026, 2200, 14300.00,
        '개발용 예시 매수 매물입니다. 수량과 단가는 시연용입니다.',
        'OPEN', 'PUBLIC', 0
) AS seed
JOIN users AS u
    ON u.login_id = seed.login_id
JOIN companies AS c
    ON c.user_id = u.user_id;