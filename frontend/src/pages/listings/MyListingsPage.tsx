import { Plus, ArrowRight, MoreHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeading } from '../../components/ui/PageHeading';
import { amount, won } from '../../shared/mockData';
import { useMyListings } from '../../features/listings/listingQueries';
import styles from './MyListingsPage.module.css';

export default function MyListingsPage() {
  const navigate = useNavigate();
  const { data: mine = [], isPending, isError } = useMyListings();

  if (isPending) return <p>내 매물 불러오는 중...</p>;
  if (isError) return <p role="alert">내 매물을 불러오지 못했습니다.</p>;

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
          <strong>{mine.filter((item) => item.status === 'OPEN').length}</strong>
        </div>
        <div>
          <span>모집 종료</span>
          <strong>{mine.filter((item) => item.status === 'CLOSED').length}</strong>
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
                        #{item.id} · KAU {item.vintageYear}
                      </small>
                    </td>
                    <td>
                      <Badge tone={item.side === 'SELL' ? 'red' : 'green'}>
                        {item.side === 'SELL' ? '매도' : '매수'}
                      </Badge>
                    </td>
                    <td>
                      {amount(item.quantity)}t <span className={styles.sep}>/</span>{' '}
                      {won(item.unitPrice)}
                    </td>
                    <td>
                      <Badge tone={item.status === 'OPEN' ? 'green' : 'neutral'}>
                        {item.status === 'OPEN' ? '모집 중' : '모집 종료'}
                      </Badge>
                      {item.visibility === 'HIDDEN' && <Badge tone="red">비공개</Badge>}
                    </td>
                    <td>{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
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
