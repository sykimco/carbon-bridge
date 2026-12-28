const digitsOf = (value: string) => value.replace(/\D/g, '');

const join = (...parts: string[]) => parts.filter(Boolean).join('-');

/**
 * 전화번호에 하이픈을 넣는다. 저장된 번호와 입력 중인 번호에 모두 쓴다.
 * 010-0000-0000, 02-000-0000, 031-000-0000, 1588-0000처럼 앞자리에 따라 나뉜다.
 */
export function formatPhoneNumber(value: string) {
  const digits = digitsOf(value);

  if (digits.startsWith('1')) return join(digits.slice(0, 4), digits.slice(4, 8));

  const areaLength = digits.startsWith('02') ? 2 : 3;
  const area = digits.slice(0, areaLength);
  const local = digits.slice(areaLength, areaLength + 8);
  // 010과 070은 가운데가 늘 4자리고, 지역번호는 뒤가 8자리일 때만 4자리다.
  const middleLength = /^0[17]0/.test(area) || local.length > 7 ? 4 : 3;
  return join(area, local.slice(0, middleLength), local.slice(middleLength));
}

/** 자릿수가 다 찬 번호인지 */
export const isCompletePhoneNumber = (value: string) =>
  /^(0[17]0\d{8}|02\d{7,8}|0(?!2|[17]0)\d{9,10}|1\d{7})$/.test(digitsOf(value));
