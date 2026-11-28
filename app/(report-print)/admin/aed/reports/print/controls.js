"use client";
import { useEffect, useRef } from 'react';

export default function PrintControls() {
  const printed = useRef(false);
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active && !printed.current) { printed.current = true; window.print(); }
    });
    return () => { active = false; };
  }, []);
  return <div className="aed-print-controls">
    <button onClick={() => window.print()}>พิมพ์ / บันทึกเป็น PDF</button>
    <button onClick={() => window.close()}>ปิด</button>
  </div>;
}
