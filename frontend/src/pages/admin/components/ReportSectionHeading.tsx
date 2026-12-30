import { NavLink } from 'react-router-dom';

import { useAdminAppeals } from '../../../features/moderation/adminAppealQueries';

/** 신고 관리 안의 화면을 오가는 제목 줄 */
export function ReportSectionHeading() {
  const { data: appeals } = useAdminAppeals();
  const waiting = appeals?.filter((appeal) => appeal.status === 'PENDING').length;

  return (
    <header className="u-page-heading">
      <h1 className="u-page-title">신고 관리</h1>
      <nav className="u-tabs" aria-label="신고 관리 화면">
        <NavLink to="/admin/reports" end>
          처리 현황
        </NavLink>
        <NavLink to="/admin/reports/list">신고 목록</NavLink>
        <NavLink to="/admin/reports/appeals">이의제기 {waiting ?? ''}</NavLink>
      </nav>
    </header>
  );
}
