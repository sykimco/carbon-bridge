import { Card } from "../../../components/ui/Card";
import { CardHeader } from "../../../components/ui/CardHeader";
import { guide } from "../supportContent";

import styles from "./SupportSections.module.css";

export function SupportGuide() {
  return (
    <div className={styles.guideGrid}>
      <Card>
        <CardHeader
          title="거래 진행 단계"
          subtitle="기업 가입부터 조건 합의까지"
        />
        <div className={styles.steps}>
          {guide.map((item) => (
            <div key={item.title}>
              <strong>{item.title}</strong>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardHeader title="서비스 책임 범위" />
        <div className={styles.scope}>
          <strong>조건 합의는 실제 거래 완료가 아닙니다.</strong>
          <p>
            Carbon Bridge는 기업 간 거래 상대 탐색과 조건 협의를 지원합니다.
            계약 체결, 배출권 이전, 대금 지급, 정부 신고 및 정산은 서비스 범위에
            포함되지 않습니다.
          </p>
        </div>
      </Card>
    </div>
  );
}
