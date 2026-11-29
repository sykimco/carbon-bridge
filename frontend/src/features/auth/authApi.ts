import axios from 'axios';

export interface SignupRequest {
  companyName: string;
  businessRegistrationNumber: string;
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
  role: 'COMPANY' | 'ADMIN';
}

export type UserRole = AuthUser['role'];

export function routeForRole(role: UserRole) {
  return role === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
}

export async function signup(data: SignupRequest): Promise<void> {
  const csrf = await axios.get<{ token: string; headerName: string }>(
    '/api/auth/csrf',
    { withCredentials: true },
  );

  await axios.post('/api/auth/register', data, {
    withCredentials: true,
    headers: {
      [csrf.data.headerName]: csrf.data.token,
    },
  });
}

export async function login(data: LoginRequest): Promise<AuthUser> {
    const { data: csrf } = await axios.get<{ token: string; headerName: string }>(
    '/api/auth/csrf',
    { withCredentials: true },
  );

  const response = await axios.post<AuthUser>('/api/auth/login', data, {
    withCredentials: true,
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  return response.data;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await axios.get<AuthUser>('/api/auth/me', { withCredentials: true });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null;
    throw error;
  }
}

export async function logout(): Promise<void> {
  const { data: csrf } = await axios.get<{ token: string; headerName: string }>(
    '/api/auth/csrf',
    { withCredentials: true },
  );

  await axios.post('/api/auth/logout', undefined, {
    withCredentials: true,
    headers: { [csrf.headerName]: csrf.token },
  });
}
