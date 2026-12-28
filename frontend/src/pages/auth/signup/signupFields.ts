import type { BusinessCheckRequest, SignupRequest } from '../../../features/auth/authApi';
import { businessNumberDigits, isCompleteBusinessNumber } from '../../../shared/businessNumber';
import { isCompletePhoneNumber } from '../../../shared/phoneNumber';
import type { Message } from '../component/FormMessage';

/** 화면의 입력값. 요청과 달리 비밀번호 확인이 있고, 날짜는 yyyy-mm-dd다. */
export interface SignupValues extends SignupRequest {
  passwordConfirm: string;
}

/** owner는 대표자명과 개업일자를 함께 가리킨다. 국세청은 둘 중 무엇이 틀렸는지 알려주지 않는다. */
export type SignupErrors = Partial<Record<keyof SignupValues | 'owner' | 'form', Message>>;

export const emptySignupValues: SignupValues = {
  companyName: '',
  businessRegistrationNumber: '',
  representativeName: '',
  businessStartDate: '',
  email: '',
  password: '',
  passwordConfirm: '',
  managerName: '',
  managerPhone: '',
};

/** 국세청과 대조하는 칸 */
export const businessFields = [
  'companyName',
  'businessRegistrationNumber',
  'representativeName',
  'businessStartDate',
] as const satisfies readonly (keyof SignupValues)[];

export const isBusinessField = (name: keyof SignupValues) =>
  businessFields.some((field) => field === name);

export const invalidBusinessNumber: Message = { title: '숫자 10자리를 입력해 주세요.' };

const requiredMessages: Record<keyof SignupValues, string> = {
  companyName: '기업명을 입력해 주세요.',
  businessRegistrationNumber: invalidBusinessNumber.title,
  representativeName: '대표자명을 입력해 주세요.',
  businessStartDate: '개업일자를 입력해 주세요.',
  email: '이메일을 입력해 주세요.',
  password: '비밀번호를 입력해 주세요.',
  passwordConfirm: '비밀번호를 한 번 더 입력해 주세요.',
  managerName: '이름을 입력해 주세요.',
  managerPhone: '전화번호를 입력해 주세요.',
};

export function validateSignup(values: SignupValues): SignupErrors {
  const errors: SignupErrors = {};
  (Object.keys(requiredMessages) as (keyof SignupValues)[]).forEach((name) => {
    if (!values[name].trim()) errors[name] = { title: requiredMessages[name] };
  });

  if (!isCompleteBusinessNumber(values.businessRegistrationNumber)) {
    errors.businessRegistrationNumber = invalidBusinessNumber;
  }
  if (!errors.email && !/^\S+@\S+$/.test(values.email.trim())) {
    errors.email = { title: '이메일 형식을 확인해 주세요.' };
  }
  if (!errors.managerPhone && !isCompletePhoneNumber(values.managerPhone)) {
    errors.managerPhone = { title: '전화번호 자릿수를 확인해 주세요.' };
  }
  if (!errors.passwordConfirm && values.password !== values.passwordConfirm) {
    errors.passwordConfirm = { title: '비밀번호가 서로 다릅니다.' };
  }
  return errors;
}

/** 사업자 확인에 필요한 칸만 검사한다. */
export function validateBusiness(values: SignupValues): SignupErrors {
  const errors = validateSignup(values);
  return Object.fromEntries(
    businessFields.flatMap((name) => (errors[name] ? [[name, errors[name]]] : [])),
  );
}

export const toBusinessCheckRequest = (values: SignupValues): BusinessCheckRequest => ({
  companyName: values.companyName.trim(),
  businessRegistrationNumber: businessNumberDigits(values.businessRegistrationNumber),
  representativeName: values.representativeName.trim(),
  businessStartDate: values.businessStartDate.replaceAll('-', ''),
});

export function toSignupRequest(values: SignupValues): SignupRequest {
  return {
    ...toBusinessCheckRequest(values),
    password: values.password,
    email: values.email.trim(),
    managerName: values.managerName.trim(),
    managerPhone: values.managerPhone.trim(),
  };
}
