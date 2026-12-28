import type { ChangeEvent } from 'react';

import { hyphenateBusinessNumber } from '../../../shared/businessNumber';
import type { Message } from '../component/FormMessage';
import { TextField } from '../component/TextField';

interface BusinessNumberFieldProps {
  value: string;
  error?: Message;
  confirmed: boolean;
  onChange: (value: string) => void;
}

/** 치는 동안 하이픈이 붙는 사업자등록번호 입력 */
export function BusinessNumberField({ onChange, ...field }: BusinessNumberFieldProps) {
  // 화면의 값과 커서를 먼저 맞춘다. 그러면 가운데를 고쳐도 커서가 끝으로 튀지 않는다.
  const handleChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const beforeCaret = target.value.slice(0, target.selectionStart ?? undefined);
    const caret = hyphenateBusinessNumber(beforeCaret).length;
    target.value = hyphenateBusinessNumber(target.value);
    target.setSelectionRange(caret, caret);
    onChange(target.value);
  };

  return (
    <TextField
      label="사업자등록번호"
      placeholder="000-00-00000"
      inputMode="numeric"
      maxLength={12}
      onChange={handleChange}
      {...field}
    />
  );
}
