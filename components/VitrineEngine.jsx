'use client';
import { useEffect } from 'react';

export default function VitrineEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/vitrine/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
