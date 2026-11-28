import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import { Button, Field } from '../../../components/ui/Ui';
import { signup } from '../../../features/auth/authApi';
import styles from './SignupForm.module.css';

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

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (![company, number, manager, phone, email, password, passwordConfirm].every((value) => value.trim())) {
      setError('필수 정보를 모두 입력하세요.');
      return;
    }

    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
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
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setError('이미 사용 중인 이메일 또는 사업자등록번호입니다.');
      } else {
        setError('회원가입에 실패했습니다. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <section className={styles.section} aria-labelledby="company-section-title">
        <div className={styles.fields}>
          <Field label="기업명">
            <input value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" required />
          </Field>
          <Field label="사업자등록번호">
            <input
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="000-00-00000"
              inputMode="numeric"
              required
            />
          </Field>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="account-section-title">
        <div className={styles.fields}>
          <Field label="기업 이메일">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </Field>
          <Field label="비밀번호">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
          </Field>
          <Field label="비밀번호 확인">
            <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} autoComplete="new-password" required />
          </Field>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="manager-section-title">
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
