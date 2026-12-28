import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { NumberInput } from '../../components/ui/NumberInput';
import type { CreateListingRequest } from '../../features/listings/listingApi';
import {
  useCreateListing,
  useListing,
  useUpdateListing,
} from '../../features/listings/listingQueries';
import { amount, won } from '../../shared/mockData';

import { productCode } from './marketFilters';
import { useClosingPrices } from './useClosingPrices';

import styles from './ListingFormPage.module.css';

type FieldName = 'quantity' | 'price' | 'title' | 'description' | 'attest';

const sides = [
  { value: 'SELL', label: '매도' },
  { value: 'BUY', label: '매수' },
] as const;

/** 새로 등록할 수 있는 상품 연도 */
const openYears = [2025, 2026];

function Choices<T extends string | number>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <div className={styles.field} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <div className={styles.choices}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === selected}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function FieldError({ name, message }: { name: FieldName; message?: string }) {
  return message ? (
    <span id={`${name}-error`} className="u-field-error">
      {message}
    </span>
  ) : null;
}

function Field({
  name,
  label,
  error,
  hint,
  children,
}: {
  name: FieldName;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={name}>
        {label}
      </label>
      {children}
      <FieldError name={name} message={error} />
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}

export function ListingFormPage() {
  const navigate = useNavigate();
  const { id: listingId } = useParams<{ id: string }>();
  const id = listingId ? Number(listingId) : 0;
  const editing = listingId !== undefined;

  const listingQuery = useListing(id);
  const createListingMutation = useCreateListing();
  const updateListingMutation = useUpdateListing();
  const closingPrices = useClosingPrices();

  const [side, setSide] = useState<CreateListingRequest['side']>('SELL');
  const [vintageYear, setVintageYear] = useState(2026);
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attest, setAttest] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const initializedId = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const listing = listingQuery.data;
    if (!editing || !listing || initializedId.current === id) return;

    setSide(listing.side);
    setVintageYear(listing.vintageYear);
    setQuantity(String(listing.quantity));
    setPrice(String(listing.unitPrice));
    setTitle(listing.title);
    setDescription(listing.description);
    setAttest(false);
    initializedId.current = id;
  }, [editing, id, listingQuery.data]);

  // 등록을 눌렀는데 빠진 칸이 있으면 첫 번째 칸으로 옮긴다.
  useEffect(() => {
    if (!attempts) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempts]);

  const listing = listingQuery.data;
  if (editing && (!Number.isSafeInteger(id) || id <= 0)) {
    return <p role="alert">잘못된 매물 주소입니다.</p>;
  }
  if (editing && listingQuery.isPending) return <p>매물을 불러오는 중...</p>;
  if (editing && (listingQuery.isError || !listing)) {
    return <p role="alert">매물을 불러오지 못했습니다.</p>;
  }
  if (editing && listing && !listing.owned) {
    return <p role="alert">다른 기업의 매물은 수정할 수 없습니다.</p>;
  }
  if (editing && listing && listing.status !== 'OPEN') {
    return <p role="alert">모집이 종료된 매물은 수정할 수 없습니다.</p>;
  }

  const selling = side === 'SELL';
  const quantityValue = Number(quantity);
  const priceValue = Number(price);
  const invalid: Partial<Record<FieldName, string>> = {};
  if (!Number.isSafeInteger(quantityValue) || quantityValue <= 0) {
    invalid.quantity = '수량을 입력해 주세요.';
  }
  if (!Number.isFinite(priceValue) || priceValue <= 0) invalid.price = '단가를 입력해 주세요.';
  if (!title.trim()) invalid.title = '제목을 입력해 주세요.';
  if (!description.trim()) invalid.description = '거래 설명을 입력해 주세요.';
  if (selling && !attest) invalid.attest = '팔 수 있는 수량인지 확인해 주세요.';

  const errors = attempts ? invalid : {};
  const fieldProps = (name: FieldName) => ({
    id: name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  const mutation = editing ? updateListingMutation : createListingMutation;
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (Object.keys(invalid).length) {
      setAttempts(attempts + 1);
      return;
    }

    const request: CreateListingRequest = {
      side,
      title: title.trim(),
      vintageYear,
      quantity: quantityValue,
      unitPrice: priceValue,
      description: description.trim(),
      sellerAttested: selling && attest,
    };
    if (editing) {
      updateListingMutation.mutate({ id, request }, { onSuccess: () => navigate(`/market/${id}`) });
    } else {
      createListingMutation.mutate(request, {
        onSuccess: (created) => navigate(`/market/${created.id}`),
      });
    }
  };

  // 예전 연도의 매물을 수정할 때는 그 연도도 고를 수 있어야 값이 바뀌지 않는다.
  const years =
    listing && !openYears.includes(listing.vintageYear)
      ? [listing.vintageYear, ...openYears]
      : openYears;
  const code = productCode(vintageYear);
  const closing = closingPrices.get(code);

  return (
    <form ref={formRef} className={`u-page ${styles.page}`} onSubmit={handleSubmit} noValidate>
      <header className="u-detail-heading">
        <Link
          className="u-back"
          to={editing ? `/market/${id}` : '/my/listings'}
          aria-label={editing ? '매물 상세로' : '내 거래 관리로'}
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </Link>
        <h1>{editing ? '매물 수정' : '매물 등록'}</h1>
      </header>

      <div className="u-columns">
        <section className={`u-box ${styles.form}`} aria-label="매물 정보">
          <Choices label="구분" options={sides} selected={side} onSelect={setSide} />
          <Choices
            label="상품"
            options={years.map((year) => ({ value: year, label: productCode(year) }))}
            selected={vintageYear}
            onSelect={setVintageYear}
          />
          <div className={styles.pair}>
            <Field name="quantity" label="수량(t)" error={errors.quantity}>
              <NumberInput
                {...fieldProps('quantity')}
                value={quantity}
                onValueChange={setQuantity}
                placeholder="예: 5,000"
              />
            </Field>
            <Field
              name="price"
              label="희망 단가(원)"
              error={errors.price}
              hint={closing && `${code} 최근 종가 ${won(closing.closingPrice)}`}
            >
              <NumberInput
                {...fieldProps('price')}
                value={price}
                onValueChange={setPrice}
                decimals
                placeholder="예: 9,900"
              />
            </Field>
          </div>
          <Field name="title" label="제목" error={errors.title}>
            <input
              {...fieldProps('title')}
              value={title}
              maxLength={80}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={`예: ${code} 여유분 ${selling ? '매도' : '매수'}`}
            />
          </Field>
          <Field name="description" label="거래 설명" error={errors.description}>
            <textarea
              {...fieldProps('description')}
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="나눠서 거래할 수 있는지, 언제까지 거래하고 싶은지 적어 주세요."
            />
          </Field>
        </section>

        <aside className={`u-box ${styles.summary}`} aria-label="등록 내용 확인">
          <div className={styles.total}>
            <span>총액</span>
            <strong>
              {quantityValue > 0 && priceValue > 0 ? won(quantityValue * priceValue) : '—'}
            </strong>
          </div>
          <dl>
            <div>
              <dt>구분</dt>
              <dd className={selling ? 'u-sell' : 'u-buy'}>{selling ? '매도' : '매수'}</dd>
            </div>
            <div>
              <dt>상품</dt>
              <dd>{code}</dd>
            </div>
            <div>
              <dt>수량</dt>
              <dd>{quantityValue > 0 ? `${amount(quantityValue)} t` : '—'}</dd>
            </div>
            <div>
              <dt>희망 단가</dt>
              <dd>{priceValue > 0 ? won(priceValue) : '—'}</dd>
            </div>
          </dl>
          <div className={styles.submit}>
            {selling && (
              <>
                <label className={styles.attest}>
                  <input
                    {...fieldProps('attest')}
                    type="checkbox"
                    checked={attest}
                    onChange={(event) => setAttest(event.target.checked)}
                  />
                  <span>
                    이 수량을 실제로 팔 수 있습니다.
                    <small>사이트가 보유량을 확인해 주지는 않습니다.</small>
                  </span>
                </label>
                <FieldError name="attest" message={errors.attest} />
              </>
            )}
            {mutation.isError && (
              <p className="u-field-error" role="alert">
                {editing ? '수정하지 못했습니다.' : '등록하지 못했습니다.'} 다시 시도해 주세요.
              </p>
            )}
            <button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? '저장 중...' : editing ? '수정 저장' : '등록하기'}
            </button>
          </div>
        </aside>
      </div>
    </form>
  );
}
