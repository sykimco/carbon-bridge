import type { BusinessCheckRequest, BusinessCheckResult } from '../../../features/auth/authApi';
import { useCheckBusiness } from '../../../features/auth/authQueries';

import { toBusinessErrors } from './signupErrors';
import { businessFields, type SignupErrors } from './signupFields';

export type BusinessCheck =
  | { status: 'idle' | 'checking' | 'unavailable' }
  | { status: 'confirmed'; verified: boolean }
  | { status: 'rejected'; errors: SignupErrors };

const toConfirmedCheck = ({ verified }: BusinessCheckResult): BusinessCheck => ({
  status: 'confirmed',
  verified,
});

function toFailedCheck(error: unknown): BusinessCheck {
  const errors = toBusinessErrors(error);
  return errors ? { status: 'rejected', errors } : { status: 'unavailable' };
}

/** 국세청 확인 상태. 확인한 뒤 네 값 중 하나라도 고치면 이전 결과는 자동으로 버려진다. */
export function useBusinessCheck(request: BusinessCheckRequest) {
  const mutation = useCheckBusiness();
  const { variables: checked } = mutation;

  const result = (): BusinessCheck => {
    if (!checked || businessFields.some((name) => checked[name] !== request[name])) {
      return { status: 'idle' };
    }
    if (mutation.isPending) return { status: 'checking' };
    if (mutation.isSuccess) return toConfirmedCheck(mutation.data);
    return toFailedCheck(mutation.error);
  };
  const check = result();

  return {
    check,
    /** 가입할 수 있는 사업자인지 확인한다. 이미 확인한 값이면 다시 묻지 않는다. */
    verify: async (): Promise<BusinessCheck> => {
      if (check.status === 'confirmed') return check;
      return mutation.mutateAsync(request).then(toConfirmedCheck, toFailedCheck);
    },
  };
}
