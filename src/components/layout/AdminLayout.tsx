import { AppShell } from './AppShell';

export function AdminLayout() {
  // 관리자 인증을 연결할 때 이 경계에서 접근 권한을 검사한다.
  return <AppShell />;
}
