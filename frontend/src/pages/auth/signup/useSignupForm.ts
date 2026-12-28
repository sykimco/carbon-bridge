import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useSignup } from '../../../features/auth/authQueries';

import { checkUnavailable, toSignupErrors } from './signupErrors';
import {
  emptySignupValues,
  isBusinessField,
  toBusinessCheckRequest,
  toSignupRequest,
  validateBusiness,
  validateSignup,
  type SignupErrors,
  type SignupValues,
} from './signupFields';
import { useBusinessCheck } from './useBusinessCheck';

const hasErrors = (errors: SignupErrors) => Object.keys(errors).length > 0;

/** 입력값과 오류를 들고, 검사 → 사업자 확인 → 가입 순서로 진행한다. */
export function useSignupForm() {
  const navigate = useNavigate();
  const signup = useSignup();
  const [values, setValues] = useState(emptySignupValues);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  /** 확인이나 제출이 막힌 횟수. 바뀔 때마다 첫 오류 칸으로 옮긴다. */
  const [failedAttempts, setFailedAttempts] = useState(0);
  const { check, verify } = useBusinessCheck(toBusinessCheckRequest(values));

  const fail = (nextErrors: SignupErrors) => {
    setErrors(nextErrors);
    setFailedAttempts((count) => count + 1);
  };

  const change = (name: keyof SignupValues, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors(({ owner, ...current }) => ({
      ...current,
      owner: isBusinessField(name) ? undefined : owner,
      [name]: undefined,
      form: undefined,
    }));
  };

  const checkBusiness = async () => {
    const invalid = validateBusiness(values);
    if (hasErrors(invalid)) return fail({ ...errors, ...invalid });
    if ((await verify()).status === 'rejected') setFailedAttempts((count) => count + 1);
  };

  const submit = async () => {
    const invalid = validateSignup(values);
    if (hasErrors(invalid)) return fail(invalid);

    setErrors({});
    setSubmitting(true);
    try {
      const checked = await verify();
      // 거절된 이유는 check에 들어 있다. 조회 장애는 회원가입 버튼 옆에도 알린다.
      if (checked.status === 'rejected') return fail({});
      if (checked.status === 'unavailable') return fail({ form: checkUnavailable });

      await signup.mutateAsync(toSignupRequest(values));
      navigate('/login', {
        replace: true,
        state: { message: '회원가입을 마쳤습니다. 로그인해 주세요.' },
      });
    } catch (error) {
      fail(toSignupErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  return {
    values,
    errors: check.status === 'rejected' ? { ...errors, ...check.errors } : errors,
    change,
    check,
    checkBusiness,
    submit,
    submitting,
    failedAttempts,
  };
}
