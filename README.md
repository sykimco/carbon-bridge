# Carbon Bridge

## 1. 프로젝트 소개

Carbon Bridge는 기업 간 탄소배출권 장외거래(OTC)의 조건을 협의하고 기록하는 플랫폼입니다. 기업 사용자는 매수, 매도 매물을 등록하고, 거래 상대와 1:1 채팅을 하며 수량과 단가를 제안할 수 있습니다. 양측이 같은 조건에 동의하면 합의 내역이 남습니다.

대시보드와 상단 시세 줄에서는 KAU 종가를 확인하고, 거래 마켓에서는 종가와 매물의 희망 단가를 비교할 수 있습니다. 관리자는 기업 인증을 심사하고 매물, 공지, 문의와 신고를 관리합니다. 신고가 접수되면 Ollama가 대화를 조사하고 Spring Boot가 정책에 따라 자동 처리합니다. 판단이 필요한 사건과 이의제기는 관리자가 검토합니다.

> 플랫폼에서 기록하는 범위는 거래 조건 합의까지입니다. 실제 계약 체결, 대금 결제, 배출권 이전, 규제 신고는 별도 절차입니다.

### 디렉토리 구조

```text
.
├── frontend/                  # React 사용자, 관리자 화면
│   └── src/
│       ├── assets/svg/        # 화면별 SVG 컴포넌트
│       ├── pages/             # 사용자 화면과 관리자 화면
│       └── features/          # 도메인별 API, TanStack Query, 실시간 이벤트
├── backend/                   # Spring Boot API와 비즈니스 로직
│   └── src/
│       ├── main/              # 도메인 코드, Flyway 마이그레이션, 로컬 개발 시드
│       └── test/              # JUnit 회귀 테스트와 협의 동시성 실험
├── ai-review/                 # FastAPI, Ollama 조사, 기존 ML 학습과 평가
├── load-tests/                # k6 부하테스트와 AI 신고 집중 부하 실험
├── benchmarks/                # 성능, 동시성 실험 실행기와 검증 결과
├── docs/                      # API 경로와 DB 구조
├── compose.yaml               # MySQL, Spring Boot, 선택형 FastAPI 서비스
├── compose.ai-image.yaml      # 모델이 포함된 AI 이미지로 실행하는 설정
├── DESIGN.md                  # 화면 구성과 공통 스타일 기준
└── CONTRIBUTING.md            # 개발 환경과 협업 규칙
```

## 2. 프로젝트 정보

### 기술 및 사용 환경

| 영역         | 기술                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------- |
| 프론트엔드   | React 18, TypeScript, Vite, React Router, TanStack Query, Axios, CSS Modules                 |
| 백엔드       | Java 21, Spring Boot 4.1.2, Spring Security 세션 인증, CSRF, Spring Data JPA, WebSocket/STOMP |
| DB           | MySQL 8.4, Flyway                                                                            |
| AI 신고 분석 | Python 3.13, FastAPI, Uvicorn, Ollama (Qwen3 4B), scikit-learn                                                  |
| 로컬 실행    | Docker Compose로 서버와 DB 실행, Vite로 화면 실행                                            |

로컬 개발에는 Node.js 22.x와 Docker Desktop을 사용합니다. Gradle을 호스트에서 실행할 때는 Java 21이 필요합니다. 아래 명령은 Windows PowerShell 기준입니다.

### 설치 및 실행

프로젝트 루트에서 `.env`를 준비합니다.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

처음 실행할 때는 `.env`의 DB 설정과 개발용 계정에 사용할 `DEV_SEED_PASSWORD_HASH`를 설정합니다. Docker 백엔드는 `local` 프로필에서 Flyway 마이그레이션과 개발 시드를 적용합니다. [로컬 환경변수 설정](CONTRIBUTING.md)

```powershell
docker compose up --build -d backend
docker compose ps
```

새 터미널에서 프로젝트 루트를 기준으로 프론트엔드를 실행합니다.

```powershell
Set-Location frontend
npm ci
npm run dev
```

