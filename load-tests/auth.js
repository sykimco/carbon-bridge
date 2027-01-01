import http from "k6/http";

export const BASE = __ENV.BASE_URL || "http://127.0.0.1:8081";

// 실제 로그인 API와 CSRF 검사를 그대로 거친 뒤, 이후 요청에 쓸 쿠키를 돌려준다.
export function login(number) {
  const email = `bench-company-${String(number).padStart(4, "0")}@example.invalid`;
  const jar = new http.CookieJar(); // 사용자끼리 쿠키가 섞이지 않게 따로 만든다
  const tags = { phase: "setup", name: "login" };

  const csrf = http.get(`${BASE}/api/auth/csrf`, { jar, tags }).json();
  const response = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email, password: __ENV.LOAD_PASSWORD }),
    {
      jar,
      tags,
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
    },
  );

  if (response.status !== 200) {
    throw new Error(`${email} 로그인 실패: ${response.status}`);
  }
  return `JSESSIONID=${response.cookies.JSESSIONID[0].value}`;
}
