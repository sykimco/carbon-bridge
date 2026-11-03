# Contributing Guide

Carbon Bridge 프로젝트의 개발 환경과 협업 규칙을 정리합니다.

## Development Environment

- Node.js 22.x
- npm 10.x
- Java 21
- Spring Boot 4.1.2 (`backend/build.gradle` 기준)
- Gradle (Gradle Wrapper 사용)
- MySQL 8.4
- Docker / Docker Compose

패치 버전까지 완전히 같을 필요는 없지만, 팀에서 지정한 주요 버전을 기준으로 개발합니다.

## Project Setup

### Frontend

```bash
cd frontend
npm ci
npm run dev
```

사용 가능한 명령어:

```bash
npm run dev
npm run format
npm run format:check
npm run build
npm run preview
```

변경사항을 PR로 올리기 전에 다음 명령이 모두 성공해야 합니다.

```bash
npm run format:check
npm run build
```

코드 포맷팅은 Prettier를 따릅니다. 현재 `.prettierrc.json`과 `.prettierignore`는 Git에서 제외되어 있으므로 로컬 설정을 만들 때 `singleQuote: true`, `trailingComma: "all"`, `printWidth: 100`, `tabWidth: 2`, `semi: true`로 맞춥니다. `format:check`는 반드시 실행합니다.

### Backend

아래 `bootRun`은 백엔드를 IDE/로컬에서 실행할 때 사용합니다. 먼저 프로젝트 루트에서 `docker compose up -d db`로 DB만 실행하고, IDE 실행 환경 변수에 `DB_URL=jdbc:mysql://127.0.0.1:3307/carbon_bridge`, DB 계정, `SPRING_PROFILES_ACTIVE=local`, `DEV_SEED_PASSWORD_HASH`를 설정하세요. 해시 값은 로컬 `.env`의 값을 사용합니다. Docker에서 백엔드까지 실행한다면 `bootRun`을 동시에 실행하지 않습니다(둘 다 8080 포트를 사용합니다).

Windows:

```powershell
cd backend
.\gradlew.bat bootRun
```

macOS 또는 Linux:

```bash
cd backend
./gradlew bootRun
```

테스트도 `bootRun`과 같은 MySQL 접속 환경 변수와 `local` 프로필이 필요합니다. 이 PC에 다른 프로젝트의 `DB_URL`이 이미 설정돼 있으면 Spring Boot가 그 값을 우선 사용하므로, 테스트 전 `DB_URL`이 `jdbc:mysql://127.0.0.1:3307/carbon_bridge`인지 확인하세요. 테스트는 실행 중인 Docker DB에 접속합니다.

테스트:

```bash
# Windows
.\gradlew.bat test

# macOS / Linux
./gradlew test
```

Spring Boot 설정은 프로젝트에 포함된 Gradle 및 환경변수 설정을 따릅니다.

## Database Setup

### Docker로 시작하기

Docker Desktop을 설치·실행한 뒤 Linux 엔진이 실행 중인지 확인합니다. 프로젝트 루트에서 다음 명령을 실행합니다. Docker Compose에는 MySQL과 백엔드만 포함되며, 프론트엔드는 Docker에서 실행하지 않습니다.

```powershell
Copy-Item .env.example .env
# .env에서 DB 비밀번호와 DEV_SEED_PASSWORD_HASH를 설정한 다음 실행
docker compose up -d --build
docker compose ps
```

`.env`는 각자 PC에서 사용하는 로컬 설정이며 Git에 올리지 않습니다. 기본값은 DB 이름 `carbon_bridge`, 사용자 `carbonbridge`, 호스트 포트 `3307`입니다. 비밀번호와 `DEV_SEED_PASSWORD_HASH`는 `.env`에서 각자 설정하세요. DB 관련 값은 같은 이름의 PowerShell/Windows 환경 변수가 있으면 `.env`보다 우선합니다. 계정이 예상과 다르면 `Get-ChildItem Env:DB_* | Select-Object Name`으로 설정된 변수 이름을 확인합니다. 이 명령은 비밀번호 값을 출력하지 않습니다. 시드 해시는 Compose의 `env_file`을 통해 `.env`에서만 백엔드에 전달합니다.

Docker 백엔드는 `local` 프로필로 실행되어 기본 마이그레이션과 `db/dev-seed`를 적용합니다. 실행 전에 `.env`의 `DEV_SEED_PASSWORD_HASH`에 각자 정한 개발용 비밀번호의 `{bcrypt}` 해시를 넣으세요. `.env.example`에는 실제 해시를 넣지 않습니다. 이 계정들은 개발용 데이터일 뿐, 현재 백엔드 로그인 API는 아직 구현되지 않았습니다. 운영 환경에서는 `local` 프로필을 사용하지 않습니다.

