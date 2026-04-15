// src/components/Toast.jsx
import { useEffect } from 'react';

export default function Toast({ message, type, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [message, onDone]);

  if (!message) return null;
  return (
    <div className={`toast show ${type || ''}`} role="alert">
      {message}
    </div>
  );
}
