import { useEffect, useState, type ReactNode } from 'react';
import { Menu, Moon, Sun, X, type LucideIcon } from 'lucide-react';

export type SiteHeaderItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

type Props = {
  items: SiteHeaderItem[];
  homeHref?: string;
  actions?: ReactNode;
};

export function SiteHeader({ items, homeHref = '#top', actions }: Props) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('gp-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    localStorage.setItem('gp-theme', theme);
  }, [theme]);

  return (
    <header className="site-header">
      <a className="wordmark" href={homeHref} aria-label="Back to top">
        GP<span>.</span>
      </a>
      <nav id="site-navigation" className={menuOpen ? 'open' : ''} aria-label="Main navigation">
        {items.map(({ id, label, href, icon: Icon }) => (
          <a
            key={id}
            href={href}
            aria-label={label}
            title={label}
            onClick={() => setMenuOpen(false)}
          >
            <Icon size={14} aria-hidden="true" />
          </a>
        ))}
      </nav>
      <div className="header-actions">
        {actions}
        <button
          className="theme-toggle"
          type="button"
          onClick={() =>
            setTheme(theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system')
          }
          aria-label={`Theme: ${theme}. Switch to ${theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system'}`}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <button
          className="mobile-menu-toggle"
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}