| 접속 대상   | 주소                      |
| ----------- | ------------------------- |
| 프론트엔드  | `http://127.0.0.1:5173`   |
| Spring Boot | `http://127.0.0.1:8080`   |
| MySQL       | `127.0.0.1:3307` (기본값) |

Vite는 `/api`와 `/ws` 요청을 Spring Boot로 전달합니다.

#### 공공데이터 배출권 시세 사용

[공공데이터포털의 금융위원회 일반상품시세정보](https://www.data.go.kr/data/15094805/openapi.do) 활용 승인을 받은 키를 루트 `.env`의 `ALLOWANCE_PRICE_SERVICE_KEY`에 한 줄로 저장하고 `ALLOWANCE_PRICE_ENABLED=true`를 설정합니다. 백엔드를 다시 실행하면 `GET /api/allowance-prices`에서 수집한 종가를 조회할 수 있습니다.

```powershell
docker compose up -d backend
```

기업 화면의 상단 시세 줄과 대시보드 차트는 실제 시세를 읽을 수 없으면 **예시 데이터**로 표시합니다. 거래 마켓의 종가 비교는 실제 시세를 받은 종목에 표시합니다. 화면의 기준일은 거래일별 종가 기준입니다.

#### Ollama와 AI 신고 분석 실행

호스트에 Ollama를 설치하고 실행한 뒤 모델을 받습니다. Docker의 FastAPI는 기본적으로 `http://host.docker.internal:11434`에서 호스트의 Ollama에 연결합니다.

```powershell
ollama pull qwen3:4b
```

루트 `.env`에 아래 값을 설정합니다. `AI_REVIEW_API_KEY`는 직접 생성한 내부 통신용 비밀값을 입력합니다. 자동 처리까지 시연하려면 마지막 설정을 켭니다. 자동 처리의 기본값은 `false`입니다.

```dotenv
AI_REVIEW_ENABLED=true
AI_REVIEW_OLLAMA_ENABLED=true
AI_REVIEW_API_KEY=<직접 생성한 비밀값>
MODERATION_AUTO_RESOLUTION_ENABLED=true
```

```powershell
docker compose --profile ai up -d --build db backend ai-review
docker compose --profile ai ps
docker compose --profile ai logs --tail 100 ai-review
```

`ai-review`가 `healthy`인지 확인합니다. Ollama 서버에 연결할 수 없거나 지정 모델을 사용할 수 없으면 FastAPI의 `/health`가 `503`을 반환합니다. 기존 scikit-learn 모델로 실행하는 절차는 별도 문서에 있습니다. [기존 ML 실행과 평가](ai-review/README.md) | [모델 이미지 설정](CONTRIBUTING.md#모델을-포함한-이미지-사용)


### 빌드 및 테스트

프론트엔드 빌드는 프로젝트 루트에서 실행합니다. 로컬 협의 회귀 테스트는 벤치마크 가상환경의 의존성을 설치한 뒤 실행합니다. [벤치마크 설정](benchmarks/README.md)

```powershell
npm --prefix frontend run build
python benchmarks/run_consent_experiment.py --regression
```

GitHub Actions는 CI 전용 MySQL 스키마 `carbon_bridge_ci_test`로 일반 백엔드 테스트를 실행합니다. 로컬 앱 기동 테스트의 DB 설정은 [기여 가이드](CONTRIBUTING.md), 주요 경로와 스키마는 [API](docs/api/README.md)와 [데이터베이스](docs/database/README.md)에서 확인할 수 있습니다.

### 구현 목록

| 영역          | 구현된 기능                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------ |
| 계정, 기업     | 기업 회원가입, 세션 로그인, 로그아웃, 로그인 상태 복원, 기업 정보 조회, 담당자 수정               |
| 대시보드, 시세 | 거래 현황과 진행 중인 협의, KAU25, KAU26 종가 차트, 기업 화면 상단 시세 줄                        |
| 거래 마켓     | 매수, 매도 매물 검색과 필터, 종가 대비 희망 단가, 매물 등록, 수정, 삭제, 내 매물 관리               |
| 협의, 채팅     | 협의 요청, 수락, 거절, 취소, 참여 기업 간 실시간 채팅과 메시지 저장                                 |
| 제안, 합의     | 수량, 단가 제안 이력, 양측 동의, 매물당 한 건의 최종 합의, 합의 내역 조회                         |
| 알림          | 협의, 채팅, 제안, 합의 등 주요 이벤트의 알림 저장, 실시간 전달, 읽음 처리                           |
| 고객지원      | 이용안내, FAQ, 공지 조회, 문의 접수와 답변 확인                                                    |
| 관리자        | 기업 인증 승인, 반려, 매물 비공개, 복구, 삭제, 공지 작성, 수정, 삭제, 문의 답변과 신고 처리 결정 기록 |
| AI 신고 분석  | Ollama 조사와 근거 저장, 정책 기반 자동 처리 및 제재, 기업 이의제기와 관리자 재심                          |

가입할 때 국세청 사업자등록정보로 사업자등록번호, 기업명, 대표자명, 개업일자를 확인하고, 배출권 할당 명단에 있는 기업은 바로 인증합니다. 명단에 없는 기업은 PDF 서류로 인증을 신청하고 관리자가 승인하거나 반려합니다. 인증된 기업은 거래 마켓과 협의방의 기업명 옆에 인증 마크가 붙으며, 인증하지 않아도 거래할 수 있습니다. 인증 마크는 할당 명단 대조 또는 제출 서류 심사 결과를 표시합니다.

### 신고 조사, 자동 제재 및 이의제기

1. 상대 기업을 신고하면 서버가 신고를 저장하고 커밋이 끝난 뒤 Ollama 조사를 요청합니다. 신고 접수는 0점이며 채팅 발송 속도로 경고하거나 점수를 부여하지 않습니다.
2. 대화가 4,000토큰 이내면 전체 내역을 보냅니다. 더 길면 신고자가 선택한 메시지 또는 피신고 기업의 마지막 메시지를 기준으로 주변 맥락을 보냅니다. Ollama는 위반 유형과 근거 메시지를 반환하고 서버는 근거 메시지가 피신고 기업의 발언인지 확인합니다.
3. 자동 처리가 켜져 있으면 정상으로 판단된 신고를 0점으로 종결합니다. 광고성 스팸 단일 유형에 서로 다른 근거 메시지가 2개 이상 확인되면 Spring Boot가 정책에 따라 10점을 부여합니다. 유효 누적 점수가 40점 이상이면 24시간 이용이 제한됩니다. 자동 확정 조건을 충족하지 않는 사건은 관리자 검토로 남깁니다.
4. 제재 중에는 매물 등록과 수정, 협의 요청과 수락, 채팅 전송과 거래 조건 제안 및 동의가 제한됩니다. 제재를 받은 기업은 사유와 기간을 확인하고 이의를 제기할 수 있습니다.
5. 관리자는 원본 신고와 근거를 확인해 제재를 유지, 변경 또는 취소할 수 있습니다. 기업은 이의제기 진행 상태와 처리 결과를 조회할 수 있습니다. [신고 및 이의제기 API](docs/api/README.md)


### 사용 예시

1. 일반 창과 시크릿 창에서 기업 A와 B로 각각 로그인합니다.
2. A가 매물을 등록하고 B가 거래 마켓에서 해당 매물에 협의를 요청합니다. A가 수락하면 양쪽에서 협의방을 열 수 있습니다.
3. 채팅으로 협의하면서 양측이 같은 수량과 단가를 제안하고 각각 동의합니다. 매물 모집이 종료되고 거래 내역에 합의 조건이 표시됩니다.
4. AI를 켠 상태에서 신고 대상 기업의 발언이 있는 협의방에서 새 신고를 접수합니다. 관리자 계정으로 신고 관리 → 신고 상세를 열면 AI 분석 상태와 결과를 확인할 수 있습니다.

## 3. 프로젝트 결과물

### 기능별 시연 화면

| 화면                                   | 확인할 항목                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 대시보드 (`/dashboard`)                | KAU 종가와 진행 중인 협의를 확인할 수 있습니다.                                                        |
| 거래 마켓 (`/market`)                  | 매물을 검색하고 희망 단가를 종가와 비교할 수 있습니다.                                                 |
| 거래 협의 (`/negotiations`)            | 두 계정으로 실시간 채팅, 조건 제안, 합의 완료, 상대 기업 신고를 확인할 수 있습니다.                    |
| 거래 내역 (`/trades`)                  | 합의한 수량, 단가와 합의 시점을 확인하고, 계약, 이전, 지급은 두 기업이 직접 진행할 단계로 볼 수 있습니다. |
| 고객지원 (`/support/inquiries`)        | 문의를 작성한 기업이 관리자 답변을 확인할 수 있습니다.                                                 |
| 관리자 기업 관리 (`/admin/companies`)  | 기업 상세에서 할당 명단 대조 결과와 제출 서류를 보고 인증을 승인하거나 반려할 수 있습니다.             |
| 관리자 게시물 관리 (`/admin/listings`) | 매물을 비공개로 전환하거나 복구, 삭제할 수 있습니다.                                                    |
| 관리자 신고 관리 (`/admin/reports`)    | 운영 현황, 신고 상세, 대화 근거와 AI 처리 이력을 확인할 수 있습니다.                                        |

```mermaid
flowchart LR
    A[기업 A가 매물 등록] --> B[기업 B가 협의 요청]
    B --> C[협의 수락 및 실시간 채팅]
    C --> D[양측 수량, 단가 제안 및 동의]
    D --> E[조건 합의 기록 및 모집 종료]
    C --> F[상대 기업 신고]
    F --> G[신고 저장 후 AI 분석]
    G --> H[Spring Boot 정책 적용]
    H --> I[자동 처리 또는 관리자 검토]
    I --> J[제재 사유 확인 및 이의제기]
    J --> K[관리자 재심]
```

### 사용자 화면

예시 기업과 예시 거래를 넣어 촬영한 화면입니다. 배출권 시세는 화면에 표시된 대로 예시 데이터입니다.

#### 대시보드

KAU 종가 차트, 답변을 기다리는 제안과 요청, 진행 중인 협의를 한 화면에서 확인합니다.

![기업 대시보드의 거래 현황, 시세 차트와 진행 중인 협의](docs/images/user-dashboard.png)

#### 거래 마켓

매수, 매도 매물을 상품, 수량, 희망 단가로 비교합니다. 인증된 기업은 이름 옆에 인증 마크가 붙습니다.

![거래 마켓의 매수, 매도 매물 목록](docs/images/user-market.png)

#### 거래 협의

채팅으로 협의하면서 수량과 단가를 제안합니다. 양쪽의 조건이 같아지면 동의할 수 있습니다.

![협의방의 채팅, 제안 카드와 거래 조건 비교](docs/images/user-negotiation.png)

#### 거래 내역

합의한 수량, 단가와 합의 시점을 확인합니다. 계약, 배출권 이전, 대금 지급은 두 기업이 직접 진행합니다.

![합의가 끝난 거래의 상세 내역](docs/images/user-trade-detail.png)

#### 이용 제한과 이의제기

제재를 받은 기업은 위반 유형, 부과 점수, 제한 종료 시각과 이의제기 상태를 협의방에서 확인합니다.

![협의방에 표시된 이용 제한 안내와 제재 내역](docs/images/user-restriction.png)

### 관리자 화면

예시 신고로 촬영한 화면입니다. AI 판단은 실제 모델의 결과가 아니라 촬영용으로 정해 둔 응답이며, 점수 부과와 이용 제한은 Spring Boot의 정책 코드가 처리한 결과입니다.

#### 대시보드

승인 대기 기업, 확인이 필요한 신고, 답변 대기 문의를 오래된 순서로 모아 보여줍니다.

![관리자 대시보드의 처리 대기 목록](docs/images/admin-dashboard.png)

#### 기업 관리

할당 명단 대조 결과와 제출 서류를 보고 기업 인증을 승인하거나 반려합니다.

![인증을 신청한 기업의 상세 정보와 승인, 반려 버튼](docs/images/admin-companies.png)

#### 게시물 관리

매물을 상태별로 조회하고, 상세 화면에서 비공개, 복구, 삭제를 처리합니다.

![관리자 게시물 관리의 매물 목록](docs/images/admin-listings.png)

#### 신고 처리 현황

최근 7일의 신고 조사 건수, AI 조사 결과와 관리자 확인이 필요한 신고를 확인합니다.

![신고 처리 현황의 날짜별 조사 건수와 AI 조사 결과](docs/images/admin-reports.png)

#### 신고 상세

신고된 대화에서 근거 메시지를 확인하고 처리 결과와 위반 유형을 결정합니다.

![신고된 대화의 근거 메시지와 관리자 처리 영역](docs/images/admin-report-detail.png)

#### 이의제기 재심

기업이 적은 사유와 처음 판정의 근거를 비교해 판정을 유지, 변경하거나 취소합니다.

![이의제기 사유, AI가 본 근거와 재심 버튼](docs/images/admin-appeals.png)

### k6 부하테스트

Docker Desktop, Python, k6를 준비한 뒤 프로젝트 루트에서 실행합니다. 준비 스크립트는 개발 환경과 분리된 벤치마크 DB를 초기화하고 테스트 기업과 매물을 생성합니다. k6의 기본 백엔드 주소는 `http://127.0.0.1:8081`입니다.

```powershell
python -m venv benchmarks/.venv
.\benchmarks\.venv\Scripts\python.exe -m pip install -r benchmarks/requirements.txt
$env:LOAD_PASSWORD = 'load-test-1234'
.\benchmarks\.venv\Scripts\python.exe load-tests/prepare.py
k6 run load-tests/smoke.js
k6 run --summary-mode=full -e RPS=50 -e DURATION=2m load-tests/load.js
k6 run --summary-mode=full -e RPS=100 -e DURATION=2m load-tests/load.js
```

스모크 테스트에서는 로그인한 계정으로 조회 API 6개가 모두 `200`을 반환하는지 확인합니다. 부하테스트는 인증 세션 50개로 여러 조회 API에 일정한 요청률을 적용합니다. 통과 기준은 측정 구간의 응답시간 p95 500ms 이하, HTTP 실패율 1% 미만, 누락 반복 0건입니다. [개선 전 측정](load-tests/results/before) | [개선 후 측정](load-tests/results/after)

별도의 Python 실험은 신고가 몰릴 때 AI 분석 성공과 실패, 처리 시간, 분석 중 협의 목록 응답시간을 기록합니다. [AI 신고 부하 실험 스크립트](load-tests/ai_burst.py) | [실험 결과](load-tests/results/ai)

160건을 접수한 첫 비교 실행에서 분석 성공은 122건에서 160건으로 늘었고, 실패는 38건에서 0건으로 줄었습니다. 전체 분석 완료 시간은 95.8초에서 122.7초로 늘었습니다. [적용 전](load-tests/results/ai/before-1.json) | [적용 후](load-tests/results/ai/queue-1.json)

### 구현에서 해결한 문제

- 같은 매물의 여러 협의방에서 합의가 경쟁하는 문제. 매물과 협의방 잠금을 얻고 양측 동의를 잠금 읽기로 조회합니다. 합의 생성과 매물, 협의방 상태 변경은 하나의 트랜잭션에서 처리하며, DB의 매물 ID 고유 제약으로 중복 저장을 막습니다. MySQL 8.4.13의 `REPEATABLE READ`에서 **500회차, 동의 요청 2,900건**을 검증했습니다. 합의 400건이 기록됐고 중복 합의, 예상 밖 예외는 0건이었습니다. [합의 서비스](backend/src/main/java/com/carbonbridge/negotiation/service/ConsentService.java) | [동시성 실험 증거](benchmarks/evidence/trade-concurrency/README.md)
- 관리자 기업 목록의 반복 집계. 기업마다 실행하던 매물, 진행 협의, 신고 집계를 `GROUP BY`와 `UNION ALL`을 활용한 일괄 조회로 바꿨습니다. 로컬 벤치마크의 기업 1,000개 조건에서 대상 SQL이 **3,001회 → 4회**, 응답시간 중앙값이 **1,731.193ms → 60.737ms**, p95가 **4,784.137ms → 175.762ms**로 줄었습니다. 기업 100, 500, 1,000개 조건 모두에서 개선 전후 집계가 일치했습니다. [성능 비교 증거](benchmarks/evidence/admin-companies/README.md)
- AI 응답이 신고 접수를 늦추는 문제 — 신고를 먼저 저장하고 커밋이 끝난 뒤 백그라운드에서 FastAPI를 호출합니다. 전용 실행기는 AI 분석 요청을 동시에 최대 2건 처리하고 최대 500건을 대기열에 둡니다. [AI 분석 서비스](backend/src/main/java/com/carbonbridge/report/service/ReportAiAnalysisService.java)
- 한쪽 발언만 보면 구분하기 어려운 신고 유형 — 피신고자 발언만 사용한 모델과 양쪽 발언을 함께 사용한 모델을 비교했습니다. 시나리오 단위로 분리한 v0.2 검증 데이터에서 Macro F1이 `0.8514 → 0.9041`로 올랐고, 선택한 모델은 별도 테스트 271건에서 Macro F1 `0.8931`을 기록했습니다. 이 수치는 개발용 데이터 기준입니다. [실험 및 평가 과정](ai-review/README.md)

## 4. Contribute

버그 재현 사례, 협의, 합의 동시성 테스트, 권한 검증, 신고 분류 평가 개선을 기여로 다룰 수 있습니다.

1. [CONTRIBUTING.md](CONTRIBUTING.md)의 브랜치, 커밋 규칙을 확인합니다.
2. 작업 범위가 드러나는 브랜치에서 수정하고, 관련 빌드나 테스트를 실행합니다.
3. PR에 변경 이유, 재현 또는 시연 절차, 검증 결과를 적습니다. API, DB를 바꾸면 관련 문서도 함께 갱신합니다.

API와 스키마 문서의 위치는 [API 문서](docs/api/README.md), [DB 문서](docs/database/README.md)에서 확인할 수 있습니다. 로컬 `.env`, 학습 원본, 모델 파일, 평가 산출물은 개발 환경에서 따로 관리합니다.

## 5. LICENSE

프로젝트 자체의 라이선스는 현재 미지정 상태입니다. 아래 외부 라이브러리는 각 프로젝트의 라이선스를 따릅니다.

## 6. 외부 리소스

| 리소스                         | 사용처                           | 라이선스 및 출처                                                                                       |
| ------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 금융위원회 일반상품시세정보    | KAU 종가 조회                    | [공공데이터포털 이용 조건 및 출처](https://www.data.go.kr/data/15094805/openapi.do)                    |
| TradingView Lightweight Charts | 대시보드의 배출권 시세 차트      | Apache-2.0 / [저장소 내 고지](frontend/THIRD_PARTY_NOTICES.md)                                         |
| Lucide                         | 사용자, 관리자 UI 아이콘          | ISC, 일부 Feather 파생 아이콘은 MIT / [Lucide 라이선스](https://lucide.dev/license)                    |
| scikit-learn                   | TF-IDF, 로지스틱 회귀, 모델 평가 | BSD 3-Clause / [scikit-learn 라이선스](https://github.com/scikit-learn/scikit-learn/blob/main/COPYING) |
| FastAPI                        | 내부 AI 추론 API                 | MIT / [FastAPI 라이선스](https://github.com/fastapi/fastapi/blob/master/LICENSE)                       |

README 구성은 [README 작성 가이드](https://yeongseungjeong.tistory.com/entry/GIT-github-README-%EC%9E%91%EC%84%B1%ED%95%98%EA%B8%B0)를 참고했습니다.
