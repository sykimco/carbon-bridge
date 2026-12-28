import { useEffect, useState, type CSSProperties } from 'react';

const readViewport = () => ({ width: window.innerWidth, height: window.innerHeight });

/** 화면 폭에 맞춘 확대 비율. 사용자 화면과 관리자 화면의 틀이 함께 쓴다. */
export function useShellStyle() {
  const [viewport, setViewport] = useState(readViewport);

  useEffect(() => {
    const onResize = () => setViewport(readViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const scale = viewport.width < 1067 ? 1 : Math.min(viewport.width / 1067, 1.75);
  return {
    zoom: scale,
    '--shell-scale': scale,
    '--shell-height': `${viewport.height / scale}px`,
  } as CSSProperties;
}
