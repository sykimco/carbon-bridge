import { hyphenateBusinessNumber } from '../../../shared/businessNumber';
import { hyphenateInput } from '../../../shared/hyphenatedInput';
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
  return (
    <TextField
      label="사업자등록번호"
      placeholder="000-00-00000"
      inputMode="numeric"
      maxLength={12}
      onChange={({ target }) => onChange(hyphenateInput(target, hyphenateBusinessNumber))}
      {...field}
    />
  );
}
