import { won } from '../../shared/mockData';
import type { Proposal } from '../../shared/types';

import styles from './NegotiationCompanyCard.module.css';
function FactoryIllustration({ buyer = false }: { buyer?: boolean }) {
  return (
    <svg className={styles.illustration} viewBox="0 0 180 92" fill="none" aria-hidden="true">
      <path
        d="M12 83h156M23 83V56h22v27M49 83V41h25v42M79 83V59l15-9 13 9v24M112 83V34h29v49M146 83V57h18v26"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M28 62h5m6 0h4m-15 9h5m6 0h4M55 49h5m7 0h4m-16 10h5m7 0h4m-16 10h5m7 0h4m47-25h6m7 0h5m-18 11h6m7 0h5m-18 11h6m7 0h5M151 65h7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {buyer ? (
        <path
          d="M115 34V17h5v17m8 0V11h5v23M100 83V67l-9-5-9 5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      ) : (
        <path
          d="M84 59V22h7v32m12-4V15h7v38M85 21h5m14-6h5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      )}
      <path
        d="M16 83V72m0 0c-9-3-9-12 0-16 8 5 8 13 0 16Zm151 11V70m0 0c-8-3-8-11 0-16 8 5 8 12 0 16Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M22 29c4-7 10-8 15-7m101 2c5-6 12-6 17-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".45"
      />
    </svg>
  );
}

export function NegotiationCompanyCard({
  role,
  company,
  proposal,
  editable,
  quantity,
  price,
  setQuantity,
  setPrice,
  disabled,
}: {
  role: '매도기업' | '매수기업';
  company: string;
  proposal?: Proposal;
  editable: boolean;
  quantity: string;
  price: string;
  setQuantity: (value: string) => void;
  setPrice: (value: string) => void;
  disabled: boolean;
}) {
  return (
    <section className={styles.companyCard} aria-label={role}>
      <div className={styles.companyTop}>
        <span className={styles.role}>{role}</span>
        <span className={styles.partyHint}>{editable ? '나의 조건' : '상대 조건'}</span>
      </div>
      <FactoryIllustration buyer={role === '매수기업'} />
      <h2>{company}</h2>
      <p className={styles.companyDescription}>
        {role === '매도기업' ? '배출권을 제안하는 기업' : '배출권 구매를 협의하는 기업'}
      </p>
      <div className={styles.cardDivider} />
      <label className={styles.numberField}>
        <span>
          배출권 수량 <small>(tCO₂eq)</small>
        </span>
        <input
          type="number"
          min="1"
          value={editable ? quantity : (proposal?.quantity ?? '')}
          onChange={(e) => setQuantity(e.target.value)}
          readOnly={!editable}
          disabled={editable && disabled}
          placeholder="—"
        />
      </label>
      <label className={styles.numberField}>
        <span>
          희망 단가 <small>(원/t)</small>
        </span>
        <input
          type="number"
          min="0"
          value={editable ? price : (proposal?.price ?? '')}
          onChange={(e) => setPrice(e.target.value)}
          readOnly={!editable}
          disabled={editable && disabled}
          placeholder="—"
        />
      </label>
      <div className={styles.cardTotal}>
        <span>예상 거래금액</span>
        <strong>
          {(editable ? quantity && price : proposal)
            ? won(
                editable
                  ? Number(quantity) * Number(price)
                  : (proposal?.quantity || 0) * (proposal?.price || 0),
              )
            : '—'}
        </strong>
      </div>
      <p className={styles.proposalTime}>
        최근 제안 {editable ? proposal?.at || '미제출' : proposal?.at || '대기 중'}
      </p>
    </section>
  );
}
