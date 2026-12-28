import { Link } from 'react-router-dom';

import { NoticeList } from '../support/components/SupportLists';

import styles from './AdminNoticePages.module.css';

export function AdminNoticesPage() {
  return (
    <div className="u-page">
      <header className="u-page-heading">
        <h1 className="u-page-title">공지 관리</h1>
        <Link className={styles.write} to="/admin/notices/new">
          공지 작성
        </Link>
      </header>
      <div className={styles.card}>
        <NoticeList basePath="/admin/notices" />
      </div>
    </div>
  );
}
