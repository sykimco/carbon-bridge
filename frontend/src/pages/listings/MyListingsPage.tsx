import { Plus, ArrowRight, MoreHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePrototype } from '../../app/PrototypeContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';
import styles from './MyListingsPage.module.css';

export default function MyListingsPage() {
  const navigate = useNavigate();
  const { listings } = usePrototype();
  const mine = listings.filter((item) => item.owned);
  return (
    <>
      <PageHeading
        eyebrow="MY LISTINGS"
        title="내 거래 관리"
        description="등록한 매물의 모집 상태와 협의 현황을 관리하세요."
        action={
          <Button onClick={() => navigate('/my/listings/new')}>
            <Plus size={13} /> 거래 등록
          </Button>
        }
      />
      <div className={styles.summary}>
        <div>
          <span>전체 게시물</span>
          <strong>{mine.length}</strong>
        </div>
        <div>
          <span>모집 중</span>
          <strong>{mine.filter((item) => item.status === '모집 중').length}</strong>
        </div>
        <div>
          <span>모집 종료</span>
          <strong>{mine.filter((item) => item.status === '모집 종료').length}</strong>
        </div>
        <div>
          <span>누적 협의 요청</span>
          <strong>{mine.reduce((sum, item) => sum + item.requests, 0)}</strong>
        </div>
      </div>
      <Card>
        <div className="u-scroll-x">
          {mine.length ? (
            <table>
              <thead>
                <tr>
                  <th>매물</th>
                  <th>구분</th>
                  <th>거래 조건</th>
                  <th>상태</th>
                  <th>협의 요청</th>
                  <th>등록일</th>
                  <th>
                    <span className="u-sr-only">매물 상세</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {mine.map((item) => (
                  <tr key={item.id} onClick={() => navigate(`/market/${item.id}`)}>
                    <td>
                      <strong>{item.title}</strong>
                      <small>
                        #{item.id} · KAU {item.vintage}
                      </small>
                    </td>
                    <td>
                      <Badge tone={item.side === '매도' ? 'red' : 'green'}>{item.side}</Badge>
                    </td>
                    <td>
                      {amount(item.quantity)}t <span className={styles.sep}>/</span>{' '}
                      {won(item.price)}
                    </td>
                    <td>
                      <Badge tone={item.status === '모집 중' ? 'green' : 'neutral'}>
                        {item.status}
                      </Badge>
                      {item.visibility === '비공개' && <Badge tone="red">비공개</Badge>}
                    </td>
                    <td>{item.requests}건</td>
                    <td>{item.date}</td>
                    <td>
                      <MoreHorizontal size={16} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="등록한 매물이 없습니다"
              text="첫 거래 게시물을 등록해 보세요."
              action={<Button onClick={() => navigate('/my/listings/new')}>거래 등록</Button>}
            />
          )}
        </div>
      </Card>
      <div className={styles.prompt}>
        <span>새 거래 상대를 찾으시나요?</span>
        <button onClick={() => navigate('/market')}>
          거래 마켓 살펴보기 <ArrowRight size={12} />
        </button>
      </div>
    </>
  );
}
