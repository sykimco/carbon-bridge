-- 가입만 한 기업(NONE)과 인증을 신청한 기업(PENDING)을 구분한다.
ALTER TABLE companies
    DROP CHECK chk_companies_verification_status;

ALTER TABLE companies
    ADD CONSTRAINT chk_companies_verification_status
        CHECK (
            verification_status IN (
                'NONE',
                'PENDING',
                'APPROVED',
                'REJECTED'
            )
        ),
    ALTER COLUMN verification_status SET DEFAULT 'NONE',
    ADD COLUMN verification_requested_at DATETIME(6) NULL AFTER verification_status;

-- 지금까지의 PENDING은 신청이 아니라 가입 기본값이었다.
UPDATE companies
SET verification_status = 'NONE'
WHERE verification_status = 'PENDING';
