'use client';
import { useEffect } from 'react';

export default function HallEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/hall/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
