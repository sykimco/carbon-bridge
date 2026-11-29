import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { routeForRole } from '../../features/auth/authApi';
import { useCurrentUser } from '../../features/auth/authQueries';

import styles from './AuthPage.module.css';
import { SignupForm } from './component/SignupForm';
import { LoginForm } from './component/LoginForm';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();

  useEffect(() => {
    if (user) navigate(routeForRole(user.role), { replace: true });
  }, [navigate, user]);

  return (
    <div className={`${styles.page} ${mode === 'register' ? styles.registerPage : ''}`}>
      <div className={styles.left}>
        <div className={styles.brand}>
          <span>
            CB
          </span>
          <strong>Carbon Bridge</strong>
        </div>
        <div className={styles.leftContent}>
          <h1>
            기업 간 탄소 배출권거래
            <br />
            배출권 매물을 등록하고
            <br />
            거래 조건을 협의할 수 있습니다.
          </h1>
          <p>거래 상대를 찾고, 조건을 제안하고, 협의 이력을 관리하세요.</p>
        </div>
        <small>© 2026 Carbon Bridge · 서비스 프로토타입</small>
      </div>
      <div className={styles.right}>
        <div className={styles.formPanel}>
          <span className={styles.kicker}>{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
          <h2>{mode === 'login' ? '로그인' : '기업 회원가입'}</h2>
          <p>
            {mode === 'login'
              ? '기업과 관리자가 함께 사용하는 로그인 화면입니다.'
              : '기업 정보를 입력하고 계정을 만드세요.'}
          </p>
          {mode === 'register' ? <SignupForm /> : <LoginForm />}
        </div>
      </div>
    </div>
  );
}
