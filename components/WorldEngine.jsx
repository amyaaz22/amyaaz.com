'use client';
import { useEffect } from 'react';

export default function WorldEngine() {
  useEffect(() => {
    let stop = null;
    import('../lib/world/engine').then((m) => { stop = m.start(); });
    return () => { if (stop) stop(); };
  }, []);
  return null;
}
