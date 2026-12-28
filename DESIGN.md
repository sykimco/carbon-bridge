---
name: Carbon Bridge (카본브릿지)
description: 탄소배출권 거래 업무를 위한 차분한 데이터 중심 화면; 흰 바탕, 남색 위쪽 메뉴, 장부처럼 굵은 윗선을 그은 표
colors:
  bg: "#ffffff"
  surface: "#ffffff"
  surface-white: "#ffffff"
  surface-subtle: "#f3f5f8"
  text: "#1b2430"
  text-strong: "#1b2430"
  heading: "#3b485c"
  muted: "#46536a"
  border: "#d3dbe6"
  border-subtle: "#dfe4eb"
  border-strong: "#b9c3d1"
  border-input: "#8290a3"
  accent: "#14345f"
  accent-hover: "#0e2747"
  accent-soft: "#e9eef6"
  on-accent: "#ffffff"
  on-accent-muted: "#d5dfec"
  on-accent-soft: "#2d4d79"
  match: "#1f6b45"
  gap: "#8a5200"
  gap-soft: "#fbf1df"
  buy: "#b03427"
  buy-soft: "#fbecea"
  sell: "#1f56a0"
  sell-soft: "#e9f0fa"
typography:
  family: "Inter, Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  page-title: "30px / 700 on list pages"
  card-title: "14px / 650"
  control: "12px / 600"
  field-label: "11px / 600"
rounded:
  shared-control: "2px"
  shared-card: "0"
layout:
  header: "68px, sticky; menu button at <=1000px"
  price-strip: "below header, company pages only, sticky"
  content-max-width: "1280px"
  content-padding: "28px 24px 48px desktop; 16px 16px 32px on small screens"
components:
  button: "min-height 34px; 7px 12px padding; 2px radius"
  field-control: "min-height 38px; 8px 10px padding; 2px radius"
  card: "1px border with 2px navy top line; no content shadow"
---

# Carbon Bridge 디자인 규칙

이 문서는 현재 프런트엔드 코드의 디자인 기준을 기록하고, 이후 화면을 만들거나 수정할 때의 판단 규칙을 정한다. 위 frontmatter의 값은 현재 구현값이다. 아래에서 권장 규칙이라고 표시한 내용은 아직 모든 화면에 적용된 상태가 아니다. 원본 디자인 규칙의 구조만 참고했으며, 값과 설명은 카본브릿지 코드에서 확인했다.

## 기준 파일과 화면 범위

- 공통 색상: `frontend/src/styles/variables.css`
- 전역 글꼴, 기본 요소, 키보드 초점 테두리: `frontend/src/styles/global.css`
- 여러 화면이 함께 쓰는 모양: `frontend/src/styles/utilities.css`. 화면 틀 `u-page`, 제목 `u-page-title`·`u-detail-heading`, 탭 `u-tabs`, 검색 `u-search`, 목록 표 `u-table`, 행 전체 링크 `u-row-link`, 상자 `u-box`, 매수·매도 색 `u-buy`·`u-sell` 등이 있다. 새 화면은 이것부터 쓰고, 그 화면에서만 다른 값은 `*.module.css`에서 덮어쓴다. 그래서 `main.tsx`는 공통 CSS를 `App`보다 먼저 불러온다.
- 공통 UI: `frontend/src/components/ui/Ui.tsx`, `Ui.module.css`
- 화면 틀: `frontend/src/components/layout/`의 `AppShell`(기업), `AdminLayout`(관리자), `MainHeader`(위쪽 메뉴), `PriceStrip`(시세 줄). 메뉴 항목은 `navigation.ts`에 있다.
- 화면별 스타일: 각 페이지의 `*.module.css`. 로그인과 회원가입은 별도 레이아웃을 사용한다.

## Overview

카본브릿지는 대시보드, 매물 조회와 등록, 협상, 거래, 회사 인증, 고객지원, 관리 화면에서 수치와 상태를 빠르게 읽고 다음 작업을 선택하는 업무 도구다. 흰 바탕 위에 선으로 영역을 나누고, 진한 글씨로 정보의 우선순위를 만든다. 강조색은 남색 하나다. 녹색은 조건 일치, 합의 완료 같은 긍정 상태에만 쓴다.

기업 화면은 위쪽 메뉴, 시세 줄, 본문, 바닥글 순서다. 관리자 화면은 시세 줄이 없다. 메뉴와 본문은 모두 최대 1280px 안에서 왼쪽 끝을 맞춘다. 로그인 화면은 남색 소개 영역과 흰색 폼 영역으로 구성된 별도 진입 화면이다.

### 이름 붙인 규칙

- **선으로 구분하기**: 카드, 표, 필터 영역은 얇은 경계선과 여백으로 구분한다. 내용 카드에 그림자를 더하지 않는다.
- **굵은 선은 시작에만**: 표와 상자의 맨 위에만 `--line-top`을 긋고, 나머지 구분은 1px 선으로 한다.
- **숫자가 먼저 보이게**: 수량, 가격, 상태를 제목과 설명보다 쉽게 찾을 수 있게 배치한다. 단위와 기준 시점을 숫자 가까이에 둔다.
- **상태는 글자로도 말하기**: 색만으로 거래 상태, 검증 결과, 상승과 하락을 전달하지 않는다.

