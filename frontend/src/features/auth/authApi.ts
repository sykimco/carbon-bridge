import axios from "axios";

/** 국세청과 대조하는 세 값. 개업일자는 yyyyMMdd다. */
export interface BusinessCheckRequest {
  businessRegistrationNumber: string;
  representativeName: string;
  businessStartDate: string;
}

export interface SignupRequest extends BusinessCheckRequest {
  companyName: string;
  managerName: string;
  managerPhone: string;
  email: string;
  password: string;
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

/** 가입할 수 있는 사업자면 그냥 끝나고, 아니면 이유가 담긴 오류를 던진다. */
export async function checkBusiness(data: BusinessCheckRequest): Promise<void> {
  await axios.post("/api/auth/business/check", data, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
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
