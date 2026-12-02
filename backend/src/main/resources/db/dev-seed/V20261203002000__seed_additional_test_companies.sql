-- 1. 기업 테스트 로그인 계정 7개
INSERT INTO users (login_id, password_hash, role)
VALUES
    ('company4@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company5@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company6@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company7@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company8@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company9@demo.local',  '${seed_password_hash}', 'COMPANY'),
    ('company10@demo.local', '${seed_password_hash}', 'COMPANY');

-- 2. 가입된 기업 정보 7개
-- AUTO_INCREMENT 값을 가정하지 않고 로그인 ID로 user_id를 찾는다.
-- 기업 인증은 미구현이므로 검증 상태는 PENDING으로 둔다.
-- account_status 컬럼이 추가되었다면 기본값 ACTIVE가 적용된다.
INSERT INTO companies (
    user_id,
    company_name,
    business_number,
    verification_status
)
SELECT
    u.user_id,
    s.company_name,
    s.business_number,
    'PENDING'
FROM (
    SELECT 'company4@demo.local' AS login_id,
           '탄소브릿지 테스트기업 D' AS company_name,
           '0000000004' AS business_number
    UNION ALL SELECT 'company5@demo.local',
           '탄소브릿지 테스트기업 E', '0000000005'
    UNION ALL SELECT 'company6@demo.local',
           '탄소브릿지 테스트기업 F', '0000000006'
    UNION ALL SELECT 'company7@demo.local',
           '탄소브릿지 테스트기업 G', '0000000007'
    UNION ALL SELECT 'company8@demo.local',
           '탄소브릿지 테스트기업 H', '0000000008'
    UNION ALL SELECT 'company9@demo.local',
           '탄소브릿지 테스트기업 I', '0000000009'
    UNION ALL SELECT 'company10@demo.local',
           '탄소브릿지 테스트기업 J', '0000000010'
) AS s
JOIN users AS u ON u.login_id = s.login_id;

-- 3. 기업별 기본 담당자 7명
INSERT INTO company_managers (
    company_id,
    manager_name,
    phone,
    is_primary
)
SELECT
    c.company_id,
    s.manager_name,
    s.phone,
    TRUE
FROM (
    SELECT 'company4@demo.local' AS login_id,
           '테스트 담당자 D' AS manager_name,
           '010-0000-0004' AS phone
    UNION ALL SELECT 'company5@demo.local',
           '테스트 담당자 E', '010-0000-0005'
    UNION ALL SELECT 'company6@demo.local',
           '테스트 담당자 F', '010-0000-0006'
    UNION ALL SELECT 'company7@demo.local',
           '테스트 담당자 G', '010-0000-0007'
    UNION ALL SELECT 'company8@demo.local',
           '테스트 담당자 H', '010-0000-0008'
    UNION ALL SELECT 'company9@demo.local',
           '테스트 담당자 I', '010-0000-0009'
    UNION ALL SELECT 'company10@demo.local',
           '테스트 담당자 J', '010-0000-0010'
) AS s
JOIN users AS u ON u.login_id = s.login_id
JOIN companies AS c ON c.user_id = u.user_id;
