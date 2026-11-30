import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import { signup } from '../../../features/auth/authApi';
import styles from './SignupForm.module.css';

type DuplicateField = 'email' | 'businessRegistrationNumber';

export function SignupForm() {
  const navigate = useNavigate();
  const [company, setCompany] = useState('');
  const [number, setNumber] = useState('');
  const [manager, setManager] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<DuplicateField, string>>>({});
  const passwordMismatch = passwordConfirm.length > 0 && password !== passwordConfirm;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (![company, number, manager, phone, email, password, passwordConfirm].every((value) => value.trim())) {
      setError('필수 정보를 모두 입력하세요.');
      return;
    }

    if (passwordMismatch) {
      setError('');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      await signup({
        companyName: company.trim(),
        businessRegistrationNumber: number.trim(),
        managerName: manager.trim(),
        managerPhone: phone.trim(),
        email: email.trim(),
        password,
      });

      navigate('/login', {
        replace: true,
        state: { message: '회원가입이 완료되었습니다. 로그인해 주세요.' },
      });
    } catch (err) {
      if (axios.isAxiosError<{
        code: string;
        field: string;
        message: string;
      }>(err) && err.response?.status === 409) {
        const { field, message } = err.response.data;
        if (field === 'email' || field === 'businessRegistrationNumber') {
          setFieldErrors((prev) => ({
            ...prev,
            [field]: message,
          }));
        } else {
          setError('이미 등록된 정보입니다.');
        }
      } else {
        setError('회원가입에 실패했습니다.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.section} >
        <div className={styles.fields}>
          <Field label="기업명">
            <input value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" required />
          </Field>
          <Field label="사업자등록번호">
            <input
              value={number}
              onChange={(e) => {
                setNumber(e.target.value);
                setFieldErrors((prev) => ({ ...prev, businessRegistrationNumber: undefined }));
              }}
              placeholder="000-00-00000"
              inputMode="numeric"
              required
            />
          </Field>
          {fieldErrors.businessRegistrationNumber && (
            <span className={styles.error}>
              {fieldErrors.businessRegistrationNumber}
            </span>
          )}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.fields}>
          <Field label="기업 이메일">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              autoComplete="email"
              required
            />
          </Field>
          {fieldErrors.email && (
            <span className={styles.error}>
              {fieldErrors.email}
            </span>
          )}
          <Field label="비밀번호">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
          <Field label="비밀번호 확인">
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              autoComplete="new-password"
              aria-invalid={passwordMismatch}
              aria-describedby={passwordMismatch ? 'password-confirm-error' : undefined}
              required
            />
            {passwordMismatch && (
              <span id="password-confirm-error" className={styles.passwordMismatch} role="alert">
                비밀번호가 다릅니다. 다시 입력해주세요.
              </span>
            )}
          </Field>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.fields}>
          <Field label="담당자 이름">
            <input value={manager} onChange={(e) => setManager(e.target.value)} autoComplete="name" required />
          </Field>
          <Field label="담당자 전화번호">
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-0000-0000" autoComplete="tel" required />
          </Field>
        </div>
      </section>

      {error && <div className={styles.error} role="alert">{error}</div>}
      <Button type="submit" disabled={submitting}>
        {submitting ? '가입 중...' : '회원가입'}
      </Button>
      <div className={styles.switch}>
        이미 기업 계정이 있으신가요?{' '}
        <button type="button" onClick={() => navigate('/login')}>로그인</button>
      </div>
    </form>
  );
}
