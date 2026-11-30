// frontend/src/pages/auth/component/LoginForm.tsx
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import { routeForRole } from '../../../features/auth/authApi';
import { useLogin } from '../../../features/auth/authQueries';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Field';
import styles from './LoginForm.module.css';

export function LoginForm() {
  const navigate = useNavigate();
  const loginMutation = useLogin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력하세요.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      const user = await loginMutation.mutateAsync({ email: email.trim(), password });
      navigate(routeForRole(user.role), { replace: true });
    } catch (error) {
      setError(
        axios.isAxiosError(error) && error.response?.status === 401
          ? '이메일 또는 비밀번호가 일치하지 않습니다.'
          : '로그인에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Field label="업무 이메일 *">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          required
        />
      </Field>

      <Field label="비밀번호 *">
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
      </Field>

      {error && <div className={styles.error} role="alert">{error}</div>}

      <Button type="submit" disabled={submitting}>
        {submitting ? '로그인 중...' : '로그인'}
      </Button>

      <div className={styles.switch}>
        아직 기업 계정이 없으신가요?{' '}
        <button type="button" onClick={() => navigate('/register')}>기업 회원가입</button>
      </div>
    </form>
  );
}
