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
| 관리자 위반 확정 | `POST /api/admin/reports/{id}/confirm-incident` |
| AI 상태와 판정 취소 | `GET /api/admin/reports/ai-status`, `POST /api/admin/reports/{id}/cancel-ai-decision` |
| 기업 이의제기 접수 | `POST /api/companies/me/moderation/restrictions/{restrictionId}/appeals` |
| 관리자 이의제기 재심 | `GET /api/admin/moderation/appeals`, `POST /api/admin/moderation/appeals/{id}/uphold`, `POST /api/admin/moderation/appeals/{id}/overturn`, `POST /api/admin/moderation/appeals/{id}/change` |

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

신고 요청의 `targetMessageId`는 선택 값이며, 같은 방에서 상대 기업이 보낸 메시지여야 합니다. 신고는 AI 서버를 호출하지 않고 저장하고, 조사는 커밋 뒤에 시작합니다. Ollama 조사는 대화가 4,000토큰 이하면 전체를 보고, 초과하면 선택한 메시지 주변을 봅니다. 선택하지 않았으면 상대 기업의 마지막 메시지 주변을 봅니다. 선택한 메시지가 잘못된 경우 `400`을 반환합니다. 모든 신고 유형이 동일한 조사를 거치며, 위반 유형별 근거 ID는 관리자 신고 상세의 `aiAnalysis.ollamaResult.findings`에 반환합니다.

검토를 시작한 관리자는 `confirm-incident`에 같은 사건에서 확정한 유형을 `{"confirmedTypes":["ADVERTISING_SPAM"]}` 형식으로 보냅니다. 최초 확정은 정책 결과와 `200`, 이미 점수를 부과한 사건은 `204`를 반환합니다. 검토 상태나 근거가 확정 조건을 충족하지 않으면 `409`를 반환합니다.

기업은 본인의 제재에 `{"reason":"이의제기 사유"}`를 보내 이의를 제기합니다. 만료된 제재도 접수할 수 있습니다. 접수에 성공하면 `201`과 이의제기 ID, 제재 ID, `PENDING` 상태, 접수 시각을 반환합니다. 타사 제재나 존재하지 않는 제재는 `404`, 같은 제재에 대한 중복 접수는 `409`를 반환합니다.

`GET /api/companies/me/moderation/restrictions`는 각 제재의 `appeal`에 접수 번호, 진행 상태, 재심 결정과 사유, 처리 시각을 반환합니다. 이의제기가 없으면 `appeal`은 `null`입니다.

관리자는 이의제기 목록에서 신청 사유와 기존 제재 정보를 확인하고, `uphold`에 `{"note":"판정 유지 사유"}`를 보낼 수 있습니다. 성공하면 `200`과 `RESOLVED` 상태, `UPHELD` 결정, 처리 시각을 반환합니다. 이미 재심을 마친 신청은 `409`를 반환합니다.

`overturn`에 판정 취소 사유를 보내면 해당 위반 점수를 무효화하고 관련 활성 제재를 재평가합니다. 성공하면 `200`과 `RESOLVED` 상태, `OVERTURNED` 결정, 처리 시각을 반환합니다.

`change`에는 `{"correctedType":"ADVERTISING_SPAM","note":"판정 변경 사유"}`를 보냅니다. 기존 사건의 위반 유형과 점수를 정정하고 관련 활성 제재를 다시 계산합니다. 성공하면 `200`과 `RESOLVED` 상태, `CHANGED` 결정, 처리 시각을 반환합니다.
