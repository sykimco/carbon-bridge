import axios from 'axios';

export interface ChatRoom {
  id: number;
  listingId: number;
  listingTitle: string;
  counterpartyCompanyName: string;
  counterpartyVerified: boolean;
  myCompanyId: number;
  myCompanyName: string;
  sellerCompanyName: string;
  buyerCompanyName: string;
  sellerIsMe: boolean;
  vintageYear: number;
  listingQuantity: number;
  listingUnitPrice: number;
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'AGREED' | 'CLOSED';
}

export interface ChatMessage {
  id: number;
  negotiationId: number;
  senderCompanyId: number;
  senderCompanyName: string;
  content: string;
  createdAt: string;
}

export async function getChatRoom(roomId: number): Promise<ChatRoom> {
  const response = await axios.get<ChatRoom>(
    `/api/negotiations/${roomId}/chat`,
    { withCredentials: true },
  );
  return response.data;
}

export async function getChatMessages(roomId: number): Promise<ChatMessage[]> {
  const response = await axios.get<ChatMessage[]>(
    `/api/negotiations/${roomId}/chat/messages`,
    { withCredentials: true },
  );
  return response.data;
}
