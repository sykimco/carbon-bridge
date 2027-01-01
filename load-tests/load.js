import http from "k6/http";
import { check } from "k6";
import { BASE, login } from "./auth.js";

const RPS = Number(__ENV.RPS || 10);
const USERS = 50;

// [이름, 비율, 주소] 비율의 합은 100
const REQUESTS = [
  ["negotiations", 45, () => "/api/negotiations"],
  ["market", 15, () => "/api/listings"],
  ["listing", 10, (data) => `/api/listings/${pick(data.listingIds)}`],
  ["notifications", 15, () => "/api/notifications/unread"],
  ["restrictions", 5, () => "/api/companies/me/moderation/restrictions"],
  ["my_listings", 5, () => "/api/listings/mine"],
  ["me", 5, () => "/api/auth/me"],
];

const thresholds = {
  // 전체 p95가 500ms를 넘으면 실패, 2초를 넘으면 바로 중단한다.
  "http_req_duration{phase:measure}": [
    "p(95)<=500",
    { threshold: "p(95)<=2000", abortOnFail: true, delayAbortEval: "30s" },
  ],
  "http_req_failed{phase:measure}": [
    "rate<0.01",
    { threshold: "rate<0.05", abortOnFail: true, delayAbortEval: "30s" },
  ],
  dropped_iterations: ["count==0"],
};
// API별 결과도 따로 출력한다.
for (const [name] of REQUESTS) {
  thresholds[`http_req_duration{name:${name}}`] = ["p(95)<=500"];
}

export const options = {
  setupTimeout: "2m",
  summaryTrendStats: ["med", "p(95)", "p(99)", "max", "count"],
  scenarios: {
    api_load: {
      executor: "constant-arrival-rate",
      rate: RPS,
      timeUnit: "1s",
      duration: __ENV.DURATION || "5m",
      preAllocatedVUs: Math.max(50, RPS * 3),
      maxVUs: Math.max(50, RPS * 3),
    },
  },
  thresholds,
};

// 본 측정 전에 50명을 로그인시킨다.
export function setup() {
  const cookies = [];
  for (let number = 1; number <= USERS; number += 1)
    cookies.push(login(number));

  const listings = http
    .get(`${BASE}/api/listings`, {
      headers: { Cookie: cookies[0] },
      tags: { phase: "setup", name: "setup" },
    })
    .json();
  return { cookies, listingIds: listings.map((listing) => listing.id) };
}

export default function (data) {
  const [name, , path] = chooseRequest();
  const response = http.get(BASE + path(data), {
    headers: { Cookie: pick(data.cookies) },
    tags: { phase: "measure", name },
  });
  check(response, { "응답 상태 200": (res) => res.status === 200 });
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function chooseRequest() {
  let point = Math.random() * 100;
  for (const request of REQUESTS) {
    point -= request[1];
    if (point < 0) return request;
  }
  return REQUESTS[0];
}
