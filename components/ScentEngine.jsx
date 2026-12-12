'use client';
import { useEffect } from 'react';

export default function ScentEngine() {
  useEffect(() => {
    let stop = null;
    import('../lib/scent/engine').then((m) => { stop = m.start(); });
    return () => { if (typeof stop === 'function') stop(); };
  }, []);
  return null;
}
