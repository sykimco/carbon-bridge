AGENTS.md
적용 범위: 이 저장소 전체. Codex 등 코딩 에이전트는 작업 전에 이 문서와 실제 소스 코드를 읽는다.
이 문서는 현재 구현 상태와 목표 설계를 구분한다. 계획된 기능을 이미 구현된 것으로 가정하지 않는다.

1. 프로젝트 목적과 제품 경계
Carbon Bridge는 기업 간 탄소배출권 장외거래(OTC)를 위한 매물 탐색 → 1:1 협의 → 조건 제안 → 조건 합의 기록 플랫폼이다. 기업 사용자와 관리자 화면을 제공한다.

핵심 시연 시나리오:
1. 기업 A와 B가 서로 다른 계정으로 로그인한다.
2. A가 KAU 배출권 매수/매도 게시물을 등록한다.
3. B가 게시물을 보고 협의를 요청하며, A가 수락/거절한다.
4. 수락된 협의방에서 양측이 실시간 채팅하고 수량·단가를 제안한다.
5. 양측의 최신 유효 제안 조건이 일치하면 서버가 조건 합의를 기록한다.
6. 게시물 모집 상태, 관련 협의방, 합의 내역과 화면이 일관되게 갱신된다.
절대 혼동하지 말 것: 이 서비스의 합의는 플랫폼 내 거래 조건 합의 기록이며, 법적 계약 체결, 거래소/등록부를 통한 배출권 이전, 대금 결제, 규제 신고의 완료를 의미하지 않는다. 이러한 프로세스를 사용자가 명시적으로 요청하지 않았다면 구현하거나 완료되었다고 표현하지 않는다. 시세 차트의 데모 데이터 역시 실제 KRX 시세라고 주장하지 않는다.
범위와 우선순위
- P0 (핵심 MVP): 세션 로그인/회원가입, 기업 식별, 매물 CRUD, 협의 요청/수락/거절, 1:1 채팅과 DB 저장, 제안 이력, 조건 일치·합의 및 중복 방지, 합의 내역, 기존 React 화면 연동.
- P1 (완성도): 기업 프로필 수정, 관리자 조회/매물 숨김·복구, 공지 CRUD, 문의/답변, 대시보드, 알림, 실제 사업자등록정보 검증 API.
- P2 (명시 요청 시): 읽음 상태/안 읽은 수, 감사/이벤트 이력 강화, 인증 재심사 이력, 복잡한 통계, 합의 철회 신청, 거래 결과 자체 신고 등.
- 기본 제외: 기업 인증 신청 PDF(verification_documents) 외의 증빙서류 업로드·저장, 실제 배출권 보유량 인증, 실제 계약·결제·배출권 이전, 신고 자동화, 포인트/블록체인/AI 기능. 요구 없이 추가하지 않는다.
사업자등록정보의 상태/진위 검증은 신청자의 회사 대표 권한이나 배출권 보유를 증명하지 않는다. 화면·API에서 이 검증 범위를 구분한다.
2. 실행 전 반드시 확인할 실제 구조
- 모노레포 구조: frontend/(React + TypeScript + Vite), backend/(Spring Boot), docs/, 루트 compose.yaml.
- 백엔드: Java 21, Spring Boot 4.1.2(현재 backend/build.gradle 기준), Spring Data JPA, Spring Security, MySQL 8.4, Flyway, WebSocket/STOMP. Gradle Wrapper를 사용한다.
- 프론트엔드: React 18, TypeScript, Vite, React Router, CSS Modules. axios, @tanstack/react-query는 설치되어 있으나 서버 연결 여부는 실제 코드로 확인한다. Redux를 기본 도입하지 않는다.
- 현재 프론트 화면은 frontend/src/pages/에 있다. frontend/src/app/PrototypeContext.tsx는 Mock 데이터와 localStorage를 사용한다. AuthContext.tsx의 데모 역할 전환은 실제 인증이 아니다.
- 현재 공통 백엔드 패키지 시작점은 com.carbonbridge; global/security/SecurityConfig.java와 기본 엔트리포인트가 있다. 아직 존재하지 않는 API/엔티티가 있는 것처럼 작성하지 않는다.
- 현재 공통 Flyway 스키마: users, companies, company_managers. 새 도메인 테이블은 실제 기능 구현 시 마이그레이션으로 만든다.
- CONTRIBUTING.md 및 최신 파일이 우선이다. 문서와 실제 Git 브랜치/설정이 다르면 실제 저장소를 확인하고 충돌을 보고한다. 임의로 기본 브랜치를 바꾸지 않는다.
3. 에이전트 작업 원칙
1. 요청 범위를 이해하고 영향 파일·DB·API·테스트를 확인한 다음 최소 변경으로 구현한다. 확정되지 않은 핵심 업무 규칙을 임의로 창작하지 않는다.
2. 파일/클래스/엔드포인트/필드가 실제 존재하는지 확인한다. 추측으로 경로를 생성하거나 이름을 변경하지 않는다.
3. 한 번에 하나의 검증 가능한 기능 단위로 개발한다. DB → Entity/Repository → Service → Controller/DTO → 테스트 → 프론트 연동 순서를 기본으로 하되 작업에 맞게 조정한다.
4. 기존 CSS Modules, 페이지 구조, 라우팅, 사용자 흐름을 보존한다. 서버 연동을 이유로 UI를 통째로 재작성하지 않는다.
5. 확정된 API 계약과 DB 스키마가 있으면 이를 따른다. 바꿔야 한다면 호출부와 문서를 함께 변경하고 호환성 영향을 설명한다.
6. 새 라이브러리·아키텍처(DDD 전면 도입, 헥사고날, CQRS, 메시지 브로커, Redux 등)를 정당한 요구 없이 추가하지 않는다. 단순한 계층형 구조를 우선한다.
7. 비밀번호, 세션, 환경변수, SQL 이력, 권한 관련 코드는 특히 신중하게 수정한다. 보안 보호를 테스트 편의를 위해 전역 해제하지 않는다.
8. git push, PR/브랜치 변경, 대규모 리포맷, DB 볼륨 삭제, 비밀 파일 열람/출력 등 파괴적·외부 영향 작업은 별도 명시적 요청 없이 실행하지 않는다.
9. 구현 후 수정 파일, 핵심 설계 이유, 수행한 테스트/결과, 미구현·미확인 사항을 간결히 보고한다. 실행하지 않은 검증을 통과했다고 말하지 않는다.
4. 백엔드 아키텍처와 코딩 규칙
기본 패키지 예시(실제 요청에 필요한 것만 만든다):
backend/src/main/java/com/carbonbridge/
  global/                    # Security, 공통 예외/응답/설정
  auth/                      # 인증·세션
  user/                      # 계정
  company/                   # 기업·담당자
  listing/                   # 매수/매도 매물 (DB: trade_posts)
  negotiation/               # 협의방·제안
  chat/                      # 메시지·STOMP
  trade/                     # 조건 합의 내역
  admin/                     # 관리자 API
  support/                   # 공지·문의·FAQ
