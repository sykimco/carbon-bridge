import { useState } from 'react';

const STORAGE_KEY = 'carbon-bridge:sidebar-folded';

function readFolded() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** 접은 상태를 브라우저에 남긴다. 저장이 막힌 환경에서는 새로고침 전까지만 유지된다. */
export function useSidebarFolded() {
  const [folded, setFolded] = useState(readFolded);

  const toggle = () => {
    setFolded(!folded);
    try {
      localStorage.setItem(STORAGE_KEY, String(!folded));
    } catch {
      // 저장하지 못해도 접기 자체는 동작한다.
    }
  };

  return [folded, toggle] as const;
}
