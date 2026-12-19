-- 조건 B·C: 원래 제약으로 되돌린다.
ALTER TABLE negotiation_consents
    ADD CONSTRAINT uk_negotiation_consents_room_company UNIQUE (negotiation_id, company_id);
ALTER TABLE negotiation_consents DROP INDEX idx_bench_consents_room;

ALTER TABLE trade_agreements
    ADD CONSTRAINT uk_agreements_negotiation UNIQUE (negotiation_id);
ALTER TABLE trade_agreements DROP INDEX idx_bench_agreements_negotiation;

ALTER TABLE trade_agreements
    ADD CONSTRAINT uk_agreements_post UNIQUE (post_id);
ALTER TABLE trade_agreements DROP INDEX idx_bench_agreements_post;
