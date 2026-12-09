'use client';
import { useEffect } from 'react';

export default function PinballEngine() {
  useEffect(() => {
    let stop = null;
    import('../lib/pinball/engine').then((m) => { stop = m.start(); });
    return () => { if (stop) stop(); };
  }, []);
  return null;
}
