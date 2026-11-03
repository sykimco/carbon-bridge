import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type UserRole = 'COMPANY' | 'ADMIN';

interface VerifiedUser {
  id: string;
  role: UserRole;
}

type SignInResult = { status: 'authenticated'; user: VerifiedUser } | { status: 'unavailable' };

interface AuthState {
  user: VerifiedUser | null;
  previewRole: UserRole | null;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => void;
  enterPreview: (role: UserRole) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function routeForRole(role: UserRole) {
  return role === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<VerifiedUser | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole | null>(null);

  // Spring Security 세션 연동 시 서버가 확인한 사용자와 역할만 user에 저장한다.
  const signIn = useCallback<AuthState['signIn']>(
    async (_email, _password) => ({ status: 'unavailable' }),
    [],
  );

  const value = useMemo<AuthState>(
    () => ({
      user,
      previewRole,
      signIn,
      signOut: () => {
        setUser(null);
        setPreviewRole(null);
      },
      enterPreview: (role) => {
        if (import.meta.env.DEV) setPreviewRole(role);
      },
    }),
    [user, previewRole, signIn],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider missing');
  return value;
}
