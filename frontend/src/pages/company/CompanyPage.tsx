import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Badge, Button, Card, CardHeader, Field, PageHeading } from '../../components/ui/Ui';

import styles from './CompanyPage.module.css';
export function CompanyPage() {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState(
    () => localStorage.getItem('cb-contact') || '02-1234-5678',
  );
  const [manager, setManager] = useState(() => localStorage.getItem('cb-manager') || '김민준');
  const save = () => {
    localStorage.setItem('cb-contact', contact);
    localStorage.setItem('cb-manager', manager);
    setEditing(false);
  };
  return (
    <>
      <PageHeading
        eyebrow="COMPANY"
        title="기업 정보"
        description="기업과 거래 담당자 정보를 확인하세요."
        action={
          <Button variant="secondary" onClick={() => (editing ? save() : setEditing(true))}>
            {editing ? '변경 저장' : '정보 수정'}
          </Button>
        }
      />
      <div className={styles.grid}>
        <Card>
          <CardHeader
            title="기업 기본 정보"
            action={
              <Badge tone="green">
                <ShieldCheck size={11} /> 인증 완료
              </Badge>
            }
          />
          <div className={styles.facts}>
            <div>
              <span>기업명</span>
              <strong>탄소브릿지 데모기업</strong>
            </div>
            <div>
              <span>사업자등록번호</span>
              <strong>123-45-67890</strong>
            </div>
            <div>
              <span>대표자명</span>
              <strong>김태원</strong>
            </div>
            <div>
              <span>업종</span>
              <strong>제조업</strong>
            </div>
            <div>
              <span>기업 주소</span>
              <strong>서울특별시 중구 세종대로 00</strong>
            </div>
            <div>
              <span>기업 인증 상태</span>
              <strong>승인 완료</strong>
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="거래 담당자" />
          <div className={styles.manager}>
            {editing ? (
              <>
                <Field label="담당자명">
                  <input value={manager} onChange={(e) => setManager(e.target.value)} />
                </Field>
                <Field label="연락처">
                  <input value={contact} onChange={(e) => setContact(e.target.value)} />
                </Field>
              </>
            ) : (
              <>
                <div>
                  <span>담당자</span>
                  <strong>{manager}</strong>
                </div>
                <div>
                  <span>연락처</span>
                  <strong>{contact}</strong>
                </div>
                <div>
                  <span>이메일</span>
                  <strong>minjun@carbonbridge-demo.kr</strong>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title="인증 및 증빙" />
        <div className={styles.verificationLink}>
          <div>
            <ShieldCheck size={18} />
            <span>
              <strong>기업 신원 인증 완료</strong>
              <small>기업 신원과 거래 자격 확인 상태를 관리합니다.</small>
            </span>
          </div>
          <Button variant="secondary" onClick={() => navigate('/company/verification')}>
            인증 관리 보기
          </Button>
        </div>
      </Card>
    </>
  );
}
