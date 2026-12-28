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

/** 응답에는 내 기업 이름이 없어서, 매도 기업이 상대인지로 내 입장을 구한다. */
export const isMySale = (trade: TradeAgreement) =>
  trade.sellerCompanyName !== trade.counterpartyCompanyName;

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