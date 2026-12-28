import markUrl from '../../assets/svg/certified-mark.svg';

import styles from './VerifiedMark.module.css';

/** 기업명 바로 뒤에 붙이는 인증 마크. 크기는 옆 글자를 따라간다. */
export function VerifiedMark() {
  return <img className={styles.mark} src={markUrl} alt="인증된 기업" title="인증된 기업" />;
}
