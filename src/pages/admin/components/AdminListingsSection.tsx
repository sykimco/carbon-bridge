import { Badge, Card, CardHeader } from '../../../components/ui/Ui';
import { amount, won } from '../../../shared/mockData';
import type { Listing } from '../../../shared/types';

import styles from './AdminSections.module.css';

interface Props {
  listings: Listing[];
  hidden: number[];
  setHidden: (ids: number[]) => void;
  updateListing: (id: number, patch: Partial<Listing>) => void;
}

export function AdminListingsSection({ listings, hidden, setHidden, updateListing }: Props) {
  return (
    <Card>
      <CardHeader title="전체 거래 게시물" subtitle={`${listings.length}건`} />
      <div className={`${styles.tableWrap} u-scroll-x`}>
        <table>
          <thead>
            <tr>
              <th>게시물</th>
              <th>등록 기업</th>
              <th>구분</th>
              <th>수량 / 단가</th>
              <th>상태</th>
              <th>관리</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.title}</strong>
                </td>
                <td>{item.company}</td>
                <td>{item.side}</td>
                <td>
                  {amount(item.quantity)}t / {won(item.price)}
                </td>
                <td>
                  <Badge
                    tone={
                      hidden.includes(item.id)
                        ? 'neutral'
                        : item.status === '모집 중'
                          ? 'green'
                          : 'neutral'
                    }
                  >
                    {hidden.includes(item.id) ? '비공개' : item.status}
                  </Badge>
                </td>
                <td>
                  <button
                    className={styles.tableAction}
                    onClick={() => {
                      if (hidden.includes(item.id)) {
                        setHidden(hidden.filter((id) => id !== item.id));
                        updateListing(item.id, { status: '모집 중' });
                      } else {
                        setHidden([...hidden, item.id]);
                        updateListing(item.id, { status: '모집 종료' });
                      }
                    }}
                  >
                    {hidden.includes(item.id) ? '복구' : '비공개'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
