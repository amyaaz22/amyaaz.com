'use client';
import { useEffect } from 'react';

export default function OrbitEngine() {
  useEffect(() => {
    let stop = null, dead = false;
    import('../lib/orbit/engine').then((m) => { if (!dead) stop = m.start(); });
    return () => { dead = true; if (stop) stop(); };
  }, []);
  return null;
}
