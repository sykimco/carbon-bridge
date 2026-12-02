import axios from 'axios';

export interface InquiryReply {
  id: number;
  body: string;
  createdAt: string;
}

export interface Inquiry {
  id: number;
  companyName: string;
  category: string;
  title: string;
  body: string;
  status: 'PENDING' | 'ANSWERED';
  createdAt: string;
  replies: InquiryReply[];
}

export interface CreateInquiryRequest {
  category: string;
  title: string;
  body: string;
}

async function csrfHeaders() {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function createInquiry(
  request: CreateInquiryRequest,
): Promise<Inquiry> {
  const { data } = await axios.post<Inquiry>(
    '/api/inquiries',
    request,
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

export async function getMyInquiries(): Promise<Inquiry[]> {
  const { data } = await axios.get<Inquiry[]>(
    '/api/inquiries',
    { withCredentials: true },
  );
  return data;
}

export async function getMyInquiry(id: number): Promise<Inquiry> {
  const { data } = await axios.get<Inquiry>(
    `/api/inquiries/${id}`,
    { withCredentials: true },
  );
  return data;
}

export async function getAdminInquiries(): Promise<Inquiry[]> {
  const { data } = await axios.get<Inquiry[]>(
    '/api/admin/inquiries',
    { withCredentials: true },
  );
  return data;
}

export async function answerInquiry(
  id: number,
  body: string,
): Promise<Inquiry> {
  const { data } = await axios.post<Inquiry>(
    `/api/admin/inquiries/${id}/replies`,
    { body },
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}