import { useNavigate } from "react-router-dom";

import { Button } from "../../components/ui/Button";
import { useAllowancePrices } from "../../features/allowance/allowancePriceQueries";

import { ActiveNegotiations } from "./components/ActiveNegotiations";
import { AllowancePriceChart } from "./components/AllowancePriceChart";
import { PendingReplies } from "./components/PendingReplies";
import { SummaryStats } from "./components/SummaryStats";
import { useDashboardNegotiations } from "./useDashboardNegotiations";

import styles from "./DashboardPage.module.css";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { dataset, isSample } = useAllowancePrices();
  const negotiations = useDashboardNegotiations();

  return (
    <div className={`u-page ${styles.dashboard}`}>
      <header className="u-page-heading">
        <h1 className="u-page-title">거래 현황</h1>
        <Button
          className={styles.registerButton}
          onClick={() => navigate("/my/listings/new")}
        >
          매물 등록
        </Button>
      </header>

      <SummaryStats negotiations={negotiations} />

      <div className={styles.middleGrid}>
        <AllowancePriceChart dataset={dataset} isSample={isSample} />
        <PendingReplies negotiations={negotiations} />
      </div>

      <ActiveNegotiations negotiations={negotiations} />
    </div>
  );
}
