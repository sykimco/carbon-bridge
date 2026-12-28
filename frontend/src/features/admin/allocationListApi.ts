import axios from 'axios';

export interface AllocationCompany {
  id: number;
  companyName: string;
  industry: string;
}

export async function searchAllocationList(name: string): Promise<AllocationCompany[]> {
  const { data } = await axios.get<AllocationCompany[]>('/api/admin/allocation-companies', {
    params: { name },
    withCredentials: true,
  });
  return data;
}
