import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { usePrototype } from '../../app/PrototypeContext';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { Field } from '../../components/ui/Field';
import { PageHeading } from '../../components/ui/PageHeading';
import { won } from '../../shared/mockData';
import type { ListingSide } from '../../shared/types';

import styles from './ListingFormPage.module.css';
export function ListingFormPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = listingId ? Number(listingId) : undefined;
  const { listings, createListing, updateListing } = usePrototype();
  const current = listings.find((item) => item.id === id && item.owned);
  const [side, setSide] = useState<ListingSide>(current?.side || '매도');
  const [title, setTitle] = useState(current?.title || '');
  const [vintage, setVintage] = useState(current?.vintage.toString() || '2025');
  const [quantity, setQuantity] = useState(current?.quantity.toString() || '');
  const [price, setPrice] = useState(current?.price.toString() || '');
  const [description, setDescription] = useState(current?.description || '');
  const [attest, setAttest] = useState(false);
  const [error, setError] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (
      !title.trim() ||
      !description.trim() ||
      Number(quantity) <= 0 ||
      Number(price) < 0 ||
      !price
    ) {
      setError('제목, 설명, 올바른 수량과 희망 단가를 입력하세요.');
      return;
    }
    if (side === '매도' && !attest && !current) {
      setError('처분 가능한 물량임을 확인해 주세요.');
      return;
    }
    const value = {
      side,
      title: title.trim(),
      vintage: Number(vintage),
      quantity: Number(quantity),
      price: Number(price),
      description: description.trim(),
    };
    if (current) {
      updateListing(current.id, value);
      navigate(`/market/${current.id}`);
    } else {
      const created = createListing(value);
      navigate(`/market/${created}`);
    }
  };
  return (
    <>
      <button className={styles.back} onClick={() => navigate('/my/listings')}>
        <ArrowLeft size={13} /> 내 거래 관리로 돌아가기
      </button>
      <PageHeading
        eyebrow="LISTING / CREATE"
        title={current ? '거래 게시물 수정' : '새 거래 게시물 등록'}
        description="희망 거래 조건을 입력하고 거래 상대 기업을 찾아보세요."
      />
      <div className={styles.formGrid}>
        <form onSubmit={submit}>
          <Card>
            <CardHeader title="거래 기본 정보" subtitle="KAU 할당배출권 금전 매매를 지원합니다." />
            <div className={styles.formBody}>
              <Field label="거래 구분">
                <div className={styles.sideSelect}>
                  <button
                    type="button"
                    className={side === '매도' ? styles.chosen : ''}
                    onClick={() => setSide('매도')}
                  >
                    <ArrowUpRight size={14} /> 매도
                  </button>
                  <button
                    type="button"
                    className={side === '매수' ? styles.chosen : ''}
                    onClick={() => setSide('매수')}
                  >
                    <ArrowDown size={14} /> 매수
                  </button>
                </div>
              </Field>
              <Field label="게시물 제목 *">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: KAU 2025 할당배출권 매도"
                  maxLength={80}
                />
              </Field>
              <div className={styles.twoCol}>
                <Field label="배출권 종류">
                  <select disabled value="KAU">
                    <option>KAU</option>
                  </select>
                </Field>
                <Field label="대상 연도 *">
                  <select value={vintage} onChange={(e) => setVintage(e.target.value)}>
                    <option>2024</option>
                    <option>2025</option>
                    <option>2026</option>
                  </select>
                </Field>
              </div>
              <div className={styles.twoCol}>
                <Field label="거래 수량 (tCO₂eq) *">
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="예: 5,000"
                  />
                </Field>
                <Field label="희망 단가 (원/t) *">
                  <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="예: 14,200"
                  />
                </Field>
              </div>
              <Field label="거래 상세 설명 *">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="거래 조건과 협의 가능 사항을 입력하세요."
                />
              </Field>
              {side === '매도' && (
                <div className={styles.attest}>
                  <label>
                    <input
                      type="checkbox"
                      checked={attest || Boolean(current)}
                      onChange={(e) => setAttest(e.target.checked)}
                    />
                    <span>입력한 수량이 처분 가능한 물량임을 확인합니다.</span>
                  </label>
                  <small>
                    배출권 보유 증빙 제출은 선택 사항이며, 필요 시 상대 기업 또는 운영자가 추가
                    자료를 요청할 수 있습니다.
                  </small>
                </div>
              )}
              {error && <p className={styles.error}>{error}</p>}
            </div>
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => navigate('/my/listings')}>
                취소
              </Button>
              <Button type="submit">
                <Check size={13} /> {current ? '수정 저장' : '거래 등록'}
              </Button>
            </div>
          </Card>
        </form>
        <div className={styles.formAside}>
          <Card>
            <CardHeader title="예상 거래 총액" />
            <div className={styles.estimate}>
              <span>{quantity && price ? won(Number(quantity) * Number(price)) : '— 원'}</span>
              <small>입력한 수량 × 희망 단가</small>
            </div>
          </Card>
          <Card>
            <CardHeader title="등록 전 확인" />
            <div className={styles.checklist}>
              <p>
                <Check size={13} /> 기업 신원 인증 완료
              </p>
              <p>
                <Check size={13} /> KAU 금전 매매 지원
              </p>
              <p>
                <Check size={13} /> 게시 후 조건 협의 가능
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
