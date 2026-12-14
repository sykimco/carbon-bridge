# Carbon Bridge DB 벤치마크

서비스 코드와 분리된 성능 측정 도구입니다. 현재 대상은 관리자 기업 목록 조회 API(`GET /api/admin/companies`)입니다.

## 실행

프로젝트 루트에서 실행합니다. Docker Desktop과 Python 3.10 이상이 필요합니다.

```powershell
python -m venv benchmarks/.venv
benchmarks/.venv/Scripts/Activate.ps1
pip install -r benchmarks/requirements.txt

python benchmarks/run_benchmark.py --phase baseline     # 개선 전
python benchmarks/run_benchmark.py --phase optimized    # 개선 후
python benchmarks/compare_results.py                     # 각 phase의 최신 결과 비교
```

| 옵션 | 기본값 | 설명 |
| --- | --- | --- |
| `--scales 110,500` | `110,500,1000` | 측정할 기업 수 |
| `--warmup` / `--iterations` | `10` / `100` | 워밍업, 측정 요청 수 |
| `--sql-count-requests` | `3` | SQL 수 측정 요청 수 (요청 간 값이 다르면 결과 무효) |
| `--seed` | `20261213` | 데이터 생성 seed |
| `--skip-build` | 꺼짐 | backend-bench 이미지를 다시 빌드하지 않음 |

비교할 결과를 직접 고를 때:

```powershell
python benchmarks/compare_results.py --baseline benchmarks/results/baseline/<run> --optimized benchmarks/results/optimized/<run>
```

## 실행 환경 분리

| 항목 | 개발 | 벤치마크 |
| --- | --- | --- |
| MySQL 컨테이너 / 볼륨 | `db` / `mysql-data` | `db-bench` / `mysql-bench-data` |
| 호스트 포트 | 3307 | `127.0.0.1:3308` |
| DB / 앱 계정 | `carbon_bridge` / `carbonbridge` | `carbon_bridge_bench` / `cb_bench_app` |
| 백엔드 | `backend` (local 프로필, dev-seed 적용) | `backend-bench` (`benchmark` 프로필, 마이그레이션만 적용, `127.0.0.1:8081`) |

- 벤치 서비스는 compose `bench` 프로필에만 있어 평소 `docker compose up`으로는 뜨지 않습니다.
- 스크립트는 규모마다 `carbon_bridge_bench`만 지우고 다시 만듭니다. DB 이름이 `_bench`로 끝나지 않거나 포트가 개발 DB와 같으면 실행을 멈춥니다.
- 비밀번호 기본값은 로컬 전용입니다. 바꾸려면 루트 `.env`에 `BENCH_DB_ROOT_PASSWORD`, `BENCH_DB_APP_PASSWORD`를 넣습니다. 처음 볼륨이 만들어진 뒤 바꿨다면 `docker compose --profile bench down -v`로 벤치 볼륨만 지웁니다.
- JVM 옵션은 `BENCH_JAVA_OPTS`(기본 `-Xms512m -Xmx512m`)로 고정합니다.
- 다 쓰면 `docker compose --profile bench down`으로 벤치 컨테이너를 내립니다.

## 측정 순서 (규모마다)

1. 벤치 DB 초기화 → backend-bench 재시작 (Flyway 마이그레이션)
2. 고정 seed로 데이터 생성 → 테이블별 행 수 검증
3. 관리자 로그인 (일반 로그인 API, 세션·CSRF 정책 그대로 사용, 측정에서 제외)
4. 정확성 검증: SQL로 따로 계산한 기업별 매물 수, ACTIVE 협의 수, 피신고 건수와 API 응답 비교
5. 유휴 구간 확인: 요청 없이 앱 계정이 실행한 SQL 수 (백그라운드 작업 확인)
6. SQL 수 측정: Performance Schema `events_statements_history_long`을 켜고 요청마다 비운 뒤 앱 계정의 문장만 집계
7. 응답시간 측정: statement history를 끈 상태로 워밍업 후 순차 요청. 상태 코드가 200이 아니거나 응답이 4번 결과와 다르면 실패로 기록하고 통계에서 제외
8. EXPLAIN ANALYZE: 6번에서 실제 실행된 SELECT마다 한 건씩, 응답시간 측정이 끝난 뒤 실행

SQL은 다음처럼 나눠 셉니다.

| 구분 | 의미 |
| --- | --- |
| `api_total_sql` | 요청 하나 동안 앱 계정이 실행한 SQL 전체 |
| `target_sql` | 기업 목록 처리에 직접 쓰인 SQL (`companies`, `trade_posts`, `negotiation_rooms`, `reports` 참조) |
| `other_data_sql` | 그 밖의 앱 테이블 조회 |
| `control_sql` | 드라이버·트랜잭션 제어 문장 (`SET`, `COMMIT` 등) |

측정 쪽 조회와 데이터 생성은 root 계정으로 하므로 앱 계정 집계에 섞이지 않습니다.

