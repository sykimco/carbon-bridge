import http from "k6/http";
import { check } from "k6";
import { BASE, login } from "./auth.js";

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: { checks: ["rate==1"] },
};

export default function () {
  const headers = { Cookie: login(1) };
  const paths = [
    "/api/auth/me",
    "/api/negotiations",
    "/api/listings",
    "/api/listings/mine",
    "/api/notifications/unread",
    "/api/companies/me/moderation/restrictions",
  ];

  for (const path of paths) {
    const response = http.get(BASE + path, { headers });
    console.log(
      path,
      response.status,
      `${Math.round(response.timings.duration)}ms`,
    );
    check(response, { "응답 상태 200": (res) => res.status === 200 });
  }
}
