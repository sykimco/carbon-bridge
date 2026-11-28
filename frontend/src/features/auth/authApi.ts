import axios from 'axios';

export interface SignupRequest {
  companyName: string;
  businessRegistrationNumber: string;
  managerName: string;
  managerPhone: string;
  email: string;
  password: string;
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