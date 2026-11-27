import { useEffect, useState } from 'react';

type Theme = 'newspaper' | 'cyberpunk';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('newspaper');

  useEffect(() => {
    const sync = () => {
      const current = document.documentElement.getAttribute('data-theme');
      if (current === 'cyberpunk' || current === 'newspaper') {
        setTheme(current);
      }
    };
    sync();
    document.addEventListener('astro:after-swap', sync);
    return () => document.removeEventListener('astro:after-swap', sync);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'newspaper' ? 'cyberpunk' : 'newspaper';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('site-theme', next);
    setTheme(next);

    const wipe = document.getElementById('theme-wipe');
    if (wipe) {
      wipe.classList.remove('to-cyberpunk', 'to-newspaper');
      void wipe.offsetWidth;
      wipe.classList.add(next === 'cyberpunk' ? 'to-cyberpunk' : 'to-newspaper');
    }
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label="테마 전환"
      title="옛날 신문 ↔ 사이버펑크 테마 전환"
    >
      <span>{theme === 'newspaper' ? '📰' : '🌆'}</span>
      <span>{theme === 'newspaper' ? 'PAPER MODE' : 'CYBER HUD'}</span>
      <span style={{ opacity: 0.7 }}>⇄</span>
    </button>
  );
}
