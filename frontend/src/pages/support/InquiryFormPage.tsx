import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardHeader } from '../../components/ui/CardHeader';
import { Field } from '../../components/ui/Field';
import { PageHeading } from '../../components/ui/PageHeading';

import styles from './InquiryFormPage.module.css';
import { useCreateInquiry } from '../../features/inquiries/inquiryQueries';

export function InquiryFormPage() {
  const navigate = useNavigate();
  const createInquiry = useCreateInquiry();

  const [type, setType] = useState('거래 협의');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  const submit = async(event: FormEvent) => {
    event.preventDefault();

    if (!title.trim() || !body.trim()) {
      setError('제목과 내용을 입력하세요.');
      return;
    }
    setError('');
    try {
      await createInquiry.mutateAsync({
        category: type,
        title: title.trim(),
        body: body.trim(),
      });
      navigate('/support/inquiries');

    } catch {
        setError('문의 등록에 실패했습니다. 다시 시도해 주세요.')
    }
  };

  return (
    <>
      <button className={styles.back} onClick={() => navigate('/support/inquiries')}>
        <ArrowLeft size={13} /> 내 문의로 돌아가기
      </button>
      <PageHeading
        eyebrow="SUPPORT / INQUIRY"
        title="문의 작성"
        description="서비스 이용 중 궁금한 내용을 보내주세요."
      />
      <Card>
        <CardHeader title="문의 내용" />
        <form className={styles.form} onSubmit={submit}>
          <Field label="문의 유형">
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option>거래 협의</option>
              <option>거래 게시물</option>
              <option>기업 인증</option>
              <option>계정</option>
              <option>기타</option>
            </select>
          </Field>
          <Field label="제목 *">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="문의 제목을 입력하세요"
            />
          </Field>
          <Field label="내용 *">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="문의 내용을 자세히 입력하세요"
            />
          </Field>
          {error && <p className={styles.error}>{error}</p>}
          <div>
            <Button
              variant="secondary"
              type="button"
              onClick={() => navigate('/support/inquiries')}
            >
              취소
            </Button>
            <Button type="submit" disabled={createInquiry.isPending}>
              {createInquiry.isPending ? '등록 중...' : '문의 등록'}
              </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