Compose는 MySQL 8.4 이미지를 내려받고 `backend/Dockerfile`로 백엔드를 빌드합니다. 팀원의 PC에 기존 DB 데이터까지 복사되지는 않습니다. DB 구조는 Git에 공유한 Flyway 마이그레이션으로 생성합니다.

### 접속 및 확인

- 프론트엔드: 별도 터미널에서 `cd frontend`, `npm ci`, `npm run dev` 실행 (`http://127.0.0.1:5173`)
- 백엔드: `http://localhost:8080`
- PC의 DB 클라이언트: `127.0.0.1:3307`, 데이터베이스 `carbon_bridge`, `.env`에 설정한 사용자와 비밀번호
- 백엔드 컨테이너에서 DB 접속: `db:3306` (컨테이너 내부 포트)

컨테이너 안에서 DB를 확인하려면 다음을 실행합니다.

```powershell
docker compose exec db sh
```

열린 셸에서 컨테이너 설정값으로 MySQL에 접속합니다. 비밀번호를 화면에 표시하지 않습니다.

```sh
MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"
```

```sql
SHOW TABLES;
EXIT;
```

마이그레이션이 적용되면 `users`, `companies`, `company_managers`, `flyway_schema_history`가 보입니다. 컨테이너 셸에서는 `exit`로 나옵니다.

### 자주 쓰는 Docker 명령

프로젝트 루트에서 실행합니다.

```powershell
docker compose ps                 # 실행 상태
docker compose logs -f backend    # 백엔드 로그 (Ctrl+C로 로그 보기 종료)
docker compose logs -f db         # DB 로그
docker compose up -d --build      # 변경한 백엔드 다시 빌드·실행
docker compose stop               # 일시 중지
docker compose start              # 다시 시작
docker compose down               # 컨테이너 종료·제거, DB 볼륨은 유지
```

**`docker compose down -v`는 DB 데이터가 담긴 볼륨까지 삭제**하므로 데이터 초기화가 필요한 경우에만 사용합니다. `.env`의 DB 사용자·비밀번호를 바꿔도 이미 생성된 MySQL 볼륨의 계정은 자동 변경되지 않습니다.

`dockerDesktopLinuxEngine` 연결 오류가 나면 Docker Desktop 실행 상태를 확인합니다. 호스트 포트 `3307`이 이미 사용 중이면 `.env`의 `DB_HOST_PORT`를 빈 포트로 변경합니다. 백엔드를 IDE에서 직접 실행할 경우에는 Docker 백엔드 대신 DB만 실행하고, IDE의 `DB_URL`을 `jdbc:mysql://127.0.0.1:3307/carbon_bridge`로 설정합니다. 이때 IDE의 `DB_USERNAME`과 `DB_PASSWORD`도 Docker DB를 처음 생성할 때 사용한 값과 일치해야 합니다.

## Frontend Directory Convention

프론트엔드는 React + TypeScript를 사용합니다.

```text
src/
├─ app/          # 앱 설정, Router 및 Provider
├─ api/          # 백엔드 연동 시 공통 Axios 설정
├─ pages/        # URL 단위 페이지
├─ features/     # 도메인별 API 및 기능 로직
├─ components/   # 공통 UI 및 레이아웃
├─ shared/       # 공통 타입, 상수 및 유틸리티
├─ styles/       # 전역 스타일
└─ main.tsx
```

### app

애플리케이션 전체 설정을 관리합니다.

예:

- `App.tsx`
- `router.tsx`
- `queryClient.ts`
- 인증 및 전역 Provider

### pages

URL에 대응하는 페이지 컴포넌트를 관리합니다.

예:

```text
pages/dashboard/DashboardPage.tsx
pages/market/MarketPage.tsx
pages/negotiations/NegotiationsPage.tsx
pages/admin/AdminPage.tsx
```

특정 페이지에서만 사용하는 컴포넌트는 해당 페이지 폴더에 둡니다.

### features

백엔드 연동 시 도메인별 API 요청, TanStack Query Hook 및 기능 관련 로직을 관리합니다.

예:

```text
features/
├─ auth/
├─ listings/
├─ negotiations/
├─ chat/
└─ trades/
```

기능이 복잡해지면 필요한 하위 폴더를 추가합니다.

### components

여러 페이지에서 재사용하는 UI 컴포넌트와 레이아웃을 관리합니다.

예:

- Button
- Input
- Modal
- Sidebar
- AppShell
- AdminLayout

### shared

여러 도메인에서 공통으로 사용하는 타입, 상수 및 유틸리티를 관리합니다.