각 도메인은 필요 시 controller/, service/, repository/, entity/, dto/로 나눈다.
- Controller: HTTP 입력/출력, DTO 검증, 적절한 상태 코드. 업무 판단을 직접 하지 않는다.
- Service: 사용 사례 조정, 사용자·소유권 검증, 트랜잭션 경계, 다른 도메인 서비스 연계.
- Entity/도메인 메서드: 상태 불변식과 의미 있는 상태 전이를 구현한다. 외부에 무분별한 setter를 노출하지 않는다.
- Repository: Spring Data JPA를 기본 사용한다. 단순 로그인/CRUD를 이유 없이 별도 JDBC 접근과 JPA로 중복 구현하지 않는다. SQL 직접 접근이 필요하다면 근거를 명시한다.
- DTO: API의 요청/응답과 JPA Entity를 분리한다. Entity를 JSON에 그대로 노출하지 않는다. 서버에서 파생되는 사용자/기업 ID는 클라이언트 입력을 신뢰하지 않는다.
- @Valid 및 적절한 검증 어노테이션을 사용한다. 도메인 오류는 일관된 HTTP 코드로 변환한다. N+1/지연 로딩/트랜잭션 범위를 고려한다.
- 금액·단가는 부동소수 오차를 피하도록 Java BigDecimal과 MySQL DECIMAL을 우선한다. 수량·단위·소수 자릿수는 DB/DTO/프론트에서 동일하게 정한다.
- 문자열 기반 역할·상태값 대신 Java Enum 등을 사용하되, DB의 기존 값 및 API 직렬화 형태와 일치시킨다.
5. 인증 및 보안 — 필수 불변 조건
- Spring Security 서버 세션 인증을 사용한다. 인증의 최종 기준은 서버 SecurityContext/세션이며, React 상태나 localStorage가 아니다.
- 역할은 COMPANY 및 ADMIN; hasRole("ADMIN") 사용 시 ROLE_ADMIN 권한으로 매핑되도록 확인한다. 일반 회원가입으로 ADMIN을 생성하지 않는다.
- 로그인 사용자 조회는 JPA UserRepository + UserDetailsService를 기본으로 하되, 인증/비밀번호 검증은 Spring Security 책임이다.
- 비밀번호는 안전하게 해싱하고 기존 개발 시드의 {bcrypt} 형식과 DelegatingPasswordEncoder 호환성을 유지한다.
- 커스텀 JSON 로그인 API를 구현한다면 AuthenticationManager와 세션 SecurityContext 저장, 세션 고정 방지, 로그아웃/세션 무효화를 확인한다. formLogin 비활성화만으로 로그인 기능이 생기지 않는다.
- 세션 기반 변경 요청의 CSRF 보호를 유지하고, React에서 토큰 조회·전달 방식을 구현한다. CSRF를 전역 비활성화하지 않는다.
- 모든 리소스(매물, 기업, 협의방, 메시지, 합의, 문의)에 대해 서버에서 사용자·기업 소유권과 권한을 검증한다. 클라이언트에서 버튼을 숨기는 것은 접근 통제가 아니다.
- /api/admin/**는 ADMIN에게만 허용한다. STOMP의 CONNECT/SEND/SUBSCRIBE 권한은 HTTP API와 별도로 검증하고 협의방 당사자 외 접근을 막는다.
- 개발용 미리보기/테스트 인증 우회는 운영에서 사용하지 않는다. 민감정보와 비밀번호를 로그·응답에 노출하지 않는다.
6. 거래 도메인 규칙
6.1 기업 및 매물
- 현재 users는 로그인 계정, companies는 기업, company_managers는 연락 담당자 정보다. 기존 SQL의 관계를 먼저 확인한다. 다수 로그인 계정/기업을 임의로 가정하고 기존 관계를 바꾸지 않는다.
- 매물은 매수/매도 방향, 제목, KAU 대상 연도, 수량, 단가, 설명, 작성 기업, 모집 상태, 노출 상태 등을 관리한다. 실제 필드와 enum은 API/DB 설계 시 합의한다.
- 게시물 수정·삭제·모집 종료는 소유 기업만 수행할 수 있다. 숨김·모집 종료/합의 완료 매물의 조회·협의 가능 여부를 서버에서 검증한다.
- 하나의 매물에 여러 기업이 각각 1:1 협의 요청을 보낼 수 있다. 동일 기업의 중복 활성 협의 요청을 방지한다.
6.2 협의·제안·조건 합의
- 협의 요청자와 매물 소유 기업은 서로 달라야 한다. 상태 전이는 서버에서 제한한다: 예) PENDING → ACTIVE/REJECTED, ACTIVE → AGREED/CLOSED. 확정 상태 전이를 임의로 허용하지 않는다.
- 협의방 접근/메시지 발신/제안 제출은 해당 방에 참여하는 인증된 기업으로 제한한다. 수락 전/거절 후/종료 후 행동을 제한한다.
- 모든 제안은 제안한 기업, 수량, 단가, 시각, 협의방과 연결하여 이력으로 저장한다. 최신 제안의 판정 기준을 명시한다.
- 양측의 최신 유효 수량·단가 제안이 일치하면 하나의 조건 합의를 생성한다. 현재 프론트 데모는 자동 일치 로직을 갖고 있지만 실제 판정은 서버가 한다.
- 현 MVP는 게시물당 최종 조건 합의 최대 1건을 목표로 한다. 동일 게시물의 여러 협의방에서 동시에 합의 시도 시 이중 합의를 막아야 한다.
- 합의 기록 생성, 매물 모집 종료, 관련 협의방 상태 변경은 하나의 일관된 트랜잭션에서 처리한다. DB 고유 제약(예: 합의의 post_id UNIQUE)과 적절한 잠금/동시성 전략을 함께 사용한다. 유효하지 않은 중복 시도는 명확히 실패 처리한다.
- 성공적으로 커밋되기 전에 합의 완료 STOMP 이벤트를 보내지 않는다. 필요 시 AFTER_COMMIT 이벤트를 활용한다. 트랜잭션과 메시지 전파 실패 시 복구 전략을 고려하되 불필요한 인프라는 도입하지 않는다.
- 별도 요청이 없으면 거래 합의 철회·공식 계약·실제 이전 절차로 기능 범위를 확장하지 않는다.
6.3 실시간 채팅
- REST는 협의방/과거 메시지 조회에, WebSocket + STOMP는 실시간 채팅·상태 알림에 사용한다.
- 메시지는 서버에서 권한·상태·입력값을 검증하고 DB에 저장한다. localStorage나 메모리 배열이 진실의 원본이 아니다.
- 메시지 ID/타임스탬프는 서버가 결정한다. 재연결 시 REST로 누락된 메시지를 회복하고 중복 표시를 방지한다.
- STOMP 목적지 이름, 핸드셰이크/세션 인증, 구독 권한은 설계·문서화 후 일관되게 구현한다. 단순 /topic/rooms/{id} 공개 구독으로 민감한 기업 대화를 노출하지 않는다.
- 읽음 상태·알림 저장은 P1/P2 요구에 따라 추가한다. 실시간 송수신의 핵심 성공 조건과 분리한다.
7. 데이터베이스 및 Flyway
- 스키마 생성·변경의 단일 기준은 backend/src/main/resources/db/migration/의 Flyway다. JPA는 ddl-auto: validate로 유지하고 update/create로 스키마를 자동 변경하지 않는다.
- 현재 저장소 문서의 버전 규칙: VyyyyMMddHHmm__description.sql (12자리 날짜·시간). 현재 적용된 파일은 수정·이름 변경·삭제하지 않는다. 새 파일은 버전 충돌이 없고 기존 시드 이력보다 뒤에 오도록 정한다.
- 로컬 테스트 시드는 backend/src/main/resources/db/dev-seed/V202610301124__seed_test_accounts.sql이며 application-local.yml에서만 로드한다. 운영에서 개발용 계정을 만들지 않는다.
- DB 엔티티를 새로 추가하면 필요한 FK, 유니크 제약, 상태값, 인덱스를 사용 패턴에 맞게 설계한다. PK/UNIQUE로 이미 커버되는 인덱스를 중복 추가하지 않는다.
- 아직 없는 trade_posts, negotiation_rooms, negotiation_proposals, chat_messages, trade_agreements 등은 담당 기능 구현 시 순서대로 추가한다. 테이블 19개를 선제 생성하지 않는다.
- 기업 인증 신청 PDF 외의 서류 저장은 현재 범위 밖이다. company_verifications, chat_read_states, withdrawal_requests, trade_outcome_reports, trade_events, admin_action_logs, faq_items도 요구가 분명할 때 추가한다.
- 기존 데이터가 있는 로컬 DB를 무단 초기화하지 않는다. docker compose down -v, 마이그레이션 히스토리 강제 조작, 데이터 파괴는 명시적 확인 없이는 금지한다.
- 실제 스키마가 바뀌면 docs/database/에 설계 의도·제약·관계를 기록한다.
8. REST API 계약
- API 기본 경로: /api. REST/JSON, DTO, 입력 검증, 적절한 상태 코드. 관리 기능은 /api/admin/** 아래에 둔다.
- REST 경로는 제안이지 확정 계약이 아니다. 기존 CONTRIBUTING.md의 /api/listings 패턴을 우선 확인하고, 기능별 API 명세에 최종 경로/응답 형태를 기록한다. 단순히 DB 테이블명이 trade_posts라고 /api/trade-posts로 강제 변경하지 않는다.
- 구현 영역: auth, companies, listings, negotiations, messages, agreements/trades, admin, support.
- docs/api/에 기능별로 HTTP 메서드·URL·권한·요청 DTO·성공 응답·오류 코드·상태 전이·예시를 기록한다. UI에서 호출되는 값과 DTO 필드명이 맞는지 확인한다.
- 401(미인증), 403(권한 없음), 404(리소스 없음), 409(상태 충돌/중복) 등을 구분한다. 민감한 정보 존재 여부를 외부 사용자에게 불필요하게 노출하지 않는다.
- 중요 업무 규칙을 GET 부작용이나 클라이언트의 단독 계산으로 구현하지 않는다. 협의 수락/거절과 합의는 명시적인 상태 전이 API로 구현한다.
9. 프론트엔드 연동 원칙
- 페이지의 기존 UI/라우트는 유지하고 도메인 단위로 Mock → 실제 API를 치환한다. 모든 Mock을 한 번에 제거하지 않는다.
- frontend/src/api/: 공통 Axios 인스턴스, 세션 쿠키/CSRF, 공통 오류 처리.
- frontend/src/features/: 도메인별 API 함수, TanStack Query 훅, 타입·캐시 키.
- frontend/src/app/: Router/Provider 등 앱 구성. QueryClientProvider는 API 연동 시 설정한다.
- 서버 상태(매물, 기업, 협의, 메시지, 합의)는 TanStack Query를 기준으로 관리한다. Axios는 HTTP 전송을 담당한다. 로컬 화면 상태(모달, 입력)는 useState/필요 시 useReducer를 쓴다.
- 같은 서버 데이터를 TanStack Query와 Redux/Context/localStorage에 이중 저장하지 않는다. Redux Toolkit은 실제로 복잡한 전역 클라이언트 상태 문제가 생기기 전에는 도입하지 않는다.
- 로그인 상태는 /api/auth/me 등 서버 확인 결과로 복원한다. 데모 previewRole 또는 데모 회사 전환으로 실제 인증/인가를 대신하지 않는다.
- 기존 PrototypeContext 메서드(createListing, requestNegotiation, sendMessage, sendProposal 등)는 실제 연동으로 치환할 대상이며, 검증되지 않은 서버 구현으로 오인하지 않는다.
- 실시간 이벤트를 수신하면 해당 TanStack Query 캐시를 갱신/무효화하고, 재연결·중복·순서 이슈를 다룬다.
- 로딩, 실패, 빈 목록, 인증 만료, 권한 오류, 폼 재전송 방지를 화면에 반영한다.
- 기업 인증 서류 업로드를 사용하지 않기로 했으므로 별도 지시 없이는 업로드 UI/API를 추가하지 않는다.
- 기존 가격 차트의 예제 데이터는 명확히 시연용이라고 표시한다.
10. 검증과 완료 조건
가능한 범위에서 수정한 영역에 대한 테스트를 만들고 수행한다. 환경 제약으로 실행할 수 없으면 그 사실을 그대로 보고한다.
기본 명령
# 루트: 로컬 MySQL+백엔드 (개발 전용 .env 준비 후)
docker compose config
docker compose up -d --build
docker compose ps

# 프론트엔드
cd frontend
npm ci
npm run build
# 기존 Prettier 설정이 준비된 환경에서만 포맷 검사 결과를 확인
npm run format:check

# 백엔드: Windows PowerShell
cd backend
.\gradlew.bat test

# 백엔드: macOS/Linux
cd backend
./gradlew test
- 백엔드 로컬 실행과 테스트에는 Docker DB, 올바른 DB 접속 환경변수 및 local 프로필/시드 해시가 필요할 수 있다. CONTRIBUTING.md를 확인한다.
- 관련 없는 전체 파일 포맷 변경은 하지 않는다. 현재 Prettier 파일의 Git 추적 여부는 요청 없이 수정하지 않는다.
- 권한·상태 전이·트랜잭션 테스트를 특히 우선한다. 최소 케이스:
  - 기업 A/B 별도 인증과 로그인 세션 복원, ADMIN 경로 차단
  - 다른 기업 매물 수정/협의방 조회/메시지 발신·구독 거부
  - 동일 매물 중복 협의 및 무효 상태 전이 거부
  - 채팅 메시지 DB 저장 후 재조회 가능
  - 양측 동일 제안에 대해서만 합의 생성
  - 동일 매물 동시 합의 경쟁에서도 합의 최대 1건 유지
  - 합의 시 관련 DB 상태 일관성 및 커밋 후 실시간 알림
  - 신규 DB에 Flyway 순서대로 적용 가능
11. 브랜치·커밋 및 결과 보고
- 실제 저장소에는 master와 develop이 있다. 새로운 작업은 원칙적으로 최신 develop에서 feature/<short-description> 분기로 진행하고 develop 대상 PR로 합친다. 문서에 남아 있는 main 언급과 실제 브랜치가 충돌할 수 있으므로 실제 Git 상태를 우선 확인한다.
- Conventional Commit 형식에 따라 영어 커밋 메시지를 사용한다 (feat:, fix:, refactor:, test:, docs:, chore: 등). 사용자가 별도로 요청하지 않으면 임의 커밋/푸시하지 않는다.
- 끝나면 다음을 보고한다: 무엇을 구현했는가 / 어떤 파일을 바꿨는가 / API·DB 변경은 무엇인가 / 어떤 테스트를 실행했고 결과가 어떠했는가 / 남은 위험과 다음 작업은 무엇인가.
12. 요구가 모호할 때의 판단 기준
- 먼저 실제 코드, README.md, CONTRIBUTING.md, docs/api/, docs/database/ 및 관련 마이그레이션을 확인한다.
- 제품 범위와 데이터 무결성·보안에 영향을 주는 불명확한 사항은 가정을 명시하고 중요한 설계 선택을 사용자에게 확인한다. 단순 구현 세부사항은 현재 아키텍처와 MVP 우선순위를 따르는 보수적인 기본값을 사용한다.
- 핵심 흐름의 안전성과 재현성 > 기능 수 > 과도한 추상화를 우선한다.