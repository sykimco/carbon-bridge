import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { routeForRole } from '../../features/auth/authApi';
import { useCurrentUser } from '../../features/auth/authQueries';

import { AuthLayout } from './component/AuthLayout';
import { LoginForm } from './component/LoginForm';
import { SignupForm } from './signup/SignupForm';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  useEffect(() => {
    if (user) navigate(routeForRole(user.role), { replace: true });
  }, [navigate, user]);

  return mode === 'login' ? (
    <AuthLayout title="로그인">
      <LoginForm />
    </AuthLayout>
  ) : (
    <AuthLayout title="기업 회원가입" wide>
      <SignupForm />
    </AuthLayout>
  );
}
