import { won } from '../../shared/mockData';
import type { Proposal } from '../../shared/types';

import styles from './NegotiationCompanyCard.module.css';
function FactoryIllustration({ buyer = false }: { buyer?: boolean }) {
  return (
    <svg className={styles.illustration} viewBox="0 0 180 92" fill="none" aria-hidden="true">
      {buyer ? (
        <>
          <path
            d="M59.9 29.3A26 26 0 1 0 66 46H47"
            stroke="#1A8CFF"
            strokeWidth="13"
            strokeLinejoin="miter"
          />
          <circle cx="66" cy="27" r="4.5" fill="#5CC46A" />
          <text x="80" y="47" fill="#1A8CFF" fontSize="18" fontWeight="800" letterSpacing="0.5">
            GREENOVA
          </text>
          <text x="81" y="61" fill="#5CC46A" fontSize="8" fontWeight="700" letterSpacing="3.2">
            CARBON
          </text>
        </>
      ) : (
        <>
          <text
            x="90"
            y="62"
            fill="#0B5A92"
            fontFamily="'Arial Black', 'Arial', sans-serif"
            fontSize="50"
            fontWeight="900"
            letterSpacing="-2"
            textAnchor="middle"
          >
            KCE
          </text>
          <rect x="44" y="70" width="92" height="4" rx="2" fill="#0B5A92" opacity=".35" />
        </>
      )}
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
