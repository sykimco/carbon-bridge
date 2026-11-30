import { useEffect } from 'react';

import { Button } from '../../components/ui/Button';
import type { Listing } from '../../shared/types';

import styles from './NegotiationRequestModal.module.css';

interface Props {
  listing: Listing;
  onClose: () => void;
  onConfirm: () => void;
}

export function NegotiationRequestModal({ listing, onClose, onConfirm }: Props) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className={styles.backdrop} onMouseDown={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <span className={styles.eyebrow}>NEGOTIATION REQUEST</span>
        <h2 id="request-title">거래 협의를 요청하시겠습니까?</h2>
        <p>요청을 보내면 상대 기업의 수락 전까지 채팅과 조건 제안은 시작되지 않습니다.</p>
        <dl>
          <div>
            <dt>상대 기업</dt>
            <dd>{listing.company}</dd>
          </div>
          <div>
            <dt>거래 게시물</dt>
            <dd>{listing.title}</dd>
          </div>
          <div>
            <dt>대상 종목</dt>
            <dd>KAU {listing.vintage}</dd>
          </div>
        </dl>
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onClose}>
            돌아가기
          </Button>
          <Button onClick={onConfirm}>요청 보내기</Button>
        </div>
      </div>
    </div>
  );
}
