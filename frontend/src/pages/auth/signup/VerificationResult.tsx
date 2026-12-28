import { Info } from 'lucide-react';

import markUrl from '../../../assets/svg/certified-mark.svg';
import { FormMessage } from '../component/FormMessage';

/** 할당 명단과 대조한 결과. 명단에 없어도 가입할 수 있어 오류로 보이지 않게 한다. */
export function VerificationResult({ verified }: { verified: boolean }) {
  return verified ? (
    <FormMessage
      tone="accent"
      icon={<img src={markUrl} alt="" width={18} height={18} />}
      message={{
        title: '인증된 기업입니다.',
        detail: '배출권 할당 명단에서 확인했습니다. 기업명 옆에 인증 마크가 붙습니다.',
      }}
    />
  ) : (
    <FormMessage
      tone="neutral"
      icon={<Info size={16} aria-hidden="true" />}
      message={{
        title: '인증 없이 가입합니다.',
        detail: '거래는 그대로 할 수 있습니다. 인증은 가입한 뒤 기업 정보에서 신청할 수 있습니다.',
      }}
    />
  );
}
