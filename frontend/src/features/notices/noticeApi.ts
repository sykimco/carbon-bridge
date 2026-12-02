import axios from 'axios';

export interface Notice {
  id: number;
  title: string;
  body: string;
  important: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoticeInput = Pick<Notice, 'title' | 'body' | 'important'>;

async function csrfHeaders() {
  const { data } = await axios.get<{
    token: string;
    headerName: string;
  }>('/api/auth/csrf', { withCredentials: true });

  return { [data.headerName]: data.token };
}

export async function getNotices(): Promise<Notice[]> {
  const { data } = await axios.get<Notice[]>('/api/notices', {
    withCredentials: true,
  });
  return data;
}

export async function getNotice(id: number): Promise<Notice> {
  const { data } = await axios.get<Notice>(`/api/notices/${id}`, {
    withCredentials: true,
  });
  return data;
}

export async function createNotice(input: NoticeInput): Promise<Notice> {
  const { data } = await axios.post<Notice>('/api/admin/notices', input, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
  return data;
}

export async function updateNotice(
  id: number,
  input: NoticeInput,
): Promise<Notice> {
  const { data } = await axios.put<Notice>(
    `/api/admin/notices/${id}`,
    input,
    { withCredentials: true, headers: await csrfHeaders() },
  );
  return data;
}

export async function deleteNotice(id: number): Promise<void> {
  await axios.delete(`/api/admin/notices/${id}`, {
    withCredentials: true,
    headers: await csrfHeaders(),
  });
}