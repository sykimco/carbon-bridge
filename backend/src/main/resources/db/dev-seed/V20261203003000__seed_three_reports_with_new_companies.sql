-- local 전용: 추가 테스트 기업 D~I의 신고 3건
-- 선행: V202612030001__create_reports_and_sanctions.sql
--       V20261203002000__seed_additional_test_companies.sql

SET @report_seed_now = CURRENT_TIMESTAMP(6);

-- ------------------------------------------------------------
-- 1. 새로 추가한 기업 6개 + 관리자 계정 식별
--    AUTO_INCREMENT 값은 절대 가정하지 않는다.
-- ------------------------------------------------------------
SET @company_d = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company4@demo.local'
);
SET @company_e = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company5@demo.local'
);
SET @company_f = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company6@demo.local'
);
SET @company_g = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company7@demo.local'
);
SET @company_h = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company8@demo.local'
);
SET @company_i = (
    SELECT c.company_id FROM companies c JOIN users u ON u.user_id = c.user_id
    WHERE u.login_id = 'company9@demo.local'
);
SET @report_admin_id = (
    SELECT user_id FROM users WHERE login_id = 'admin@demo.local'
);

-- ------------------------------------------------------------
-- 2. 신고 시나리오가 연결될 매물 3개
--    회사 D, F, H가 각각 매물 소유자이다.
-- ------------------------------------------------------------
INSERT INTO trade_posts (
    company_id, side, title, vintage_year, quantity, unit_price,
    description, seller_attested_at, status, visibility, created_at, updated_at
)
VALUES
    (
        @company_d, 'SELL', '[신고 시드] KAU 2026 매도 협의 D-E',
        2026, 4500, 14300.00,
        '신고 검토 대기 화면을 위한 개발용 가상 매물입니다.',
        @report_seed_now - INTERVAL 4 DAY, 'OPEN', 'PUBLIC',
        @report_seed_now - INTERVAL 4 DAY, @report_seed_now - INTERVAL 4 DAY
    ),
    (
        @company_f, 'BUY', '[신고 시드] KAU 2025 매수 협의 F-G',
        2025, 3200, 13800.00,
        '신고 검토 중 화면을 위한 개발용 가상 매물입니다.',
        NULL, 'OPEN', 'PUBLIC',
        @report_seed_now - INTERVAL 6 DAY, @report_seed_now - INTERVAL 6 DAY
    ),
    (
        @company_h, 'SELL', '[신고 시드] KAU 2024 매도 협의 H-I',
        2024, 2100, 14000.00,
        '신고 처리 이력 화면을 위한 개발용 가상 매물입니다.',
        @report_seed_now - INTERVAL 9 DAY, 'OPEN', 'PUBLIC',
        @report_seed_now - INTERVAL 9 DAY, @report_seed_now - INTERVAL 9 DAY
    );

SET @report_post_de = (
    SELECT post_id FROM trade_posts
    WHERE company_id = @company_d
      AND title = '[신고 시드] KAU 2026 매도 협의 D-E'
    ORDER BY post_id DESC LIMIT 1
);
SET @report_post_fg = (
    SELECT post_id FROM trade_posts
    WHERE company_id = @company_f
      AND title = '[신고 시드] KAU 2025 매수 협의 F-G'
    ORDER BY post_id DESC LIMIT 1
);
SET @report_post_hi = (
    SELECT post_id FROM trade_posts
    WHERE company_id = @company_h
      AND title = '[신고 시드] KAU 2024 매도 협의 H-I'
    ORDER BY post_id DESC LIMIT 1
);

-- ------------------------------------------------------------
-- 3. 협의방 3개 (신고자도 실제 협의방 참여 기업이어야 한다)
-- ------------------------------------------------------------
INSERT INTO negotiation_rooms (
    post_id, requester_company_id, recipient_company_id,
    status, responded_at, created_at, updated_at
)
VALUES
    (
        @report_post_de, @company_e, @company_d, 'ACTIVE',
        @report_seed_now - INTERVAL 3 DAY,
        @report_seed_now - INTERVAL 3 DAY,
        @report_seed_now - INTERVAL 3 DAY
    ),
    (
        @report_post_fg, @company_g, @company_f, 'ACTIVE',
        @report_seed_now - INTERVAL 5 DAY,
        @report_seed_now - INTERVAL 5 DAY,
        @report_seed_now - INTERVAL 5 DAY
    ),
    (
        @report_post_hi, @company_i, @company_h, 'ACTIVE',
        @report_seed_now - INTERVAL 8 DAY,
        @report_seed_now - INTERVAL 8 DAY,
        @report_seed_now - INTERVAL 8 DAY
    );

SET @report_room_de = (
    SELECT negotiation_id FROM negotiation_rooms
    WHERE post_id = @report_post_de AND requester_company_id = @company_e
);
SET @report_room_fg = (
    SELECT negotiation_id FROM negotiation_rooms
    WHERE post_id = @report_post_fg AND requester_company_id = @company_g
);
SET @report_room_hi = (
    SELECT negotiation_id FROM negotiation_rooms
    WHERE post_id = @report_post_hi AND requester_company_id = @company_i
);

