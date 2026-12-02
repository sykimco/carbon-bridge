import axios from 'axios';

export interface TradeAgreement {
  id: number;
  negotiationId: number;
  listingId: number;
  listingTitle: string;
  sellerCompanyName: string;
  buyerCompanyName: string;
  counterpartyCompanyName: string;
  vintageYear: number;
  quantity: number;
  unitPrice: string;
  totalAmount: string;
  agreedAt: string;
}

export async function getMyTrades(): Promise<TradeAgreement[]> {
  const { data } = await axios.get<TradeAgreement[]>('/api/trades', {
    withCredentials: true,
  });
  return data;
}

export async function getTrade(id: number): Promise<TradeAgreement> {
  const { data } = await axios.get<TradeAgreement>(`/api/trades/${id}`, {
    withCredentials: true,
  });
  return data;
}