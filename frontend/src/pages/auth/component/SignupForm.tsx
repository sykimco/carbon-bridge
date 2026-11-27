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
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (![company, number, manager, email, password].every((value) => value.trim())) {
      setError('필수 정보를 모두 입력하세요.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      await signup({
        companyName: company.trim(),
        businessRegistrationNumber: number.trim(),
        managerName: manager.trim(),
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
    <form onSubmit={submit}>
      <Field label="기업명 *">
        <input value={company} onChange={(e) => setCompany(e.target.value)} required />
      </Field>
      <Field label="사업자등록번호 *">
        <input
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="000-00-00000"
          required
        />
      </Field>
      <Field label="거래 담당자 이름 *">
        <input value={manager} onChange={(e) => setManager(e.target.value)} required />
      </Field>
      <Field label="거래 담당자 전화번호 *">
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
      </Field>
      <Field label="업무 이메일 *">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Field>
      <Field label="비밀번호 *">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </Field>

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
