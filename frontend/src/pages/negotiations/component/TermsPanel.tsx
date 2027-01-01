import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

import { NumberInput } from '../../../components/ui/NumberInput';
import type { ChatRoom } from '../../../features/chat/chatApi';
import type { ConsentState } from '../../../features/negotiations/consentApi';
import type { Proposal } from '../../../features/negotiations/proposalApi';
import { amount } from '../../../shared/mockData';

import styles from './TermsPanel.module.css';

interface TermsPanelProps {
  status: ChatRoom['status'];
  tradingRestricted: boolean;
  otherCompany: string;
  mine?: Proposal;
  theirs?: Proposal;
  consent?: ConsentState;
  /** 입력 중인 내 조건. 쉼표 없는 숫자 문자열이다. */
  quantity: string;
  price: string;
  onQuantityChange: (value: string) => void;
  onPriceChange: (value: string) => void;
  onPropose: () => void;
  onConsent: () => void;
  pending: boolean;
  error: string;
}

function statusLabel(status: ChatRoom['status'], consent?: ConsentState) {
  if (status === 'AGREED') return '합의 완료';
  if (status === 'CLOSED') return '종료';
  return consent?.myConsent ? '상대 동의 대기' : '협의 중';
}

export function TermsPanel({
  status,
  tradingRestricted,
  otherCompany,
  mine,
  theirs,
  consent,
  quantity,
  price,
  onQuantityChange,
  onPriceChange,
  onPropose,
  onConsent,
  pending,
  error,
}: TermsPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const editable = status === 'ACTIVE' && !tradingRestricted;
  const equals = (proposal?: Proposal) =>
    !!proposal &&
    proposal.quantity === Number(quantity) &&
    Number(proposal.unitPrice) === Number(price);
  const sent = equals(mine);
  const canConsent = sent && !!consent?.termsMatch && !consent.myConsent;
  const total = (proposal?: Proposal) =>
    proposal ? amount(proposal.quantity * Number(proposal.unitPrice)) : '—';

  const help = () => {
    if (status === 'AGREED') return '양쪽이 동의해 합의가 완료되었습니다.';
    if (status === 'CLOSED') return '매물이 마감되거나 삭제되어 종료되었습니다.';
    if (consent?.myConsent) return `${otherCompany}도 동의하면 합의가 완료됩니다.`;
    if (canConsent) return '수량과 단가가 같습니다. 양쪽이 동의하면 합의가 완료됩니다.';
    return '양쪽의 수량과 단가가 같아지면 동의할 수 있습니다.';
  };
  const action = () => {
    if (pending) return '처리 중...';
    if (canConsent) return '동의하기';
    if (!sent) return '제안 보내기';
    return consent?.myConsent ? '동의함' : '제안 보냄';
  };
  const ExpandIcon = expanded ? ChevronUp : ChevronDown;

  return (
    <section className={styles.panel} aria-label="거래 조건">
      <div className={styles.head}>
        <h2>거래 조건</h2>
        <strong>{statusLabel(status, consent)}</strong>
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label="거래 조건 펼치기"
        >
          <ExpandIcon size={20} aria-hidden="true" />
        </button>
      </div>
      <div className={`${styles.body} ${expanded ? styles.expanded : ''}`}>
        <table className={styles.terms}>
          <thead>
            <tr>
              <th scope="col">
                <span className="u-sr-only">항목</span>
              </th>
              <th scope="col">상대 제안</th>
              <th scope="col">내 제안</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">수량(t)</th>
              <td>{theirs ? amount(theirs.quantity) : '—'}</td>
              <td>
                {editable ? (
                  <NumberInput
                    aria-label="내 수량, 톤"
                    value={quantity}
                    onValueChange={onQuantityChange}
                  />
                ) : mine ? (
                  amount(mine.quantity)
                ) : (
                  '—'
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">단가(원)</th>
              <td>{theirs ? amount(Number(theirs.unitPrice)) : '—'}</td>
              <td>
                {editable ? (
                  <NumberInput
                    aria-label="내 단가, 원"
                    value={price}
                    decimals
                    onValueChange={onPriceChange}
                  />
                ) : mine ? (
                  amount(Number(mine.unitPrice))
                ) : (
                  '—'
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">총액(원)</th>
              <td>{total(theirs)}</td>
              <td>{editable ? amount(Number(quantity) * Number(price)) : total(mine)}</td>
            </tr>
          </tbody>
        </table>

        {editable && (
          <div className={styles.actions}>
            {theirs && !equals(theirs) && (
              <button
                type="button"
                className={styles.copy}
                onClick={() => {
                  onQuantityChange(String(theirs.quantity));
                  onPriceChange(String(Number(theirs.unitPrice)));
                }}
              >
                상대 제안과 똑같이 입력
              </button>
            )}
            <button
              type="button"
              className={styles.primary}
              disabled={pending || (sent && !canConsent)}
              onClick={canConsent ? onConsent : onPropose}
            >
              {action()}
            </button>
          </div>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <p className={styles.help}>{help()}</p>
        <p className={styles.disclaimer}>
          합의는 이 사이트 안의 기록입니다. 실제 계약과 대금 지급은 따로 진행됩니다.
        </p>
      </div>
    </section>
  );
}
