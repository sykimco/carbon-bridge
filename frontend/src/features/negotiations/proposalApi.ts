import axios from 'axios';

export interface Proposal {
  id: number;
  roomId: number;
  proposerCompanyId: number;
  proposerCompanyName: string;
  quantity: number;
  unitPrice: string;
  createdAt: string;
}

export interface SubmitProposalResult {
  proposal: Proposal;
  agreed: boolean;
  agreementId: number | null;
}

export async function getProposals(roomId: number): Promise<Proposal[]> {
  const { data } = await axios.get<Proposal[]>(
    `/api/negotiations/${roomId}/proposals`,
    { withCredentials: true },
  );
  return data;
}

export async function submitProposal(
  roomId: number,
  quantity: number,
  unitPrice: string,
): Promise<SubmitProposalResult> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const { data } = await axios.post<SubmitProposalResult>(
    `/api/negotiations/${roomId}/proposals`,
    { quantity, unitPrice },
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );

  return data;
}