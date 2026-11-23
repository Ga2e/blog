import { useEffect, useState } from 'react';

const STORAGE_KEY = 'deepblue-theme';

/**
 * 主题切换。图标由 html[data-theme] 决定（首屏就已正确），
 * React 只负责同步 aria-pressed，所以不会出现水合不一致。
 */
export default function ThemeToggle() {
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.dataset.theme === 'dark');
    sync();
    window.addEventListener('themechange', sync);
    return () => window.removeEventListener('themechange', sync);
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* 隐私模式下写不进去就算了，不影响当次切换 */
    }
    window.dispatchEvent(new Event('themechange'));
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-pressed={isDark === null ? undefined : isDark}
      aria-label={isDark ? '切换到亮色主题' : '切换到暗色主题'}
      title={isDark ? '亮色' : '暗色'}
    >
      <svg className="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M4 0h4v2H4zM4 10h4v2H4zM0 4h2v4H0zM10 4h2v4h-2zM2 2h2v2H2zM8 2h2v2H8zM2 8h2v2H2zM8 8h2v2H8z" />
        <path d="M4 4h4v4H4z" />
      </svg>
      <svg className="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M6 0h4v2H8v2h2v4H8v2H4v2H0V8h2V4H6z" />
      </svg>
      <span className="visually-hidden">切换亮色/暗色主题</span>
    </button>
  );
}