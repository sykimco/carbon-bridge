import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { useCreateListing, useListing, useUpdateListing } from '../../features/listings/listingQueries';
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
  const id = listingId ? Number(listingId) : 0;
  const editing = listingId !== undefined;

  const listingQuery = useListing(id);
  const createListingMutation = useCreateListing();
  const updateListingMutation = useUpdateListing();

  const [side, setSide] = useState<ListingSide>('매도');
  const [title, setTitle] = useState('');
  const [vintage, setVintage] = useState('2025');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [attest, setAttest] = useState(false);
  const [error, setError] = useState('');
  const initializedId = useRef<number | null>(null);

  useEffect(() => {
    const listing = listingQuery.data;
    if (!editing || !listing || initializedId.current === id) return;

    setSide(listing.side === 'SELL' ? '매도' : '매수');
    setTitle(listing.title);
    setVintage(String(listing.vintageYear));
    setQuantity(String(listing.quantity));
    setPrice(String(listing.unitPrice));
    setDescription(listing.description);
    setAttest(false);
    initializedId.current = id;
  }, [editing, id, listingQuery.data]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (
      !title.trim() ||
      !description.trim() ||
      !Number.isSafeInteger(Number(quantity)) ||
      Number(quantity) <= 0 ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0
    ) {
      setError('제목, 설명, 올바른 수량과 희망 단가를 입력하세요.');
      return;
    }

    if (side === '매도' && !attest) {
      setError('판매 가능한 물량임을 확인해 주세요.');
      return;
    }

    const request = {
      side: side === '매도' ? 'SELL' as const : 'BUY' as const,
      title: title.trim(),
      vintageYear: Number(vintage),
      quantity: Number(quantity),
      unitPrice: Number(price),
      description: description.trim(),
      sellerAttested: side === '매도' && attest,
    };

    try {
      if (editing) {
        await updateListingMutation.mutateAsync({ id, request });
        navigate(`/market/${id}`);
      } else {
        const created = await createListingMutation.mutateAsync(request);
        navigate(`/market/${created.id}`);
      }
    } catch {
      setError(editing ? '매물 수정에 실패했습니다.' : '매물 등록에 실패했습니다.');
    }
  };

  if (editing && (!Number.isSafeInteger(id) || id <= 0)) {
    return <p role="alert">잘못된 매물 주소입니다.</p>;
  }
  if (editing && listingQuery.isPending) {
    return <p>매물을 불러오는 중...</p>;
  }
  const listing = listingQuery.data;
  if (editing && (listingQuery.isError || !listing)) {
    return <p role="alert">매물을 불러오지 못했습니다.</p>;
  }
  if (editing && listing && !listing.owned) {
    return <p role="alert">다른 기업의 매물은 수정할 수 없습니다.</p>;
  }
  if (editing && listing && listing.status !== 'OPEN') {
    return <p role="alert">모집이 종료된 매물은 수정할 수 없습니다.</p>;
  }

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/my/listings')}>
        <ArrowLeft size={13} /> 내 거래 관리로 돌아가기
      </button>
      <PageHeading
        eyebrow="LISTING / CREATE"
        title={editing ? '거래 게시물 수정' : '새 거래 게시물 등록'}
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
                    min="1"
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
                      checked={attest}
                      onChange={(e) => setAttest(e.target.checked)}
                    />
                    <span>등록한 매도 수량이 실제 판매 가능한 물량임을 확인했습니다.</span>
                  </label>
                  <small>
                    본 확인은 등록 기업의 자체 확인이며, 플랫폼이 실제 배출권 보유량을 검증한 것은 아닙니다.
                  </small>
                </div>
              )}
              {error && <p className={styles.error}>{error}</p>}
            </div>
            <div className={styles.formActions}>
              <Button type="button" variant="secondary" onClick={() => navigate('/my/listings')}>
                취소
              </Button>
              <Button
                  type="submit"
                  disabled={createListingMutation.isPending || updateListingMutation.isPending}
                >
                  <Check size={13} />
                  {createListingMutation.isPending || updateListingMutation.isPending
                    ? '저장 중...'
                    : editing
                      ? '수정 저장'
                      : '거래 등록'}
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
