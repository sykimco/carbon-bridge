import { Button, Card, CardHeader, Field } from '../../../components/ui/Ui';

import styles from './AdminSections.module.css';

export interface Notice {
  title: string;
  content: string;
}

interface Props {
  newNoticeTitle: string;
  setNewNoticeTitle: (value: string) => void;
  newNoticeContent: string;
  setNewNoticeContent: (value: string) => void;
  extraNotices: Notice[];
  setExtraNotices: (values: Notice[]) => void;
}

export function AdminNoticesSection({
  newNoticeTitle,
  setNewNoticeTitle,
  newNoticeContent,
  setNewNoticeContent,
  extraNotices,
  setExtraNotices,
}: Props) {
  return (
    <Card>
      <CardHeader title="공지사항 관리" subtitle="공지 제목과 내용을 작성해 등록하세요." />
      <form
        className={styles.noticeForm}
        onSubmit={(event) => {
          event.preventDefault();
          const title = newNoticeTitle.trim();
          const content = newNoticeContent.trim();
          if (!title || !content) return;

          setExtraNotices([{ title, content }, ...extraNotices]);
          setNewNoticeTitle('');
          setNewNoticeContent('');
        }}
      >
        <Field label="제목 *">
          <input
            value={newNoticeTitle}
            onChange={(event) => setNewNoticeTitle(event.target.value)}
            placeholder="공지 제목을 입력하세요"
            maxLength={120}
            required
          />
        </Field>
        <Field label="내용 *">
          <textarea
            value={newNoticeContent}
            onChange={(event) => setNewNoticeContent(event.target.value)}
            placeholder="공지 내용을 입력하세요"
            rows={8}
            required
          />
        </Field>
        <div className={styles.noticeFormActions}>
          <span>등록한 공지는 현재 화면에서만 확인할 수 있습니다.</span>
          <Button type="submit">공지 등록</Button>
        </div>
      </form>
      <div className={styles.noticeList}>
        <h3>등록된 공지</h3>
        {extraNotices.map((notice, index) => (
          <article className={styles.noticeItem} key={index}>
            <div className={styles.noticeItemHeading}>
              <span>새 공지</span>
              <strong>{notice.title}</strong>
              <button
                className={styles.tableAction}
                onClick={() =>
                  setExtraNotices(extraNotices.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                삭제
              </button>
            </div>
            <p>{notice.content}</p>
          </article>
        ))}
        <div className={styles.noticeItemHeading}>
          <span>중요 공지</span>
          <strong>Carbon Bridge 데모 서비스 이용 안내</strong>
          <span>2026.10.16</span>
        </div>
      </div>
    </Card>
  );
}
