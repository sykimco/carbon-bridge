import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type {
  CreateReportRequest,
  ReportReason,
} from "../../../features/reports/reportApi";
import type { ChatMessage } from "../../../features/chat/chatApi";
import { reportReasonLabel } from "../../../features/reports/reportLabels";

import styles from "./ReportModal.module.css";

const reasons = Object.keys(reportReasonLabel) as ReportReason[];

interface ReportModalProps {
  targetCompanyName: string;
  pending: boolean;
  onClose: () => void;
  onSubmit: (request: CreateReportRequest) => Promise<void>;
  targetMessages: ChatMessage[];
  requiresTarget: boolean;
  checkingContext: boolean;
  contextError: boolean;
  onRetryContext: () => void;
}

export function ReportModal({
  targetCompanyName,
  targetMessages,
  requiresTarget,
  checkingContext,
  contextError,
  onRetryContext,
  pending,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>("FRAUD");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [targetMessageId, setTargetMessageId] = useState("");
  const blocked = pending || checkingContext || contextError
    || (requiresTarget && !targetMessageId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = description.trim();
    if (!content || blocked) return;

    setError("");
    try {
      await onSubmit({
        reason,
        description: content,
        ...(requiresTarget && targetMessageId
          ? { targetMessageId: Number(targetMessageId) }
          : {}),
      });
    } catch {
      setError("신고 접수에 실패했습니다. 내용을 확인하고 다시 시도해 주세요.");
    }
  }

  return createPortal(
    <div className={styles.backdrop}>
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
      >
        <h2 id="report-title">상대 기업 신고</h2>
        <p>
          {targetCompanyName}에 대한 신고 사유를 선택하고 상황을 설명해 주세요.
          운영자가 내용을 확인한 뒤 필요한 조치를 결정합니다.
        </p>
        <form onSubmit={handleSubmit}>
          <fieldset disabled={pending}>
            <legend>신고 사유</legend>
            {reasons.map((item) => (
              <label className={styles.reason} key={item}>
                <input
                  type="radio"
                  name="report-reason"
                  value={item}
                  checked={reason === item}
                  onChange={() => setReason(item)}
                />
                <span>{reportReasonLabel[item]}</span>
              </label>
            ))}
          </fieldset>
          {checkingContext && <p role="status">대화 범위를 확인 중입니다.</p>}
          {contextError && (
            <p role="alert">
              대화 범위를 확인할 수 없습니다.{" "}
              <button type="button" onClick={onRetryContext}>다시 확인</button>
            </p>
          )}
          {requiresTarget && (
            <label className={styles.description}>
              <span>대화가 길어요. 문제가 된 메시지를 선택해 주세요.</span>
              <select
                value={targetMessageId}
                onChange={(event) => setTargetMessageId(event.target.value)}
                disabled={pending}
                required
              >
                <option value="">상대 메시지 선택</option>
                {targetMessages.map((message) => (
                  <option key={message.id} value={message.id}>
                    {new Date(message.createdAt).toLocaleString("ko-KR")} ·{" "}
                    {message.content.slice(0, 100)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className={styles.description}>
            <span>상세 설명 *</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="신고 내용을 구체적으로 작성해 주세요."
              maxLength={2000}
              rows={3}
              required
              disabled={pending}
            />
          </label>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} disabled={pending}>
              취소
            </button>
            <button type="submit" disabled={!description.trim() || blocked}>
              {pending ? "접수 중..." : "신고하기"}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  );
}
