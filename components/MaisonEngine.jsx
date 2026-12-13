'use client';
import { useEffect } from 'react';

export default function MaisonEngine() {
  useEffect(() => {
    let stop = null;
    import('../lib/maison/engine').then((m) => { stop = m.start(); });
    return () => { if (typeof stop === 'function') stop(); };
  }, []);
  return null;
}
