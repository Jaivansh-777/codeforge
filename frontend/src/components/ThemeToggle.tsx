'use client';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/useTheme';

export default function ThemeToggle({ className = 'btn btn-quiet w-10 px-0' }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const label = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
  return (
    <button type="button" onClick={toggle} className={className} aria-label={label} title={label}>
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
