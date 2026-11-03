-- 개발 전용 테스트 계정
-- 비밀번호는 BCrypt 해시를 환경변수로 전달

INSERT INTO users (
    login_id,
    password_hash,
    role
)
VALUES
(
    'company1@demo.local',
    '${seed_password_hash}',
    'COMPANY'
),
(
    'company2@demo.local',
    '${seed_password_hash}',
    'COMPANY'
),
(
    'admin@demo.local',
    '${seed_password_hash}',
    'ADMIN'
);

-- 기업 테스트 데이터
INSERT INTO companies (
    user_id,
    company_name,
    business_number,
    verification_status,
    verified_at
)
SELECT
    user_id,
    '탄소브릿지 테스트기업 A',
    '0000000001',
    'APPROVED',
    CURRENT_TIMESTAMP
FROM users
WHERE login_id = 'company1@demo.local';

INSERT INTO companies (
    user_id,
    company_name,
    business_number,
    verification_status,
    verified_at
)
SELECT
    user_id,
    '탄소브릿지 테스트기업 B',
    '0000000002',
    'APPROVED',
    CURRENT_TIMESTAMP
FROM users
WHERE login_id = 'company2@demo.local';