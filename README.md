# Carbon Bridge

기업 간 탄소배출권 장외거래 중개 플랫폼 프로젝트입니다. 현재 `frontend/`는 React + TypeScript + Vite 기반 화면 프로토타입이고, `backend/`는 Spring Boot 기본 프로젝트와 기능별 패키지 골격입니다.

## 폴더 구조

- `frontend/`: 기업·관리자 화면, CSS Modules, 개발용 Mock 데이터
- `backend/`: Spring Boot 앱과 향후 API 구현 위치
- `docs/api/`: API 문서
- `docs/database/`: 데이터베이스 설계 문서
- `compose.yaml`: 로컬 MySQL과 백엔드 실행 구성

## 개발 환경 실행

프로젝트 루트에서 `.env.example`을 `.env`로 복사하고 `DEV_SEED_PASSWORD_HASH`에 개발용 `{bcrypt}` 해시를 입력한 뒤 Docker로 MySQL과 백엔드를 실행합니다. Docker 백엔드는 `local` 프로필로 개발용 테스트 계정을 생성합니다. PC에서 MySQL의 3306 포트를 이미 쓰고 있어도 기본 호스트 포트 3307로 접속할 수 있습니다.

```powershell
Copy-Item .env.example .env
docker compose up -d --build --remove-orphans
docker compose ps
```

그다음 별도 터미널에서 프론트엔드 개발 서버를 실행합니다.

```bash
cd frontend
npm ci
npm run dev
```

프론트엔드는 `http://127.0.0.1:5173`, 백엔드는 `http://localhost:8080`에서 제공됩니다. Workbench에서는 MySQL을 `localhost:3307`로 연결합니다. 백엔드 컨테이너는 Docker 내부 주소 `db:3306`을 사용합니다. 다른 호스트 포트를 원하면 `.env`의 `DB_HOST_PORT`를 바꾸세요. 프론트엔드 개발 서버의 `/api` 요청은 백엔드로 프록시됩니다. 자세한 Docker 사용법은 `contributing_guide.md`를 참고하세요.

타입 검사와 프로덕션 빌드: `cd frontend` 후 `npm run build`

## 현재 구현 범위

프론트엔드의 매물, 협의, 문의 등은 브라우저 `localStorage`와 Mock 데이터로 동작합니다. 백엔드 API, 실제 인증, 실시간 통신, 배출권 이전 및 대금 지급은 아직 구현되지 않았습니다. 조건 합의 표시는 실제 계약 체결을 뜻하지 않습니다.

프론트엔드 라이브러리 출처는 `frontend/THIRD_PARTY_NOTICES.md`에 정리했습니다.
