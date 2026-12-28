'use client';
import { Toaster } from 'react-hot-toast';

export default function AppToaster() {
  return (
    <Toaster position="bottom-center" toastOptions={{
      duration: 4000,
      style: { background: 'rgb(var(--ink))', color: 'rgb(var(--ground))', fontSize: 14, borderRadius: 999, padding: '8px 18px', maxWidth: 440 },
    }} />
  );
}
