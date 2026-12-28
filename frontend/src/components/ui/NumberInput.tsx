import { useState, type InputHTMLAttributes } from 'react';

import { amount } from '../../shared/mockData';

interface NumberInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'onFocus' | 'onBlur' | 'type'
> {
  /** 쉼표 없는 숫자 문자열 */
  value: string;
  onValueChange: (value: string) => void;
  /** 소수 둘째 자리까지 허용 */
  decimals?: boolean;
}

/** 입력하는 동안에는 숫자 그대로, 벗어나면 쉼표를 넣어 보여준다. */
export function NumberInput({ value, onValueChange, decimals, ...props }: NumberInputProps) {
  const [focused, setFocused] = useState(false);
  const pattern = decimals ? /^\d*(\.\d{0,2})?$/ : /^\d*$/;

  return (
    <input
      {...props}
      inputMode={decimals ? 'decimal' : 'numeric'}
      value={focused || !value ? value : amount(Number(value))}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onChange={(event) => {
        const next = event.target.value.replaceAll(',', '');
        if (pattern.test(next)) onValueChange(next);
      }}
    />
  );
}
