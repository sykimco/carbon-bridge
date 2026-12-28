import { FormMessage } from '../component/FormMessage';
import { TextField } from '../component/TextField';

import { BusinessNumberField } from './BusinessNumberField';
import { checkUnavailable } from './signupErrors';
import type { SignupErrors, SignupValues } from './signupFields';
import type { BusinessCheck } from './useBusinessCheck';

import styles from './BusinessFields.module.css';
import formStyles from './SignupForm.module.css';

interface BusinessFieldsProps {
  values: SignupValues;
  errors: SignupErrors;
  check: BusinessCheck;
  onChange: (name: keyof SignupValues, value: string) => void;
  onCheck: () => void;
}

const buttonLabels = {
  idle: '사업자 확인',
  checking: '확인 중...',
  confirmed: '사업자 확인',
  rejected: '사업자 확인',
  unavailable: '다시 확인',
};

/** 국세청과 대조하는 세 칸과 확인 버튼, 그 결과 */
export function BusinessFields({ values, errors, check, onChange, onCheck }: BusinessFieldsProps) {
  const confirmed = check.status === 'confirmed';
  const ownerField = (name: 'representativeName' | 'businessStartDate') => ({
    value: values[name],
    error: errors[name],
    confirmed,
    onChange: (event: { target: { value: string } }) => onChange(name, event.target.value),
    ...(errors.owner && { 'aria-invalid': true, 'aria-describedby': 'owner-error' }),
  });

  return (
    <>
      <BusinessNumberField
        value={values.businessRegistrationNumber}
        error={errors.businessRegistrationNumber}
        confirmed={confirmed}
        onChange={(value) => onChange('businessRegistrationNumber', value)}
      />
      <div className={formStyles.pair}>
        <TextField label="대표자명" maxLength={50} {...ownerField('representativeName')} />
        <TextField label="개업일자" type="date" {...ownerField('businessStartDate')} />
      </div>
      {errors.owner && <FormMessage id="owner-error" message={errors.owner} />}
      <div className={styles.check}>
        <button
          type="button"
          className={styles.button}
          disabled={check.status === 'checking'}
          onClick={onCheck}
        >
          {buttonLabels[check.status]}
        </button>
        {confirmed && (
          <FormMessage tone="success" message={{ title: '사업자 정보를 확인했습니다.' }} />
        )}
        {check.status === 'unavailable' && (
          <FormMessage tone="neutral" message={checkUnavailable} />
        )}
      </div>
    </>
  );
}