특정 도메인에 종속된 코드를 무조건 `shared/`에 넣지 않습니다.

### State Management

현재 프론트엔드는 Mock 데이터와 `localStorage`를 사용하는 프로토타입입니다. Axios와 TanStack Query는 의존성으로 설치됐지만 아직 API 호출이나 Provider에 연결되지 않았습니다. 백엔드 API 연동 작업을 시작할 때 둘을 함께 사용합니다.

- Axios는 HTTP 요청, 공통 base URL, 쿠키 전송 및 오류 처리에 사용합니다. 공통 인스턴스는 `src/api/`에 둡니다.
- TanStack Query는 Axios로 가져온 서버 데이터의 조회·캐시·로딩·오류 상태와 변경 후 재조회에 사용합니다. 도메인별 Hook은 `src/features/`에 둡니다.
- 컴포넌트 내부 상태는 `useState`를 우선 사용합니다.
- Redux Toolkit은 기본으로 사용하지 않습니다.
- 채팅을 구현할 때 WebSocket 통신에는 STOMP 클라이언트를 사용할 계획입니다. 현재는 미구현입니다.
- API 연동 후 서버 데이터는 가능한 한 TanStack Query 캐시를 통해 일관되게 관리합니다.

## Backend Package Convention

백엔드는 도메인별 패키지 구조와 계층형 아키텍처를 사용합니다.

```text
com.carbonbridge/
├─ global/
├─ auth/
├─ user/
├─ company/
├─ listing/
├─ negotiation/
├─ chat/
├─ trade/
├─ support/
└─ admin/
```

각 도메인에는 필요한 경우 다음 패키지를 추가합니다.

```text
negotiation/
├─ controller/
├─ service/
├─ repository/
├─ entity/
└─ dto/
```

사용하지 않는 빈 패키지는 미리 만들지 않습니다.

### Layer Convention

Controller
- HTTP 요청과 응답을 처리합니다.
- 요청 DTO 검증을 수행합니다.
- 비즈니스 로직을 직접 구현하지 않습니다.

Service
- 비즈니스 작업 흐름을 조정합니다.
- 트랜잭션을 관리합니다.
- Repository와 도메인 객체를 사용해 기능을 수행합니다.

Repository
- Spring Data JPA를 사용합니다.
- 엔티티 조회 및 저장을 담당합니다.

Entity
- 데이터와 해당 객체의 업무 규칙을 관리합니다.
- 상태 변경은 가능한 한 의미 있는 메서드로 구현합니다.
- 무분별한 Setter 사용을 지양합니다.

DTO
- API 요청과 응답에 필요한 데이터를 정의합니다.
- JPA Entity를 API 응답으로 직접 반환하지 않습니다.

## Database Migration

데이터베이스 스키마 변경은 Flyway 마이그레이션으로 관리합니다.

경로:

```text
backend/src/main/resources/db/migration/
```

파일명: 분 단위까지 포함한 12자리 버전을 사용합니다.

```text
VyyyyMMddHHmm__description.sql
```

예:

```text
V202610311200__create_listings.sql
V202610311210__create_negotiations.sql
V202610311220__create_messages.sql
```

- 마이그레이션 버전은 중복되지 않도록 관리합니다.
- 이미 다른 환경에서 실행된 마이그레이션 파일은 수정하지 않습니다.
- 개발용 시드는 `db/dev-seed/V202610301124__seed_test_accounts.sql`입니다. `local` 프로필은 기본 마이그레이션과 개발용 시드를 함께 검증합니다.
- 이전 14자리 시드 파일을 이미 실행한 로컬 DB는 [DB 문서](docs/database/README.md)의 일회성 이력 정리 방법을 적용합니다.
- 스키마 변경이 필요하면 새로운 마이그레이션 파일을 추가합니다.
- 테이블 및 컬럼 이름에는 `snake_case`를 사용합니다.
- DB 스키마는 Flyway가 관리하고 JPA는 `ddl-auto: validate`를 사용합니다.
- DB 구조가 변경되면 테이블 정의서도 함께 수정합니다.

## API Convention

API 기본 경로는 `/api`를 사용합니다.

예:

```text
GET    /api/listings
GET    /api/listings/{id}
POST   /api/listings
PATCH  /api/listings/{id}
DELETE /api/listings/{id}
```

- REST API 요청 및 응답에는 JSON을 사용합니다.
- 요청과 응답은 DTO를 사용합니다.
- HTTP 상태 코드를 요청 결과에 맞게 반환합니다.
- API 경로나 응답 형식이 변경되면 API 명세서도 수정합니다.
- 인증 및 접근 권한은 서버에서 검증합니다.

