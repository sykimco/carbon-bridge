-- 동시성 대조군(A): UNIQUE 제약을 떼어 중복이 실제로 저장되는지 본다.
-- 외래키가 쓰는 인덱스를 먼저 만들어 두고 UNIQUE를 떼야 MySQL이 거부하지 않는다.
-- 벤치마크 전용 DB에서만 실행한다. 운영 마이그레이션은 건드리지 않는다.
ALTER TABLE trade_agreements ADD INDEX idx_bench_agreements_post (post_id);
ALTER TABLE trade_agreements DROP INDEX uk_agreements_post;

ALTER TABLE trade_agreements ADD INDEX idx_bench_agreements_negotiation (negotiation_id);
ALTER TABLE trade_agreements DROP INDEX uk_agreements_negotiation;

ALTER TABLE negotiation_consents ADD INDEX idx_bench_consents_room (negotiation_id);
ALTER TABLE negotiation_consents DROP INDEX uk_negotiation_consents_room_company;
