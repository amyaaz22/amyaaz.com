'use client';
import { useEffect } from 'react';

export default function LineEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/line/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
