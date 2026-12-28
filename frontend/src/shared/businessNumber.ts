/** 숫자 10자리 사업자등록번호를 000-00-00000으로 보여준다. */
export const formatBusinessNumber = (value: string) =>
  value.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');

export const businessNumberDigits = (value: string) => value.replace(/\D/g, '');

/** 입력 중인 번호에 하이픈을 넣는다. 다음 숫자가 있을 때만 붙여서 지울 때 걸리지 않는다. */
export const hyphenateBusinessNumber = (value: string) => {
  const digits = businessNumberDigits(value).slice(0, 10);
  return [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5)].filter(Boolean).join('-');
};

export const isCompleteBusinessNumber = (value: string) =>
  businessNumberDigits(value).length === 10;
