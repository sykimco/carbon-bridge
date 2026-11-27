import axios from "axios";

export interface SignupRequest {
  companyName: string;
  businessRegistrationNumber: string;
  managerName: string;
  email: string;
  password: string;
}

export async function signup(data: SignupRequest): Promise<void> {
  await axios.post('/api/auth/register', data, {
    withCredentials: true,
  });
}