## Colors

CSS 변수의 원본은 `variables.css`다. 새 공통 색상은 이곳에 의미가 드러나는 이름으로 추가한다. 화면별 CSS에 이미 있는 직접 입력 색상은 현재 구현의 일부이며, 해당 화면을 손볼 때 공통 역할과 일치하는 값부터 변수로 정리한다.

- **배경과 표면**: 페이지 바탕과 카드는 모두 흰색이다. 표 머리글과 항목 이름 칸에는 `--color-surface-subtle`, 시세 줄과 선택한 행에는 `--color-accent-soft`를 쓴다.
- **글자**: 본문은 `--color-text`, 더 강한 제목은 `--color-text-strong`, 표 머리글은 `--color-heading`을 쓴다. `--color-muted`는 보조 설명용이다. 작은 글자의 실제 대비는 배경과 함께 확인한다.
- **경계**: 일반 구획은 `--color-border`, 표의 얕은 구분은 `--color-border-subtle`, 보조 버튼은 `--color-border-strong`, 입력 테두리는 `--color-border-input`을 쓴다.
- **남색**: `--color-accent`(`#14345f`)는 위쪽 메뉴 바탕, 기본 버튼, 선택한 탭, 표의 굵은 선, 링크에 쓴다. hover에는 `--color-accent-hover`를 쓴다. 남색 바탕 위의 글자는 `--color-on-accent`, 덜 중요한 글자는 `--color-on-accent-muted`, 구분선과 hover 바탕은 `--color-on-accent-soft`다.
- **의미 색**: 매수는 `--color-buy`(빨강), 매도는 `--color-sell`(파랑)이며 배지의 `buy`, `sell` tone으로 표시한다. 종가보다 높은 가격은 빨간 ▲, 낮은 가격은 파란 ▼로 같은 색을 쓴다. `--color-match`는 조건 일치와 완료, `--color-gap`은 삭제 확인 창의 경고에만 쓴다. 배지의 green, red, amber, purple은 상태의 의미에 맞춰 쓴다. 배지 색은 `Ui.module.css`에 정의되어 있다. 색을 다른 뜻으로 재사용할 때에는 새 의미를 먼저 정의한다.

### 권장 규칙

- 새로운 회색이나 남색을 임의의 16진수로 추가하기 전에 기존 변수가 같은 역할을 하는지 확인한다.
- 상태색에는 상태명을 함께 표시한다. 오류와 경고를 같은 색이나 같은 문구로 합치지 않는다.
- 본문에 쓰이는 흐린 회색, 특히 9~10px 텍스트는 대비와 실제 화면 가독성을 확인한다. 현재 코드의 모든 작은 글씨가 이 기준을 충족한다고 가정하지 않는다.

## Typography

전역 글꼴 목록은 Inter, Pretendard, 시스템 산세리프 순서다. 목록 화면의 제목은 30px, 카드 제목은 14px, 공통 버튼은 12px, 필드 레이블은 11px이다. 대시보드처럼 화면별로 더 조밀한 크기를 쓰는 곳이 있으므로 이 수치를 모든 페이지의 고정 계층으로 해석하지 않는다.

### 권장 규칙

- 한 화면에서 가장 중요한 제목은 하나의 `h1`로 표시한다. 카드와 섹션 제목은 내용의 계층에 맞는 제목 요소를 쓴다.
- 가격, 수량, 날짜, 단위가 함께 쓰일 때 숫자와 단위의 관계가 분명해야 한다. 비교하는 숫자 열은 정렬을 일관되게 한다.
- 새 화면에서는 9~10px 본문을 기본 크기로 삼지 않는다. 작은 레이블이 필요해도 모바일에서 읽히는지 확인한다.

## Layout and elevation

공통 카드는 1px 테두리와 헤더 구분선을 가진 평평한 표면이다. `--shadow-popover`는 알림 창과 계정 메뉴처럼 본문 위에 뜨는 요소에 사용한다. 공통 버튼과 입력의 모서리는 2px로 거의 직각에 가깝다. 둥근 카드, 큰 그림자, 두꺼운 테두리를 새 화면의 기본 장식으로 추가하지 않는다.

위쪽 메뉴는 높이 68px이고 스크롤해도 화면 위에 남는다. 현재 메뉴는 굵은 흰 글씨와 3px 밑줄로 표시한다. 1000px 이하에서는 메뉴 버튼을 눌러 아래로 펼치며 항목 높이는 48px이다. 오른쪽에는 알림과 계정 메뉴(기업 정보, 로그아웃)를 둔다. 시세 줄도 메뉴 바로 아래에 고정하고, 상품별 최근 종가와 전일 대비를 보여 주고, 실제 시세가 없으면 "(예시 데이터)"라고 적는다. 검색은 위쪽 메뉴가 아니라 각 목록 화면에 둔다.

