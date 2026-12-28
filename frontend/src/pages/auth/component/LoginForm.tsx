import { useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';

import { routeForRole } from '../../../features/auth/authApi';
import { useLogin } from '../../../features/auth/authQueries';

import { AuthForm } from './AuthForm';
import { FormMessage } from './FormMessage';
import { TextField } from './TextField';

export function LoginForm() {
  const navigate = useNavigate();
  /** 회원가입을 마치고 오면 안내 문구가 함께 온다. */
  const notice = (useLocation().state as { message?: string } | null)?.message;
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력해 주세요.');
      return;
    }

    setError('');
    try {
      const user = await login.mutateAsync({ email: email.trim(), password });
      navigate(routeForRole(user.role), { replace: true });
    } catch (loginError) {
      setError(
        axios.isAxiosError(loginError) && loginError.response?.status === 401
          ? '이메일 또는 비밀번호가 일치하지 않습니다.'
          : '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      );
    }
  };

  return (
    <AuthForm
      submitLabel="로그인"
      submitting={login.isPending}
      onSubmit={submit}
      switchText="아직 계정이 없나요?"
      switchLabel="기업 회원가입"
      switchTo="/register"
    >
      {notice && <FormMessage tone="success" message={{ title: notice }} />}
      <TextField
        label="이메일"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="username"
      />
      <TextField
        label="비밀번호"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
      />
      {error && <FormMessage message={{ title: error }} />}
    </AuthForm>
  );
}
