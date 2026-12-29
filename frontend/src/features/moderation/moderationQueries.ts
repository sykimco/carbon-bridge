import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import type { ReportViolationType } from '../reports/reportApi';

interface CompanyRestriction {
  id: number;
  violationType: ReportViolationType;
  points: number;
  endsAt: string;
  revokedAt: string | null;
  active: boolean;
  appeal: {
    id: number;
    status: 'PENDING' | 'RESOLVED';
    decision: 'UPHELD' | 'CHANGED' | 'OVERTURNED' | null;
    reviewNote: string | null;
    reviewedAt: string | null;
  } | null;
}

export function useMyModerationRestrictions(companyId?: number) {
  return useQuery({
    queryKey: ['moderation', 'my-restrictions', companyId],
    enabled: companyId !== undefined,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data } = await axios.get<CompanyRestriction[]>(
        '/api/companies/me/moderation/restrictions',
        { withCredentials: true },
      );
      return data;
    },
  });
}
