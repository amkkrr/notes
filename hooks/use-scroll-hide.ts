'use client';

import { useRef, useState, useCallback } from 'react';

export function useScrollHide() {
  const prevScrollRef = useRef(0);
  const [hidden, setHidden] = useState(false);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const curr = e.currentTarget.scrollTop;
    if (curr <= 0) {
      setHidden(false);
    } else {
      setHidden(curr > prevScrollRef.current);
    }
    prevScrollRef.current = curr;
  }, []);

  return { hidden, handleScroll };
}
