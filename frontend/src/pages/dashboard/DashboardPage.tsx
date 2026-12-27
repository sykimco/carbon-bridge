import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { mockAllowancePrices } from '../../shared/allowancePriceMock';

import { ActiveNegotiations } from './components/ActiveNegotiations';
import { AllowancePriceChart } from './components/AllowancePriceChart';
import { PendingReplies } from './components/PendingReplies';
import { SummaryStats } from './components/SummaryStats';
import { useDashboardNegotiations } from './useDashboardNegotiations';

import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const navigate = useNavigate();
  const negotiations = useDashboardNegotiations();

  return (
    <div className={styles.dashboard}>
      <header className={styles.heading}>
        <h1>거래 현황</h1>
        <Button className={styles.registerButton} onClick={() => navigate('/my/listings/new')}>
          매물 등록
        </Button>
      </header>

      <SummaryStats negotiations={negotiations} />

      <div className={styles.middleGrid}>
        <AllowancePriceChart dataset={mockAllowancePrices} />
        <PendingReplies negotiations={negotiations} />
      </div>

      <ActiveNegotiations negotiations={negotiations} />
    </div>
  );
}
