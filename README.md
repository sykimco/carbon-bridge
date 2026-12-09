# Carbon Bridge

Carbon Bridge는 기업 간 탄소배출권 장외거래를 위한 플랫폼입니다. 기업 사용자가 매물을 등록하고 다른 기업과 1:1로 협의한 뒤, 수량과 단가에 대한 조건 합의 기록을 남길 수 있습니다. 관리자에게는 게시물, 문의, 공지, 기업, 신고를 관리하는 화면을 제공합니다.

> 플랫폼 내 조건 합의는 실제 계약 체결, 대금 결제, 배출권 이전 또는 규제 신고의 완료를 의미하지 않습니다.

## 서비스 흐름

1. 기업 계정으로 회원가입하고 로그인합니다.
2. 매수·매도 매물을 등록하거나 거래 마켓에서 다른 기업의 매물을 찾습니다.
3. 매물에 협의를 요청하고, 매물 작성 기업이 요청을 수락하거나 거절합니다.
4. 수락된 협의방에서 양측이 채팅하고 수량·단가를 제안합니다.
5. 양측이 일치하는 조건에 동의하면 서버가 합의 내역을 기록하고 해당 매물의 모집을 종료합니다.
6. 참여 기업은 거래 내역에서 합의 조건을 다시 확인할 수 있습니다.

## 현재 구현 범위

| 영역 | 구현된 기능 |
| --- | --- |
| 계정·기업 | 기업 회원가입, 세션 로그인·로그아웃, 로그인 상태 복원, 내 기업 정보 조회 |
| 거래 마켓 | 매물 목록·상세 조회, 매물 등록·수정·삭제, 내 매물 관리 |
| 협의 | 매물별 다수 기업의 개별 협의 요청, 수락·거절·요청 취소, 협의방 목록 |
| 채팅·제안 | 협의방 참여자 간 실시간 채팅과 DB 저장, 수량·단가 제안 이력, 조건 동의 |
| 조건 합의 | 서버에서 양측 조건·동의 확인, 매물당 최종 합의 중복 방지, 매물과 협의방 상태 갱신, 합의 내역 조회 |
| 알림 | 협의 요청·수락, 메시지, 제안, 동의, 합의 등 알림의 저장·실시간 전달·읽음 처리 |
| 고객지원 | 문의 작성·조회, 관리자 답변, 공지사항 조회 |
| 관리자 | 매물·기업 조회, 공지 작성·수정·삭제, 문의 답변, 협의방 신고 접수·검토·처리 결과 기록 |

### 현재 제한과 남은 작업

- 신고 처리 화면에서 계정정지 결과를 기록할 수 있지만, 기업 계정의 실제 정지 및 제재 이력 저장은 아직 연결되지 않았습니다. 영구 이용제한과 재가입 차단도 구현되지 않았습니다.
- 관리자 기업 화면은 기업과 활동 건수를 조회합니다. 계정 상태를 변경하는 운영 기능은 아직 구현되지 않았습니다.
- 대시보드 일부에는 시연용 데이터가 남아 있습니다. 시세 차트의 값은 실제 KRX 시세가 아닙니다.
- 사업자등록정보를 외부 API로 검증하는 기능은 아직 연결되지 않았습니다.
- 실제 계약, 결제, 배출권 이전, 규제 신고는 서비스 범위에 포함되지 않습니다.

## 기술 구성

| 구성 | 기술 |
| --- | --- |
| 프론트엔드 | React 18, TypeScript, Vite, React Router, TanStack Query, Axios, CSS Modules |
| 백엔드 | Java 21, Spring Boot 4.1.2, Spring Security 세션 인증·CSRF, Spring Data JPA, WebSocket/STOMP |
| 데이터베이스 | MySQL 8.4, Flyway 마이그레이션 |
| 로컬 실행 | Docker Compose로 MySQL·백엔드 실행, Vite로 프론트엔드 실행 |

서버 데이터는 TanStack Query로 조회하고, 실시간 이벤트는 WebSocket/STOMP로 전달합니다. 인증과 리소스 접근 권한은 서버 세션과 백엔드에서 확인합니다.

## 로컬 실행

Node.js 22.x, Java 21, Docker Desktop을 준비합니다. 프로젝트 루트에서 `.env.example`을 `.env`로 복사하고 DB 설정과 개발용 계정의 `DEV_SEED_PASSWORD_HASH`를 확인합니다. `.env`는 Git에 올리지 않습니다.

```powershell
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps
```

별도 터미널에서 프론트엔드를 실행합니다.

```powershell
Set-Location frontend
npm ci
npm run dev
```

- 프론트엔드: `http://127.0.0.1:5173`
- 백엔드: `http://127.0.0.1:8080`
- 로컬 MySQL: `127.0.0.1:3307` (포트는 `.env`의 `DB_HOST_PORT`로 변경 가능)

Vite는 `/api`와 `/ws` 요청을 백엔드로 프록시합니다. Docker 백엔드는 `local` 프로필에서 Flyway 마이그레이션과 개발용 시드를 적용합니다. 로컬 실행과 테스트의 환경변수 설정은 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

## 프로젝트 구조

```text
frontend/                           React 사용자·관리자 화면
  src/pages/                        페이지와 화면 구성
  src/features/                     도메인별 API·TanStack Query
backend/                            Spring Boot API와 비즈니스 로직
  src/main/java/com/carbonbridge/   인증·기업·매물·협의·채팅·합의·알림·고객지원·신고·관리자
  src/main/resources/db/migration/  Flyway 스키마
  src/main/resources/db/dev-seed/   local 프로필 전용 개발 데이터
docs/api/                           API 문서 위치
docs/database/                      DB 문서 위치
compose.yaml                        MySQL·백엔드 로컬 구성
```

AI 신고 분류 실험은 별도 프로젝트인 [ai-review/README.md](ai-review/README.md)에 기록합니다.

## 검증

```powershell
Set-Location frontend
npm run build
```

```powershell
Set-Location backend
.\gradlew.bat test
```

백엔드 테스트는 Docker MySQL과 로컬 프로필 환경변수가 필요할 수 있습니다. 프론트엔드 라이브러리 고지는 [THIRD_PARTY_NOTICES.md](frontend/THIRD_PARTY_NOTICES.md)에 있습니다.
