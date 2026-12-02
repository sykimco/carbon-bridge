import axios from 'axios';

export interface NotificationItem {
  id: number;
  type: 'NEGOTIATION_REQUEST' | 'NEGOTIATION_ACCEPTED' | 'CHAT_MESSAGE' | 'PROPOSAL_SUBMITTED' | 'CONSENT_GIVEN' | 'AGREEMENT_COMPLETED'|'INQUIRY_ANSWERED';
  roomId: number | null;
  chatMessageId: number | null;
  proposalId: number | null;
  companyName: string;
  text: string;
  inquiryId: number | null;
  createdAt: string;
}

async function csrfHeaders() {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function getUnreadNotifications(): Promise<NotificationItem[]> {
  const { data } = await axios.get<NotificationItem[]>(
    '/api/notifications/unread',
    { withCredentials: true },
  );
  return data;
}

export async function markNotificationRead(id: number): Promise<void> {
  await axios.post(
    `/api/notifications/${id}/read`,
    null,
    { withCredentials: true, headers: await csrfHeaders() },
  );
}

export async function markAllNotificationsRead(): Promise<void> {
  await axios.post(
    '/api/notifications/read-all',
    null,
    { withCredentials: true, headers: await csrfHeaders() },
  );
}

export async function markRoomMessagesRead(
  roomId: number,
  messageIds: number[],
): Promise<void> {
  await axios.post(
    `/api/notifications/rooms/${roomId}/read`,
    { messageIds },
    { withCredentials: true, headers: await csrfHeaders() },
  );
}

export async function markRoomProposalsRead(
  roomId: number,
  proposalIds: number[],
): Promise<void> {
  await axios.post(
    `/api/notifications/rooms/${roomId}/proposals/read`,
    { proposalIds },
    { withCredentials: true, headers: await csrfHeaders() },
  );
}
