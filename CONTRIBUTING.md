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
- Python 3.13 (AI 모델 학습·평가 또는 FastAPI를 로컬에서 직접 실행할 때)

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

프론트엔드를 변경했다면 PR을 올리기 전에 빌드를 확인합니다. 프로젝트의 Prettier 설정을 로컬에 준비한 경우 포맷 검사도 실행합니다.

```bash
npm run build
npm run format:check
```

코드 포맷팅은 Prettier를 따릅니다. 현재 `.prettierrc.json`과 `.prettierignore`는 로컬에서 관리합니다. 설정을 만들 때 `singleQuote: true`, `trailingComma: "all"`, `printWidth: 100`, `tabWidth: 2`, `semi: true`로 맞춥니다. 포맷 검사를 실행할 환경이 없다면 PR에 그 사실을 기록합니다.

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

백엔드 테스트에는 MySQL이 필요합니다. GitHub Actions는 테스트 전용 MySQL 서비스를 띄우고 접속 정보를 명시합니다. 로컬 협의 동시성 테스트는 저장소 루트에서 [벤치마크 실행기](benchmarks/README.md#협의-동시성-실험)로 실행합니다.

로컬 애플리케이션 기동 테스트는 `backend` 디렉터리에서 실행합니다. 접속 대상은 `DB_URL` 등 Spring Boot 설정으로 전달합니다.

```bash
# Windows
.\gradlew.bat test --tests "com.carbonbridge.BackendApplicationTests"

# macOS / Linux
./gradlew test --tests "com.carbonbridge.BackendApplicationTests"
```

Spring Boot 설정은 프로젝트에 포함된 Gradle 및 환경변수 설정을 따릅니다.

## Database Setup

### Docker로 시작하기

Docker Desktop의 Linux 엔진을 실행합니다. 기본 Compose 실행은 MySQL과 Spring Boot를 시작합니다. 프론트엔드는 별도 터미널에서 Vite로 실행하며, FastAPI는 `ai` 프로필이 필요할 때 함께 켭니다.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# .env에서 DB 비밀번호와 DEV_SEED_PASSWORD_HASH를 설정한 다음 실행
docker compose up -d --build
docker compose ps
```

`.env`는 각자 PC에서 사용하는 로컬 설정이며 Git에 올리지 않습니다. 기본값은 DB 이름 `carbon_bridge`, 사용자 `carbonbridge`, 호스트 포트 `3307`입니다. 비밀번호와 `DEV_SEED_PASSWORD_HASH`는 `.env`에서 각자 설정하세요. DB 관련 값은 같은 이름의 PowerShell/Windows 환경 변수가 있으면 `.env`보다 우선합니다. 계정이 예상과 다르면 `Get-ChildItem Env:DB_* | Select-Object Name`으로 설정된 변수 이름을 확인합니다. 이 명령은 비밀번호 값을 출력하지 않습니다. 시드 해시는 Compose의 `env_file`을 통해 `.env`에서만 백엔드에 전달합니다.

Docker 백엔드는 `local` 프로필로 실행되어 Flyway 기본 마이그레이션과 `db/dev-seed`를 적용합니다. `.env`의 `DEV_SEED_PASSWORD_HASH`에는 개발용 비밀번호의 `{bcrypt}` 해시를 설정합니다. 시드에 포함된 기업·관리자 계정은 로컬 로그인과 권한 검증에 사용합니다. 운영 환경에서는 `local` 프로필을 사용하지 않습니다.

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

### AI 신고 분석 실행

1. [AI 실험 문서](ai-review/README.md)를 참고해 `ai-review/models/v0.2/exp002_context.joblib`을 준비합니다. Compose는 모델 폴더를 읽기 전용으로 연결하고, FastAPI는 저장된 모델로 추론합니다.
2. 프로젝트 루트 `.env`에 `AI_REVIEW_ENABLED=true`와 직접 만든 `AI_REVIEW_API_KEY`를 설정합니다. 같은 키를 Spring Boot와 FastAPI가 사용합니다. 기본 개발에서 AI를 사용하지 않을 때는 `AI_REVIEW_ENABLED=false`로 둡니다.
3. 프로젝트 루트에서 아래 명령을 실행합니다. `ai-review`가 `healthy`인지, 백엔드의 AI 설정이 `true`인지 확인합니다.

```powershell
docker compose --profile ai up --build -d backend ai-review
docker compose --profile ai ps
docker compose exec -T backend printenv AI_REVIEW_ENABLED
```

설정을 켠 뒤 피신고자 발언이 있는 협의방에서 새 신고를 접수하고, 관리자 **신고 관리 → 신고 상세**에서 결과를 확인합니다. 분석을 켜기 전에 접수된 신고는 자동으로 분석되지 않습니다. 추론 오류는 `docker compose --profile ai logs backend ai-review`로 확인할 수 있습니다. 로컬 `.env`, 학습 원본, 모델 파일과 평가 산출물은 로컬에서 관리합니다.

Ollama 신고 조사를 확인하려면 호스트에서 `ollama pull qwen3:4b`를 실행하고 Ollama를 켭니다. `.env`에서 `AI_REVIEW_ENABLED=true`, `AI_REVIEW_OLLAMA_ENABLED=true`와 AI 리뷰 API 키를 설정한 뒤 같은 Compose 명령으로 백엔드와 AI 리뷰를 다시 빌드합니다. Docker 안의 AI 리뷰는 기본적으로 `http://host.docker.internal:11434`에 연결하며, 필요한 경우 `OLLAMA_URL`로 변경합니다. 이 모드에서는 모든 신고를 조사하고, 판정과 유형별 근거 메시지 ID를 관리자 화면에 기록합니다.

#### 모델을 포함한 이미지 사용

모델을 준비한 PC에서 패키지 이미지를 빌드하고 실행합니다.

```powershell
docker build --target packaged -t carbon-bridge-ai-review:model-v0.2 ./ai-review
docker compose -f compose.yaml -f compose.ai-image.yaml --profile ai up -d backend ai-review
```

팀 레지스트리에 게시한 이미지를 사용할 때는 `AI_REVIEW_IMAGE`를 버전 태그가 포함된 이미지 주소로 설정하고, 같은 Compose 명령을 실행합니다. 비공개 레지스트리는 먼저 Docker에서 로그인합니다. 각 개발 PC의 `.env`에 `AI_REVIEW_ENABLED=true`와 자체 `AI_REVIEW_API_KEY`를 설정합니다.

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
- `ProtectedRoute.tsx`
- `App.tsx`의 `QueryClientProvider`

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

도메인별 API 요청, TanStack Query 훅 및 기능 관련 로직을 관리합니다.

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

- Axios는 HTTP 요청을 전송합니다. 도메인별 API 함수와 TanStack Query 훅은 `src/features/`에서 관리합니다.
- TanStack Query로 서버 데이터 조회, 캐시, 변경 후 재조회를 처리합니다. 세션 복원은 `/api/auth/me` 응답을 기준으로 합니다.
- 입력값과 모달처럼 화면 내부에서 쓰는 상태는 `useState`를 우선 사용합니다.
- 실시간 채팅과 알림 이벤트는 WebSocket/STOMP로 받습니다. 이벤트에 해당하는 쿼리 캐시를 갱신하거나 다시 조회합니다.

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
├─ report/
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

파일명: 새 마이그레이션은 초 단위까지 포함한 14자리 버전을 사용합니다. 기존 12자리 파일은 이미 적용된 이력이 있으므로 이름을 변경하지 않습니다.

```text
VyyyyMMddHHmmss__description.sql
```

예:

```text
V20261031120000__create_listings.sql
V20261031121000__create_negotiations.sql
V20261031122000__create_messages.sql
```

- 마이그레이션 버전은 중복되지 않도록 관리합니다.
- 이미 다른 환경에서 실행된 마이그레이션 파일은 수정하지 않습니다.
- `local` 프로필은 `db/migration/`과 `db/dev-seed/`를 함께 적용합니다. 새로 추가하는 버전은 두 폴더에 있는 기존 버전보다 커야 합니다. 이미 적용된 파일의 이름과 내용은 유지합니다.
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
PUT    /api/listings/{id}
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
- STOMP 연결과 메시지 전송·구독 권한은 서버에서 검증합니다.
- 개발용 인증 우회 기능은 운영 환경에 포함하지 않습니다.

## Branch Convention

GitHub 기본 브랜치는 `main`입니다. 작업을 시작하기 전에 PR 대상을 확인하고 해당 브랜치의 최신 커밋에서 작업 브랜치를 만듭니다.

```text
main                  기본 브랜치 및 통합 버전
develop               팀 작업의 기능 통합 및 연동 검증
feature/*             개별 기능 작업
```

- 팀에서 여러 기능을 함께 통합하는 작업은 `develop`을 기준으로 진행합니다. 연동 검증을 마치면 `develop`에서 `main`으로 PR을 보냅니다.
- 작업을 `main`에 직접 통합하기로 한 경우에는 `main`을 기준으로 브랜치를 만들고 PR도 `main`으로 보냅니다.
- PR을 병합하기 전에 작업 브랜치에서 충돌을 해결하고 변경 영역의 빌드와 테스트를 확인합니다.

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

`main`을 대상으로 문서 변경을 시작하는 예시:

```bash
git switch main
git pull --ff-only origin main
git switch -c docs/update-contributing-guide
```

작업 후 `git push -u origin docs/update-contributing-guide`로 공유하고 대상 브랜치를 `main`으로 선택합니다.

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

프론트엔드 변경 시 빌드와 가능한 포맷 검사를 수행하고, 백엔드 변경 시 관련 테스트를 실행합니다. AI 연동을 변경했다면 모델이 로드되는지와 새 신고 결과가 관리자 상세에 표시되는지 확인합니다. 실행하지 못한 검증은 PR에 그 이유를 적습니다.

API나 DB 구조가 변경됐다면 관련 문서도 함께 수정합니다.