## 결과 파일

`benchmarks/results/<phase>/<날짜-시간>_<커밋>/`는 반복 실험을 저장하는 로컬 폴더입니다. Git에서는 `results/` 전체를 제외합니다.

| 파일 | 내용 |
| --- | --- |
| `result.json` | 실행 환경, 실험 조건, 데이터 분포, 정확성, SQL 수, 응답시간 통계 전체 |
| `summary.csv` | 규모별 SQL 수와 응답시간 요약 |
| `requests.csv` | 요청별 원본 응답시간 (기존 실행에서는 `timings.csv`) |
| `sql_breakdown.csv` | 쿼리 형태(digest)별 요청당 실행 횟수 |
| `company_counts/<규모>.csv` | API가 돌려준 기업별 세 가지 집계 값 |
| `plans/<규모>/*.txt` | 쿼리별 실제 SQL 한 건과 EXPLAIN ANALYZE 결과 |

`result.json`에 남는 실행 정보: Git SHA·브랜치·dirty 여부(변경된 경로만), seed, 테이블별 행 수, 데이터 분포, 데이터셋 지문, Java·Spring Boot 버전, JVM 옵션과 최대 힙, MySQL 버전과 주요 설정, Docker CPU·메모리, 호스트 OS·CPU·RAM, 워밍업·측정 횟수.

비밀번호, 세션 쿠키, CSRF 토큰, 응답 본문은 저장하지 않습니다. 파일을 쓰기 전에 이 값들이 들어 있으면 저장을 거부합니다. 데이터는 모두 합성 데이터입니다.

## 비교 규칙

`compare_results.py`는 규모별로 아래를 모두 만족할 때만 감소율을 계산합니다.

- 실험 조건이 같음: seed, 데이터 파라미터, 데이터셋 지문, 테이블별 행 수, 워밍업·측정 횟수, MySQL 버전·설정, Java 버전·JVM 옵션, Docker CPU·메모리
- 두 결과 모두 유효함: 정확성 통과, SQL 수 안정, 실패 요청 0건
- 두 결과의 데이터가 같음: 정규화 JSON 해시와 기업별 집계 값이 모두 일치

하나라도 어긋나면 수치만 나란히 보여주고 감소율은 비웁니다. 같은 커밋끼리 비교하거나 dirty 상태로 측정한 경우 경고합니다.

출력: `results/comparisons/<시간>_<baseline>_vs_<optimized>/`에 `comparison.json`, `comparison.csv`, 규모별 실행 계획 diff(`plan_diff_<규모>.txt`).

## 검증된 결과 보존

`run_benchmark.py`는 항상 `results/`에 기록합니다. 기준선과 개선 후 결과를 확인한 뒤, 비교할 실행 경로를 지정해 `evidence/`에 검증된 결과 한 쌍을 보존할 수 있습니다.

```powershell
python benchmarks/run_benchmark.py --phase baseline
python benchmarks/run_benchmark.py --phase optimized
python benchmarks/compare_results.py --baseline benchmarks/results/baseline/<run> --optimized benchmarks/results/optimized/<run> --evidence
```

`--evidence`는 양쪽 실행이 같은 전체 규모에서 유효하고 모든 비교가 통과했을 때만 보존합니다. 로컬 원본은 `results/`에 남고, 기존 보존본이 있으면 덮어쓰기를 중단합니다.

```text
benchmarks/
├── evidence/                       # Git에 보존하는 검증 결과
│   └── admin-companies/
│       ├── README.md               # 실험 ID, 원래 경로, Git 상태
│       ├── baseline/               # result.json, summary.csv, requests.csv, plans/
│       ├── optimized/              # result.json, summary.csv, requests.csv, plans/
│       └── comparison/             # comparison.json, comparison.csv, 실행 계획 diff
└── results/                        # Git에서 제외하는 로컬 실험 공간
```

현재 보존된 [관리자 기업 목록 비교](evidence/admin-companies/README.md)에는 기업별 집계 CSV와 SQL 실행 횟수 자료도 포함되어 있습니다. 원본 실험 폴더 없이 비교를 다시 만들려면 아래처럼 보존본을 지정합니다.

```powershell
python benchmarks/compare_results.py --baseline benchmarks/evidence/admin-companies/baseline --optimized benchmarks/evidence/admin-companies/optimized
```

## 다른 API 추가

1. `config/scenarios.json`에 엔드포인트, 규모, 대상 테이블, 데이터 파라미터를 추가합니다.
2. `scenarios/<이름>.py`에 `generate`, `table_counts`, `ground_truth`, `verify`, `distribution`, `dataset_fingerprint`, `normalized_hash`, `admin_login_id`를 구현합니다. `admin_companies.py`가 예시입니다.
3. `python benchmarks/run_benchmark.py --phase baseline --scenario <이름>`으로 실행합니다.

SQL 집계, 응답시간, 실행 계획, 결과 저장은 `core/`를 그대로 재사용합니다.
