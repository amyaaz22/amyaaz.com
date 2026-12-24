'use client';
import { useEffect } from 'react';

export default function PushEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/push/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
