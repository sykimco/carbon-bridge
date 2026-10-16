import { Badge, Button, Card, CardHeader } from '../../../components/ui/Ui';

import styles from './AdminSections.module.css';

interface Props {
  answered: boolean;
  setAnswered: (answered: boolean) => void;
}

export function AdminInquiriesSection({ answered, setAnswered }: Props) {
  return (
    <Card>
      <CardHeader title="고객 문의 관리" />
      <div className={styles.task}>
        <span>
          <Badge tone={answered ? 'green' : 'amber'}>{answered ? '답변 완료' : '답변 대기'}</Badge>
        </span>
        <strong>거래 조건 수정 관련 문의</strong>
        <Button variant="secondary" onClick={() => setAnswered(!answered)}>
          {answered ? '답변 취소' : '데모 답변 완료'}
        </Button>
      </div>
    </Card>
  );
}
