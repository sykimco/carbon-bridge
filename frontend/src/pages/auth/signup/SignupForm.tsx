import { useEffect, useRef, type ReactNode } from 'react';

import { hyphenateInput } from '../../../shared/hyphenatedInput';
import { formatPhoneNumber } from '../../../shared/phoneNumber';
import { AuthForm } from '../component/AuthForm';
import { FormMessage } from '../component/FormMessage';
import { TextField } from '../component/TextField';

import { BusinessFields } from './BusinessFields';
import type { SignupValues } from './signupFields';
import { useSignupForm } from './useSignupForm';

import styles from './SignupForm.module.css';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** 회원가입 화면의 배치. 값과 진행 순서는 useSignupForm이 맡는다. */
export function SignupForm() {
  const form = useSignupForm();
  const { values, errors } = form;
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (form.failedAttempts === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [form.failedAttempts]);

  const field = (name: keyof SignupValues) => ({
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => form.change(name, event.target.value),
  });

  return (
    <AuthForm
      formRef={formRef}
      submitLabel="회원가입"
      submitting={form.submitting}
      onSubmit={form.submit}
      switchText="이미 계정이 있나요?"
      switchLabel="로그인"
      switchTo="/login"
    >
      <Section title="기업">
        <BusinessFields
          values={values}
          errors={errors}
          check={form.check}
          onChange={form.change}
          onCheck={form.checkBusiness}
        />
        <TextField
          label="기업명"
          maxLength={100}
          autoComplete="organization"
          {...field('companyName')}
        />
      </Section>

      <Section title="계정">
        <TextField
          label="이메일"
          type="email"
          maxLength={100}
          autoComplete="email"
          {...field('email')}
        />
        <div className={styles.pair}>
          <TextField
            label="비밀번호"
            type="password"
            autoComplete="new-password"
            {...field('password')}
          />
          <TextField
            label="비밀번호 확인"
            type="password"
            autoComplete="new-password"
            {...field('passwordConfirm')}
          />
        </div>
      </Section>

      <Section title="담당자">
        <div className={styles.pair}>
          <TextField label="이름" maxLength={50} autoComplete="name" {...field('managerName')} />
          <TextField
            label="전화번호"
            type="tel"
            maxLength={13}
            autoComplete="tel"
            placeholder="010-0000-0000"
            {...field('managerPhone')}
            onChange={({ target }) =>
              form.change('managerPhone', hyphenateInput(target, formatPhoneNumber))
            }
          />
        </div>
      </Section>

      {errors.form && <FormMessage message={errors.form} />}
    </AuthForm>
  );
}
