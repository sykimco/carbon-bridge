import { Button, Card, CardHeader } from '../../../components/ui/Ui';

import styles from './AdminSections.module.css';

interface Props {
  newNotice: string;
  setNewNotice: (value: string) => void;
  extraNotices: string[];
  setExtraNotices: (values: string[]) => void;
}

export function AdminNoticesSection({
  newNotice,
  setNewNotice,
  extraNotices,
  setExtraNotices,
}: Props) {
  return (
    <Card>
      <CardHeader title="공지사항 관리" />
      <form
        className={styles.noticeForm}
        onSubmit={(e) => {
          e.preventDefault();
          if (newNotice.trim()) {
            setExtraNotices([newNotice.trim(), ...extraNotices]);
            setNewNotice('');
          }
        }}
      >
        <input
          value={newNotice}
          onChange={(e) => setNewNotice(e.target.value)}
          placeholder="새 공지 제목"
          aria-label="새 공지 제목"
        />
        <Button type="submit">등록</Button>
      </form>
      {extraNotices.map((title, index) => (
        <div className={styles.task} key={index}>
          <span>새 공지</span>
          <strong>{title}</strong>
          <button
            className={styles.tableAction}
            onClick={() => setExtraNotices(extraNotices.filter((_, i) => i !== index))}
          >
            삭제
          </button>
        </div>
      ))}
      <div className={styles.task}>
        <span>중요 공지</span>
        <strong>Carbon Bridge 데모 서비스 이용 안내</strong>
        <span>2026.10.16</span>
      </div>
    </Card>
  );
}
