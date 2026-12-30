# 데이터베이스 문서

Carbon Bridge는 MySQL 8.4와 Flyway를 사용합니다. [Flyway 마이그레이션](../../backend/src/main/resources/db/migration/)이 스키마의 기준이고, JPA는 `ddl-auto: validate`로 실제 스키마를 검사합니다. `local` 프로필은 [개발용 시드](../../backend/src/main/resources/db/dev-seed/)도 적용합니다.

## 주요 테이블

| 영역 | 테이블 | 저장 내용과 관계 |
| --- | --- | --- |
| 인증·기업 | `users`, `companies`, `company_managers` | 로그인 계정과 기업, 기업의 거래 담당자. 계정의 로그인 ID와 기업의 사업자등록번호는 각각 고유합니다. |
| 인증 서류 | `verification_documents` | 기업 인증을 신청할 때 올린 PDF. 기업마다 한 건이며 심사가 끝나면 삭제합니다. |
| 매물 | `trade_posts` | 등록 기업, 매수·매도 구분, 수량·단가, 모집·노출 상태. 논리 삭제는 `deleted_at`에 기록합니다. |
| 협의·채팅 | `negotiation_rooms`, `chat_messages` | 매물을 기준으로 요청 기업과 수신 기업의 협의방을 만들고 채팅을 저장합니다. 같은 매물과 요청 기업의 협의방은 한 개입니다. |
| 제안·동의 | `negotiation_proposals`, `negotiation_consents` | 제안을 이력으로 보존합니다. 방마다 기업별 동의 한 건을 유지하며, 동의에는 자기 제안과 상대 제안 ID를 모두 기록합니다. |
| 합의 | `trade_agreements` | 양측이 합의한 수량·단가·시각을 저장합니다. 매물 ID와 협의방 ID에 각각 고유 제약이 있습니다. |
| 알림·고객지원 | `notifications`, `notices`, `inquiries`, `inquiry_replies` | 알림과 읽음 시각, 공지, 문의 및 답변을 보존합니다. |
| 신고·AI | `reports`, `company_sanctions`, `report_ai_analyses`, `report_ai_analysis_labels` | 신고와 제재 결정 이력, 신고별 AI 처리 상태, 유형별 결과를 저장합니다. |

`reports.target_message_id`는 신고 대상 채팅 메시지의 선택적 외래 키입니다. `report_ai_analyses.ollama_result`는 Ollama의 판정과 검증된 근거 메시지 ID를 저장합니다.

`moderation_violation_points.report_id`는 점수를 부과한 신고입니다. 이의제기에서 원래 신고와 근거 메시지를 찾을 때 씁니다. 이 컬럼이 생기기 전에 부과한 점수는 비어 있습니다.

`reports.ai_decision_canceled_at`은 관리자가 AI 판정을 취소한 시각입니다. 취소하면 신고는 `REVIEWING`으로 돌아가고 부과한 점수와 이용 제한도 함께 취소됩니다.

`moderation_appeals.restriction_id`는 제재를 참조하는 외래 키이며, 고유 제약으로 제재당 이의제기 한 건만 저장합니다. 재심을 마치면 재심 결정, 사유, 처리 관리자, 처리 시각을 함께 저장합니다.

판정 취소 시 위반 점수 기록에 `voided_at`을 남기고, 취소된 점수로 제한 기준을 충족했던 활성 제재를 최초 결정 시점의 유효 점수로 다시 계산합니다. 해제된 제재는 `revoked_at`에 기록합니다.

판정 변경 시 같은 위반 기록의 유형과 점수를 정정합니다. `moderation_appeals.change_audit`에는 변경 전후 유형, 점수, 대상 제재의 기간과 해제 시각을 저장합니다.

## 합의 트랜잭션

동의 처리에서 매물, 협의방 순으로 잠급니다. 다음으로 양측의 최신 제안과 요청에 담긴 제안 ID를 검증하고, 두 기업의 동의 행은 잠금 읽기로 조회합니다. 양측 동의가 확인되면 합의 행을 만들고 매물은 `CLOSED`, 합의한 방은 `AGREED`, 같은 매물의 나머지 협의방은 `CLOSED`로 바꿉니다. 이 변경들은 하나의 트랜잭션에서 처리합니다. [합의 서비스](../../backend/src/main/java/com/carbonbridge/negotiation/service/ConsentService.java)

`trade_agreements.post_id`의 고유 제약은 매물별 중복 합의를 막고, `negotiation_consents(negotiation_id, company_id)`의 고유 제약은 같은 협의방에서 한 기업의 동의 행이 중복 저장되는 것을 막습니다. [합의 마이그레이션](../../backend/src/main/resources/db/migration/V202612021124__create_negotiation_proposals_and_trade_agreements.sql) · [동의 마이그레이션](../../backend/src/main/resources/db/migration/V202612021200__create_negotiation_consents.sql)

## 검증 환경

로컬 개발, 벤치마크, CI는 별도 DB를 사용합니다. 로컬 벤치마크 MySQL에는 관리자 조회용 `carbon_bridge_bench`와 동시성 실험용 `carbon_bridge_concurrency_bench`가 있고, GitHub Actions는 자체 MySQL 서비스의 `carbon_bridge_ci_test`를 사용합니다. [벤치마크 실행과 실험 증거](../../benchmarks/README.md)
