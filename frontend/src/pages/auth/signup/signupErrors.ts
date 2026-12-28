import axios from 'axios';

import type { Message } from '../component/FormMessage';

import { invalidBusinessNumber, type SignupErrors } from './signupFields';

interface SignupFailure {
  field: keyof SignupErrors;
  message: Message;
}

export const checkUnavailable: Message = {
  title: '지금은 국세청 조회가 안 됩니다.',
  detail: '입력한 내용은 그대로 있습니다. 잠시 후 다시 눌러 주세요.',
};

const businessNumber = (title: string, detail?: string): SignupFailure => ({
  field: 'businessRegistrationNumber',
  message: { title, detail },
});

/** 서버가 보낸 code마다 어느 칸에 무엇을 보여줄지 정한다. */
const failures: Record<string, SignupFailure> = {
  INVALID_BUSINESS_NUMBER: { field: 'businessRegistrationNumber', message: invalidBusinessNumber },
  BUSINESS_NOT_REGISTERED: businessNumber(
    '국세청에 등록되지 않은 번호입니다.',
    '사업자등록증을 보고 번호를 다시 입력해 주세요.',
  ),
  BUSINESS_SUSPENDED: businessNumber(
    '휴업 중인 사업자입니다.',
    '영업 중인 사업자만 가입할 수 있습니다.',
  ),
  BUSINESS_CLOSED: businessNumber('폐업한 사업자입니다.', '영업 중인 사업자만 가입할 수 있습니다.'),
  DUPLICATE_BUSINESS_NUMBER: businessNumber(
    '이미 가입한 사업자입니다.',
    '기존 계정으로 로그인해 주세요.',
  ),
  BUSINESS_INFO_MISMATCH: {
    field: 'owner',
    message: {
      title: '대표자명이나 개업일자가 등록 정보와 다릅니다.',
      detail: '사업자등록증과 똑같이 입력해 주세요.',
    },
  },
  BUSINESS_NAME_MISMATCH: {
    field: 'companyName',
    message: {
      title: '기업명이 등록 정보와 다릅니다.',
      detail: '사업자등록증과 똑같이 입력해 주세요.',
    },
  },
  DUPLICATE_EMAIL: { field: 'email', message: { title: '이미 사용 중인 이메일입니다.' } },
};

const codeOf = (error: unknown) =>
  axios.isAxiosError<{ code?: string }>(error) ? error.response?.data?.code : undefined;

/** 사업자 정보가 거절된 이유. 조회 자체를 못 했으면 null이다. */
export function toBusinessErrors(error: unknown): SignupErrors | null {
  const failure = failures[codeOf(error) ?? ''];
  return failure ? { [failure.field]: failure.message } : null;
}

export function toSignupErrors(error: unknown): SignupErrors {
  const code = codeOf(error) ?? '';
  if (code === 'BUSINESS_CHECK_UNAVAILABLE') return { form: checkUnavailable };
  const failure = failures[code];
  return failure
    ? { [failure.field]: failure.message }
    : { form: { title: '가입하지 못했습니다.', detail: '잠시 후 다시 시도해 주세요.' } };
}
