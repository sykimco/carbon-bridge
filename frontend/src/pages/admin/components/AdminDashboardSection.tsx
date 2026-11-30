import { Building2, FileText, MessageSquareText, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardHeader } from '../../../components/ui/CardHeader';
import type { Listing } from '../../../shared/types';
import type { Inquiry } from '../../support/supportData';
import { companies } from '../adminData';

import styles from './AdminSections.module.css';

interface Props {
  listings: Listing[];
  approved: number[];
  inquiries: Inquiry[];
  setSelectedCompany: (id: number) => void;
}

export function AdminDashboardSection({
  listings,
  approved,
  inquiries,
  setSelectedCompany,
}: Props) {
  const navigate = useNavigate();
  const pendingInquiries = inquiries.filter((inquiry) => inquiry.status === '답변 대기');
  const recentInquiry = pendingInquiries[0] ?? inquiries[0];
  return (
    <>
      <div className={styles.stats}>
        <div>
          <Building2 size={15} />
          <span>전체 기업</span>
          <strong>{companies.length}</strong>
        </div>
        <div>
          <ShieldCheck size={15} />
          <span>인증 대기</span>
          <strong>
            {
              companies.filter((item) => item.status === '심사 대기' && !approved.includes(item.id))
                .length
            }
          </strong>
        </div>
        <div>
          <FileText size={15} />
          <span>등록 게시물</span>
          <strong>{listings.length}</strong>
        </div>
        <div>
          <MessageSquareText size={15} />
          <span>미답변 문의</span>
          <strong>{pendingInquiries.length}</strong>
        </div>
      </div>
      <div className={styles.dashboardGrid}>
        <Card>
          <CardHeader title="최근 운영 업무" />
          <div className={styles.task}>
            <span>기업 인증 심사</span>
            <strong>에코소재산업</strong>
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedCompany(4);
                navigate('/admin/companies');
              }}
            >
              검토하기
            </Button>
          </div>
          {recentInquiry && (
            <div className={styles.task}>
              <span>고객 문의 {recentInquiry.status === '답변 대기' ? '답변' : '관리'}</span>
              <strong>{recentInquiry.title}</strong>
              <Button variant="secondary" onClick={() => navigate('/admin/inquiries')}>
                확인하기
              </Button>
            </div>
          )}
        </Card>
        <Card>
          <CardHeader title="운영 안내" />
          <p className={styles.adminNote}>
            이 페이지는 역할과 주요 관리 흐름을 확인하기 위한 프론트엔드 프로토타입입니다. 실제 인증
            심사, 권한 관리, 감사 기록은 서버 구현이 필요합니다.
          </p>
        </Card>
      </div>
    </>
  );
}
