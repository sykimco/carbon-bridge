import axios from 'axios';

interface AppealReceipt {
  id: number;
  restrictionId: number;
  status: 'PENDING';
  submittedAt: string;
}

export async function submitModerationAppeal(
  restrictionId: number,
  reason: string,
): Promise<AppealReceipt> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const { data } = await axios.post<AppealReceipt>(
    `/api/companies/me/moderation/restrictions/${restrictionId}/appeals`,
    { reason },
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );

  return data;
}
