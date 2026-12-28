# API 문서

## 인증과 권한

Spring Boot REST API의 기본 경로는 `/api`입니다. 브라우저는 세션 쿠키를 유지하고, 상태를 변경하는 요청에는 `GET /api/auth/csrf`가 반환한 `headerName`과 `token`을 헤더에 넣습니다. 회원가입과 로그인에도 CSRF 토큰이 필요합니다. `/api/admin/**`는 관리자만 사용할 수 있으며, 협의방·매물·문의 같은 리소스는 서버에서 참여 여부나 소유권을 확인합니다. [보안 설정](../../backend/src/main/java/com/carbonbridge/global/security/SecurityConfig.java)

`POST /api/auth/business/check`는 `companyName`, `businessRegistrationNumber`, `representativeName`, `businessStartDate`(`yyyyMMdd`)로 가입할 수 있는 사업자인지 확인합니다. 가입할 수 있으면 `200`과 `{ "verified": boolean }`을 반환하고, `verified`는 배출권 할당 명단에 있는 기업인지를 뜻합니다. 이미 가입한 번호면 `409`, 미등록·휴업·폐업이거나 정보가 다르면 `422`, 요청이 많으면 `429`, 국세청 API를 쓸 수 없으면 `503`을 반환합니다. 실패 응답의 `code`로 이유를 구분합니다. 로그인 전에 호출하므로 CSRF 토큰이 필요합니다.

`POST /api/auth/register`는 기존 가입 정보와 함께 `representativeName`, `businessStartDate`(`yyyyMMdd`)를 받습니다. 서버에서 국세청 사업자정보를 대조한 뒤 계속사업자인 경우에만 계정을 생성하고 `201 Created`를 반환합니다. 정보 불일치 또는 휴·폐업은 `422`, 외부 API를 사용할 수 없으면 `503`을 반환합니다. 기업명까지 확인된 기업이 할당 명단에 있으면 인증 상태가 `APPROVED`, 없으면 `NONE`으로 시작합니다.

할당 명단은 `backend/src/main/resources/allocation/allocation-list.csv`(UTF-8)이며 서버가 켜질 때 한 번 읽습니다. 명단이 바뀌면 파일을 교체하고 서버를 다시 켭니다.

## 주요 REST 경로

| 기능 | 메서드와 경로 |
| --- | --- |
| 세션·계정 | `GET /api/auth/csrf`, `POST /api/auth/business/check`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| 내 기업 정보 | `GET /api/companies/me`, `PATCH /api/companies/me/manager` |
| 거래 매물 | `GET /api/listings`, `GET /api/listings/mine`, `GET /api/listings/{id}`, `POST /api/listings`, `PUT /api/listings/{id}`, `DELETE /api/listings/{id}` |
| 협의 요청·관리 | `POST /api/listings/{listingId}/negotiations`, `GET /api/listings/{listingId}/negotiations/mine`, `GET /api/negotiations`, `POST /api/negotiations/{id}/accept`, `POST /api/negotiations/{id}/reject`, `DELETE /api/negotiations/{id}` |
| 채팅 이력 | `GET /api/negotiations/{roomId}/chat`, `GET /api/negotiations/{roomId}/chat/messages` |
| 조건 제안과 동의 | `GET`·`POST /api/negotiations/{roomId}/proposals`, `GET`·`POST /api/negotiations/{roomId}/proposals/consent` |
| 합의 내역 | `GET /api/trades`, `GET /api/trades/{id}` |
| 알림 | `GET /api/notifications/unread`, `POST /api/notifications/{notificationId}/read`, `POST /api/notifications/read-all` |
| 공지·문의 | `GET /api/notices`, `GET /api/notices/{id}`, `GET`·`POST /api/inquiries`, `GET /api/inquiries/{id}` |
| 상대 기업 신고 | `POST /api/negotiations/{roomId}/reports` |
| 기업 인증 신청 | `POST /api/companies/me/verification` (`multipart/form-data`, `document`에 PDF 1개, 최대 10MB) |
| 기업 인증 처리 | `PATCH /api/admin/companies/{id}/verification`, `GET /api/admin/companies/{id}/verification/document` |
| 할당 명단 검색 | `GET /api/admin/allocation-companies?name=` |
| 매물 비공개·삭제 | `POST /api/admin/listings/{id}/hide`, `POST /api/admin/listings/{id}/show`, `DELETE /api/admin/listings/{id}` |
| 관리자 조회 | `GET /api/admin/companies`, `GET /api/admin/companies/{id}`, `GET /api/admin/listings`, `GET /api/admin/listings/{id}` |
| 관리자 공지·문의 | `POST /api/admin/notices`, `PUT`·`DELETE /api/admin/notices/{id}`, `GET /api/admin/inquiries`, `POST /api/admin/inquiries/{id}/replies` |
| 관리자 신고 검토 | `GET /api/admin/reports`, `GET /api/admin/reports/{id}`, `POST /api/admin/reports/{id}/review`, `POST /api/admin/reports/{id}/resolution` |

### 예시 · 거래 조건 동의

`POST /api/negotiations/17/proposals/consent` 요청에는 현재 제안 두 건의 ID를 보냅니다.

```json
{"ownProposalId": 41, "otherProposalId": 42}
```

한쪽만 동의한 경우의 응답 예시입니다.

```json
{
  "termsMatch": true,
  "myConsent": true,
  "theirConsent": false,
  "agreed": false,
  "agreementId": null,
  "agreedQuantity": null,
  "agreedUnitPrice": null,
  "agreedAt": null
}
```

요청한 제안이 양측의 최신 제안과 일치하고 수량·단가가 같아야 동의할 수 있습니다. 이후 다른 쪽도 같은 조건에 동의하면 합의가 기록됩니다. 같은 제안에 중복 동의하거나 제안이 변경됐거나 협의가 종료된 경우 `409 Conflict`를 반환합니다. [제안·동의 컨트롤러](../../backend/src/main/java/com/carbonbridge/negotiation/controller/ProposalController.java) · [합의 서비스](../../backend/src/main/java/com/carbonbridge/negotiation/service/ConsentService.java)

## 실시간 채팅과 AI 추론

기업 계정은 `/ws`에 STOMP로 연결합니다. 채팅 발송 경로는 `/app/chat/{roomId}/send`이고, 메시지는 `/user/queue/chat`으로 전달됩니다. 알림과 협의 상태 이벤트는 각각 `/user/queue/notifications`, `/user/queue/negotiations`로 수신합니다. [WebSocket 설정](../../backend/src/main/java/com/carbonbridge/chat/config/ChatWebSocketConfig.java)

신고 분석은 Spring Boot가 별도 FastAPI 서비스의 `POST /predict`를 호출합니다. 모델 준비 확인과 요청 형식은 [AI 연동 문서](../../ai-review/README.md#9-carbon-bridge-연동)에 있습니다.
