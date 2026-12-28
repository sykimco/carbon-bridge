import axios from "axios";

/** 국세청과 대조하는 네 값. 개업일자는 yyyyMMdd다. */
export interface BusinessCheckRequest {
  companyName: string;
  businessRegistrationNumber: string;
  representativeName: string;
  businessStartDate: string;
}

export interface SignupRequest extends BusinessCheckRequest {
  managerName: string;
  managerPhone: string;
  email: string;
  password: string;
}

/** verified면 할당 명단에 있어 가입할 때 바로 인증된 기업이 된다. */
export interface BusinessCheckResult {
  verified: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  role: "COMPANY" | "ADMIN";
}

export type UserRole = AuthUser["role"];

export function routeForRole(role: UserRole) {
  return role === "ADMIN" ? "/admin/dashboard" : "/dashboard";
}

async function csrfHeaders() {
  const { data } = await axios.get<{ token: string; headerName: string }>(
    "/api/auth/csrf",
    { withCredentials: true },
  );

  return { [data.headerName]: data.token };
}

export async function signup(data: SignupRequest): Promise<void> {
  await axios.post("/api/auth/register", data, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
}

/** 가입할 수 없는 사업자면 이유가 담긴 오류를 던진다. */
export async function checkBusiness(
  data: BusinessCheckRequest,
): Promise<BusinessCheckResult> {
  const response = await axios.post<BusinessCheckResult>(
    "/api/auth/business/check",
    data,
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return response.data;
}

export async function login(data: LoginRequest): Promise<AuthUser> {
  const response = await axios.post<AuthUser>("/api/auth/login", data, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });

  return response.data;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await axios.get<AuthUser>("/api/auth/me", {
      withCredentials: true,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401)
      return null;
    throw error;
  }
}

export async function logout(): Promise<void> {
  await axios.post("/api/auth/logout", undefined, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
}
