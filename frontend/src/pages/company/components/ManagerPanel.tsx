import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useUpdateManager } from '../../../features/company/companyQueries';
import { hyphenateInput } from '../../../shared/hyphenatedInput';
import { formatPhoneNumber, isCompletePhoneNumber } from '../../../shared/phoneNumber';

import styles from '../CompanyPage.module.css';

export function ManagerPanel({ name, phone }: { name: string | null; phone: string | null }) {
  const updateManager = useUpdateManager();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [attempts, setAttempts] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // 저장을 눌렀는데 잘못된 칸이 있으면 첫 번째 칸으로 옮긴다.
  useEffect(() => {
    if (attempts) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempts]);

  // 수정을 열면 첫 칸으로, 닫으면 수정 버튼으로 초점을 옮긴다.
  useEffect(() => {
    if (editing) formRef.current?.querySelector('input')?.focus();
    else if (wasEditing.current) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const nameError = nameInput.trim() ? '' : '이름을 입력해 주세요.';
  const phoneError = isCompletePhoneNumber(phoneInput) ? '' : '연락처 자릿수를 확인해 주세요.';
  const tried = attempts > 0;

  const open = () => {
    setNameInput(name ?? '');
    setPhoneInput(formatPhoneNumber(phone ?? ''));
    setAttempts(0);
    updateManager.reset();
    setEditing(true);
  };

  const cancel = () => {
    updateManager.reset();
    setEditing(false);
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (updateManager.isPending) return;
    if (nameError || phoneError) {
      setAttempts((count) => count + 1);
      return;
    }
    updateManager.mutate(
      { managerName: nameInput.trim(), managerPhone: phoneInput },
      { onSuccess: () => setEditing(false) },
    );
  };

  return (
    <section className="u-box" aria-label="거래 담당자">
      <header className={styles.panelHeading}>
        <h2>거래 담당자</h2>
        {!editing && (
          <button ref={editRef} type="button" className={styles.edit} onClick={open}>
            수정
          </button>
        )}
      </header>

      {editing ? (
        <form ref={formRef} className={styles.form} onSubmit={save} noValidate>
          <label>
            <span>이름</span>
            <input
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              maxLength={50}
              autoComplete="name"
              aria-invalid={tried && !!nameError}
              aria-describedby={tried && nameError ? 'manager-name-error' : undefined}
            />
            {tried && nameError && (
              <small id="manager-name-error" className="u-field-error">
                {nameError}
              </small>
            )}
          </label>
          <label>
            <span>연락처</span>
            <input
              type="tel"
              value={phoneInput}
              onChange={({ target }) => setPhoneInput(hyphenateInput(target, formatPhoneNumber))}
              placeholder="010-0000-0000"
              maxLength={13}
              autoComplete="tel"
              aria-invalid={tried && !!phoneError}
              aria-describedby={tried && phoneError ? 'manager-phone-error' : undefined}
            />
            {tried && phoneError && (
              <small id="manager-phone-error" className="u-field-error">
                {phoneError}
              </small>
            )}
          </label>
          {updateManager.isError && (
            <p role="alert" className="u-field-error">
              저장하지 못했습니다. 잠시 후 다시 시도해 주세요.
            </p>
          )}
          <div className={styles.actions}>
            <button type="button" onClick={cancel} disabled={updateManager.isPending}>
              취소
            </button>
            <button type="submit" className={styles.primary} disabled={updateManager.isPending}>
              {updateManager.isPending ? '저장 중' : '저장'}
            </button>
          </div>
        </form>
      ) : (
        <dl className={styles.facts}>
          <div>
            <dt>이름</dt>
            <dd className={name ? undefined : styles.empty}>{name || '미등록'}</dd>
          </div>
          <div>
            <dt>연락처</dt>
            <dd className={phone ? undefined : styles.empty}>
              {phone ? formatPhoneNumber(phone) : '미등록'}
            </dd>
          </div>
        </dl>
      )}
      <p role="status" className={styles.saved}>
        {!editing && updateManager.isSuccess ? '저장했습니다' : ''}
      </p>
    </section>
  );
}