## Authentication Convention

Spring Security 기반 세션 인증을 사용합니다.

- 사용자 역할은 `COMPANY`와 `ADMIN`으로 구분합니다.
- 관리자 계정은 일반 회원가입으로 생성하지 않습니다.
- 관리자 API는 `ADMIN` 권한을 요구합니다.
- 기업별 데이터 접근 권한을 서버에서 검증합니다.
- 세션 인증에 필요한 CSRF 보호를 유지합니다.
- 개발용 인증 우회 기능은 운영 환경에 포함하지 않습니다.

## Branch Convention

팀의 목표 브랜치 구조는 다음과 같습니다.

```text
main                  검증된 통합 버전
└─ develop            기능 통합과 충돌·연동 검증
   ├─ feature/auth
   ├─ feature/listings
   └─ feature/negotiation-chat
```

현재 원격 기본 브랜치는 아직 `master`입니다. 저장소 관리자가 `master`를 `main`으로 전환하고 GitHub 기본 브랜치를 변경한 뒤 `develop`을 생성·공유해야 아래 절차를 사용합니다. 전환 전에는 존재하지 않는 `main`이나 `develop`에서 브랜치를 만들지 않습니다. 로컬 DB 볼륨과 `.env` 파일은 Git으로 공유되지 않습니다.

- 기능 브랜치는 최신 `develop`에서 만듭니다. `main`과 `develop`에 직접 기능 작업을 커밋하지 않습니다.
- 기능을 마치면 `develop`으로 Pull Request를 보냅니다. 충돌은 기능 브랜치에서 해결하고 리뷰·테스트 후 병합합니다.
- `develop`에서 인증·기업·매물·협의·채팅의 연동과 빌드·테스트를 확인합니다.
- 통합 검증이 끝나면 `develop`에서 `main`으로 Pull Request를 보내 병합합니다. 기능 브랜치를 `main`에 직접 병합하지 않습니다.
- `main`에서 긴급 수정이 발생하면 수정 내용을 `develop`에도 반영해 두 브랜치가 벌어지지 않도록 합니다.

협의·채팅 작업을 병렬로 시작하기 전에는 인증·기업·매물 담당자와 `userId`, `companyId`, `listingId`의 타입, 매물 소유 기업 식별 방법, 협의 참여자와 접근 권한, REST API 경로·DTO, WebSocket 연결 시 인증 방식을 문서로 합의합니다. 현재 프론트엔드의 협의·채팅은 `PrototypeContext`의 Mock 데이터와 `localStorage`로만 동작합니다.

브랜치 형식:

```text
feature/<short-description>
fix/<short-description>
refactor/<short-description>
docs/<short-description>
chore/<short-description>
```

예:

```text
feature/listing-create
feature/negotiation-chat
feature/company-verification
fix/login-validation
refactor/negotiation-service
docs/update-contributing-guide
chore/docker-setup
```

브랜치 전환이 완료된 뒤 기능 브랜치를 만들 때:

```bash
git switch develop
git pull origin develop
git switch -c feature/negotiation-chat
```

작업 후 `git push -u origin feature/negotiation-chat`으로 공유하고 `develop`을 대상으로 Pull Request를 만듭니다.

## Commit Convention

커밋 메시지는 영어로 작성합니다.

형식:

```text
<type>: <description>
```

사용하는 타입:

- `feat`: 새로운 기능
- `fix`: 버그 수정
- `refactor`: 기능 변경 없는 구조 개선
- `style`: 코드 포맷 또는 스타일 변경
- `docs`: 문서 변경
- `test`: 테스트 추가 또는 수정
- `chore`: 환경 설정, 의존성 및 기타 작업

예:

```text
feat: implement listing creation API
feat: add STOMP chat messaging
fix: prevent duplicate trade agreements
refactor: separate negotiation validation logic
docs: update database migration guide
test: add negotiation service tests
chore: configure Docker Compose
```

하나의 커밋에는 가능한 한 하나의 논리적인 변경사항만 포함합니다.

## Pull Request Convention

변경사항은 Pull Request를 통해 병합합니다.

PR에는 다음 내용을 작성합니다.

- 작업 목적 및 주요 변경사항
- 테스트 및 빌드 결과
- UI 변경 시 스크린샷
- API 및 DB 변경 여부

병합 전 다른 팀원 1명 이상의 리뷰를 원칙으로 합니다.

프론트엔드 변경 시 포맷 검사와 빌드를 수행하고, 백엔드 변경 시 관련 테스트를 실행합니다.

API나 DB 구조가 변경됐다면 관련 문서도 함께 수정합니다.
