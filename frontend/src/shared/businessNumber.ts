/** 숫자 10자리 사업자등록번호를 000-00-00000으로 보여준다. */
export const formatBusinessNumber = (value: string) =>
  value.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');
