import axios from 'axios';

export interface ConsentState {
  termsMatch: boolean;
  myConsent: boolean;
  theirConsent: boolean;
  agreed: boolean;
  agreementId: number | null;
  agreedQuantity: number | null;
  agreedUnitPrice: string | null;
  agreedAt: string | null;
}

export async function getConsentState(roomId: number): Promise<ConsentState> {
  const { data } = await axios.get<ConsentState>(
    `/api/negotiations/${roomId}/proposals/consent`,
    { withCredentials: true },
  );
  return data;
}

export async function giveConsent(
  roomId: number,
  ownProposalId: number,
  otherProposalId: number,
): Promise<ConsentState> {
  const { data: csrf } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  const { data } = await axios.post<ConsentState>(
    `/api/negotiations/${roomId}/proposals/consent`,
    { ownProposalId, otherProposalId },
    {
      withCredentials: true,
      headers: { [csrf.headerName]: csrf.token },
    },
  );
  return data;
}