-- ------------------------------------------------------------
-- 4. 관리자 '채팅 내역 보기'용 실제 대화 9개
-- ------------------------------------------------------------
INSERT INTO chat_messages (
    negotiation_id, sender_company_id, content, created_at
)
VALUES
    -- 신고 #1: E가 D를 사기 의심으로 신고 (PENDING)
    (@report_room_de, @company_e,
     'KAU 2026 배출권 보유 자료를 먼저 확인할 수 있을까요?',
     @report_seed_now - INTERVAL 2 DAY - INTERVAL 4 HOUR),
    (@report_room_de, @company_d,
     '자료 제공 전에 보증금을 별도 계좌로 송금하셔야 합니다.',
     @report_seed_now - INTERVAL 2 DAY - INTERVAL 3 HOUR),
    (@report_room_de, @company_e,
     '계약서도 없는데 선입금은 어렵습니다. 정식 절차를 안내해 주세요.',
     @report_seed_now - INTERVAL 2 DAY - INTERVAL 2 HOUR),

    -- 신고 #2: G가 F를 스팸으로 신고 (REVIEWING)
    (@report_room_fg, @company_g,
     '매수 단가를 협의하려고 연락드렸습니다.',
     @report_seed_now - INTERVAL 4 DAY - INTERVAL 3 HOUR),
    (@report_room_fg, @company_f,
     '거래 외 혜택을 받으려면 외부 홍보 페이지를 확인하세요.',
     @report_seed_now - INTERVAL 4 DAY - INTERVAL 2 HOUR),
    (@report_room_fg, @company_f,
     '안내 메시지입니다. 해당 홍보 페이지를 확인해 주세요.',
     @report_seed_now - INTERVAL 4 DAY - INTERVAL 1 HOUR),

    -- 신고 #3: I가 H를 부적절한 언행으로 신고 (경고 처리 완료)
    (@report_room_hi, @company_i,
     '제시하신 단가 조정이 가능한지 문의드립니다.',
     @report_seed_now - INTERVAL 7 DAY - INTERVAL 3 HOUR),
    (@report_room_hi, @company_h,
     '이런 기본적인 것도 모르면서 거래하나요? 문의 수준이 너무 낮네요.',
     @report_seed_now - INTERVAL 7 DAY - INTERVAL 2 HOUR),
    (@report_room_hi, @company_i,
     '상대를 비하하는 발언은 삼가 주세요. 정상적으로 협의하고 싶습니다.',
     @report_seed_now - INTERVAL 7 DAY - INTERVAL 1 HOUR);

-- ------------------------------------------------------------
-- 5. 신고 정확히 3건: PENDING / REVIEWING / RESOLVED(WARNING)
-- ------------------------------------------------------------
INSERT INTO reports (
    negotiation_id, reporter_company_id, reported_company_id,
    reason, description, status, decision, reviewer_user_id,
    review_started_at, resolution_note, resolved_at, created_at
)
VALUES
    (
        @report_room_de, @company_e, @company_d,
        'FRAUD', '계약서 및 보유 자료를 보여주지 않고 별도 계좌로 선입금을 요구합니다.',
        'PENDING', NULL, NULL, NULL, NULL, NULL,
        @report_seed_now - INTERVAL 2 DAY
    ),
    (
        @report_room_fg, @company_g, @company_f,
        'SPAM', '정상 거래 협의 대신 외부 홍보 페이지 방문을 반복적으로 요구합니다.',
        'REVIEWING', NULL, @report_admin_id,
        @report_seed_now - INTERVAL 3 HOUR, NULL, NULL,
        @report_seed_now - INTERVAL 4 DAY
    ),
    (
        @report_room_hi, @company_i, @company_h,
        'ABUSE', '상대 기업이 채팅 중 협의 상대를 비하하는 발언을 했습니다.',
        'RESOLVED', 'WARNING', @report_admin_id,
        @report_seed_now - INTERVAL 6 DAY,
        '신고된 협의방의 대화를 검토하여 상대 비하 표현에 대해 경고 처리했습니다.',
        @report_seed_now - INTERVAL 5 DAY,
        @report_seed_now - INTERVAL 7 DAY
    );

-- ------------------------------------------------------------
-- 6. 처리 완료(WARNING) 신고의 제재 이력 1건
--    기각/검토 중/검토 대기에는 제재 이력을 만들지 않는다.
-- ------------------------------------------------------------
INSERT INTO company_sanctions (
    company_id, report_id, admin_user_id, action, reason, created_at
)
SELECT
    @company_h, r.report_id, @report_admin_id,
    'WARNING', '채팅에서 거래 상대방을 비하하는 표현 사용', r.resolved_at
FROM reports r
WHERE r.negotiation_id = @report_room_hi
  AND r.reporter_company_id = @company_i
  AND r.reported_company_id = @company_h
  AND r.decision = 'WARNING';
