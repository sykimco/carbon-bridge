import { useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Field } from '../../components/ui/Ui';
import styles from './AuthPage.module.css';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const [company, setCompany] = useState('');
  const [number, setNumber] = useState('');
  const [manager, setManager] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [file, setFile] = useState('');
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === 'login') {
      if (!email || !password) {
        setError('이메일과 비밀번호를 입력하세요.');
        return;
      }
      navigate('/dashboard');
    } else {
      if (!company || !number || !manager || !email || !password) {
        setError('필수 정보를 모두 입력하세요.');
        return;
      }
      setError('');
      navigate('/company/verification');
    }
  };
  return (
    <div className={styles.page}>
      <div className={styles.left}>
        <div className={styles.brand}>
          <span>
            C<span>B</span>
          </span>
          <strong>Carbon Bridge</strong>
        </div>
        <div className={styles.leftContent}>
          <div className={styles.eyebrow}>B2B CARBON MARKETPLACE</div>
          <h1>
            기업 간 배출권 거래,
            <br />
            협의부터 합의까지
            <br />
            하나의 공간에서.
          </h1>
          <p>거래 상대를 찾고, 조건을 제안하고, 협의 이력을 관리하세요.</p>
          <div className={styles.steps}>
            <span>
              <Check size={12} /> 기업 인증
            </span>
            <span>
              <Check size={12} /> 거래 상대 탐색
            </span>
            <span>
              <Check size={12} /> 1:1 조건 협의
            </span>
          </div>
        </div>
        <small>© 2026 Carbon Bridge · 서비스 프로토타입</small>
      </div>
      <div className={styles.right}>
        <div className={styles.formPanel}>
          <span className={styles.kicker}>{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
          <h2>{mode === 'login' ? '기업 계정 로그인' : '기업 회원가입'}</h2>
          <p>
            {mode === 'login'
              ? '거래 워크스페이스에 접속하세요.'
              : '기업 정보를 등록하고 인증 절차를 시작하세요.'}
          </p>
          <form onSubmit={submit}>
            {mode === 'register' && (
              <>
                <Field label="기업명 *">
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="기업명"
                  />
                </Field>
                <Field label="사업자등록번호 *">
                  <input
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="000-00-00000"
                  />
                </Field>
                <Field label="거래 담당자 *">
                  <input
                    value={manager}
                    onChange={(e) => setManager(e.target.value)}
                    placeholder="담당자 이름"
                  />
                </Field>
              </>
            )}
            <Field label="업무 이메일 *">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </Field>
            <Field label="비밀번호 *">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호"
              />
            </Field>
            {mode === 'register' && (
              <label className={styles.fileField}>
                <span>사업자등록 증빙자료</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0]?.name || '')}
                />
                <small>{file || '프로토타입에서는 실제 파일이 업로드되지 않습니다.'}</small>
              </label>
            )}
            {error && <div className={styles.error}>{error}</div>}
            <Button type="submit">
              {mode === 'login' ? '로그인' : '인증 신청 화면으로'} <ArrowRight size={13} />
            </Button>
          </form>
          <div className={styles.switch}>
            {mode === 'login' ? '아직 기업 계정이 없으신가요?' : '이미 기업 계정이 있으신가요?'}{' '}
            <button onClick={() => navigate(mode === 'login' ? '/register' : '/login')}>
              {mode === 'login' ? '기업 회원가입' : '로그인'}
            </button>
          </div>
          <div className={styles.demo}>
            <ShieldCheck size={14} />
            <span>
              데모 화면입니다. 실제 계정은 생성되지 않으며 입력한 비밀번호를 저장하지 않습니다.
            </span>
          </div>
          <button className={styles.skip} onClick={() => navigate('/dashboard')}>
            데모 워크스페이스 둘러보기 →
          </button>
        </div>
      </div>
    </div>
  );
}
