import { ProposalNotch, ProposalPerforation } from '../../../assets/svg/negotiations/ProposalCardGraphics';
import type { Proposal } from '../../../features/negotiations/proposalApi';
import { amount, won } from '../../../shared/mockData';

import styles from './ProposalCard.module.css';

export interface ProposalAction {
  label: string;
  onClick: () => void;
}

interface ProposalCardProps {
  proposal: Proposal;
  /** 제안한 쪽. '내' 또는 상대 기업 이름 */
  owner: string;
  mine: boolean;
  latest: boolean;
  action?: ProposalAction;
}

/** 카드 옆의 반원 홈. 세로선은 홈이 지나는 자리의 카드 테두리를 지운다. */
function Notch({ className }: { className: string }) {
  return (
    <ProposalNotch
      className={`${styles.notch} ${className}`}
      edgeClassName={styles.notchEdge}
      gapClassName={styles.notchGap}
    />
  );
}

export function ProposalCard({ proposal, owner, mine, latest, action }: ProposalCardProps) {
  const unitPrice = Number(proposal.unitPrice);

  return (
    <div className={`${styles.card} ${mine ? styles.mine : ''} ${latest ? '' : styles.previous}`}>
      <div className={styles.price}>
        <span>
          {owner} {latest ? '제안' : '지난 제안'}
        </span>
        <strong>{won(unitPrice)}</strong>
      </div>
      <div className={styles.details}>
        <Notch className={styles.left} />
        <Notch className={styles.right} />
        <ProposalPerforation className={styles.perforation} />
        <dl>
          <div>
            <dt>수량</dt>
            <dd>{amount(proposal.quantity)} t</dd>
          </div>
          <div>
            <dt>총액</dt>
            <dd>{won(proposal.quantity * unitPrice)}</dd>
          </div>
        </dl>
        {action && (
          <button type="button" onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}