앱 화면은 넓은 모니터에서 `zoom`으로 커진다. 화면을 새로 만들 때는 최상위 요소에 `zoom: var(--design-zoom, 1)`을 쓴다. 그러면 1440px 이하에서 지정한 px 그대로 보인다. 화면별 표처럼 폭이 필요한 내용은 가로 스크롤 또는 모바일 전용 배치를 설계한다.

## Components

### Buttons

공통 `Button`의 종류는 `primary`, `secondary`, `ghost`, `danger`다. 기본 높이는 최소 34px, 안쪽 여백은 7px 12px이다. `primary`는 주요 완료 동작, `secondary`는 일반 동작, `ghost`는 낮은 우선순위, `danger`는 위험한 동작에 쓴다. 버튼 문구는 결과를 알 수 있는 동사로 적는다. 버튼처럼 보이는 이동 동작은 의미에 맞는 링크나 버튼으로 구현한다.

### Fields

공통 `Field`는 위쪽 레이블, 입력 컨트롤, 선택적 힌트 순서다. 공통 입력은 최소 38px 높이와 2px 모서리를 쓰며 포커스에서 진한 테두리와 옅은 링이 나타난다. 필수 여부, 단위, 형식, 오류는 입력과 가까운 곳에 텍스트로 표시한다. 값을 잘못 넣으면 거래 의미가 바뀌는 항목은 임의로 채워 넣지 않는다.

### Cards, badges and empty states

`Card`와 `CardHeader`는 경계가 있는 정보 묶음에 사용한다. 중첩 카드는 기본 패턴으로 쓰지 않는다. `Badge`의 tone은 `neutral`, `green`, `red`, `amber`, `purple`, `buy`, `sell`이다. 상태의 뜻은 문구로도 표시한다. 결과가 없을 때는 `EmptyState`처럼 제목, 이유 또는 안내, 가능한 다음 동작을 보여 준다.

### Tables and data

목록 표는 상자 없이 굵은 윗선으로 시작하고, 머리글은 옅은 바탕에 굵은 글씨로 쓴다. 목록 위의 구분은 붙어 있는 네모 탭으로 만들고 선택한 탭을 남색으로 채운다. 매물 목록처럼 열 비교가 중요한 데이터에는 표를 쓴다. 표 머리글, 단위, 행 동작을 분명히 하고, 좁은 화면에서는 중요한 열을 숨기기보다 읽을 수 있는 가로 이동이나 별도 요약 배치를 선택한다. 클릭 가능한 행은 시각적 hover뿐 아니라 키보드로도 접근할 수 있어야 한다.

### Steps

합의한 거래의 상세 화면은 조건 합의, 계약, 배출권 이전, 대금 지급 순서를 보여 준다. 서비스가 확인하는 것은 조건 합의뿐이므로 나머지는 완료로 표시하지 않고 "두 기업이 직접 진행"이라고 적는다.

## Interaction and accessibility

현재 공통 버튼은 0.15초 색상 및 위치 변화를 사용한다. 새 움직임은 상태 변화를 이해하는 데 필요한 만큼만 쓴다. **권장 규칙:** `prefers-reduced-motion`에서 불필요한 전환을 줄인다. 현재 코드 전체에 이 처리가 적용되었다는 뜻은 아니다.

**권장 규칙:** 모든 인터랙티브 요소에 키보드 포커스가 보여야 한다. 입력의 현재 포커스 스타일을 다른 컨트롤에도 확장하고, 오류 메시지는 색 외에 문구와 접근 가능한 연결을 제공한다. 모바일에서는 버튼과 입력의 누르기 쉬운 크기를 확인한다.

## Do's and Don'ts

### Do

- 새 화면에서는 기존 CSS 변수와 `Ui.tsx`의 공통 컴포넌트를 먼저 확인한다.
- 대시보드, 매물, 협상, 거래처럼 데이터 밀도가 다른 화면에서도 제목, 필터, 결과, 작업의 순서를 분명히 한다.
- 데스크톱, 1000px 이하, 680px 이하 화면에서 내용의 넘침, 표의 읽기, 메뉴 동작을 확인한다.
- 상태 색을 사용할 때 텍스트와 함께 전달하고 작은 글씨의 대비를 확인한다.

### Don't

- 기존 변수와 같은 역할의 색을 화면마다 새 16진수로 만들지 않는다.
- 내용 카드에 큰 그림자나 강한 둥근 모서리를 습관적으로 추가하지 않는다.
- 색 또는 아이콘만으로 거래 상태와 오류를 설명하지 않는다.
- 좁은 화면에서 핵심 수치나 동작을 보이지 않게 없애지 않는다.

## 문서 유지 방법

공통 변수, 폰트, 버튼 종류, 레이아웃 기준을 바꾸면 이 문서의 frontmatter와 해당 설명을 함께 갱신한다. 화면 하나에서만 실험한 값은 공통 규칙으로 기록하지 않는다. `권장 규칙`을 코드에 적용했다면 표현을 현재 구현 기준으로 바꾸고 관련 파일을 적는다.
