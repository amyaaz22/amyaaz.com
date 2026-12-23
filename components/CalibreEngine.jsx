'use client';
import { useEffect } from 'react';

export default function CalibreEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/calibre/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
