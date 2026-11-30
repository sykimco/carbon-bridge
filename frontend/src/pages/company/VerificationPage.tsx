import { useState } from 'react';
import { Check, FileCheck2, Upload } from 'lucide-react';

import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './VerificationPage.module.css';
export function VerificationPage() {
  const [fileName, setFileName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="VERIFICATION"
        title="인증·증빙 관리"
        description="기업 신원 인증과 배출권 보유 증빙 상태를 구분해 확인하세요."
      />
      <div className={styles.grid}>
        <Card>
          <CardHeader title="기업 신원 인증" action={<Badge tone="green">승인 완료</Badge>} />
          <div className={styles.verificationBody}>
            <span className={styles.statusIcon}>
              <Check size={18} />
            </span>
            <strong>기업 신원 인증 완료</strong>
            <p>사업자 정보와 제출 자료를 운영자가 검토했습니다.</p>
            <div className={styles.statusRow}>
              <span>인증 신청</span>
              <strong>2026.09.30</strong>
            </div>
            <div className={styles.statusRow}>
              <span>최종 승인</span>
              <strong>2026.10.02</strong>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader
            title="배출권 보유 증빙"
            action={
              <Badge tone={submitted ? 'amber' : 'neutral'}>
                {submitted ? '제출됨 · 미검토' : '미제출'}
              </Badge>
            }
          />
          <div className={styles.verificationBody}>
            <span className={styles.documentIcon}>
              <FileCheck2 size={18} />
            </span>
            <strong>{submitted ? fileName : '선택 제출 항목'}</strong>
            <p>
              매도 게시물 등록 시 필수 제출 항목은 아닙니다. 증빙 검토가 현재 보유량의 실시간 정부
              인증을 의미하지는 않습니다.
            </p>
            <label className={styles.upload}>
              <Upload size={13} /> 증빙 파일 선택
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFileName(file.name);
                    setSubmitted(true);
                  }
                }}
              />
            </label>
            {submitted && <small>데모 표시만 갱신됩니다. 파일은 서버에 업로드되지 않습니다.</small>}
          </div>
        </Card>
      </div>
      <div className={styles.infoBar}>
        기업 신원 인증 완료 · 보유 증빙 제출 · 보유 증빙 검토 완료는 서로 다른 상태입니다.
      </div>
    </>
  );
}
