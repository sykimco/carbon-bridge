/**
 * 치는 동안 하이픈을 붙이고 커서를 제자리에 둔다. 바뀐 값을 돌려준다.
 * 커서 앞 숫자 개수를 기준으로 맞추므로 가운데를 고쳐도 커서가 끝으로 튀지 않는다.
 */
export function hyphenateInput(input: HTMLInputElement, format: (value: string) => string) {
  const beforeCaret = input.value.slice(0, input.selectionStart ?? undefined);
  let digitsLeft = beforeCaret.replace(/\D/g, '').length;
  const formatted = format(input.value);

  let caret = 0;
  while (caret < formatted.length && digitsLeft > 0) {
    if (formatted[caret] !== '-') digitsLeft -= 1;
    caret += 1;
  }

  input.value = formatted;
  input.setSelectionRange(caret, caret);
  return formatted;
}
