import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearch } from '@tanstack/react-router';
import { ArrowLeft, Files, Grid2X2, History, Moon, SlidersHorizontal, Sun } from 'lucide-react';

const ThemeContext = createContext({ light: false, toggle: () => {}, setLight: (_value: boolean) => {} });
export const useTheme = () => useContext(ThemeContext);

export function FilemateShell({ children }: { children: ReactNode }) {
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  const search = useSearch({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const tab = search.tab ?? 'tools';
  const back = Boolean(search.tool) || pathname !== '/';
  useEffect(() => { setReady(true); }, []);
  useEffect(() => { document.documentElement.classList.toggle('light', light); }, [light]);
  return <ThemeContext.Provider value={{ light, toggle: () => setLight(!light), setLight }}>
    <div className="app-shell" data-hydrated={ready ? 'true' : 'false'}>
      <header className="app-header">
        <div className="brand-group">
          {back ? <Link to="/" search={search.platform ? { tool: 'video' } : {}} aria-label="Go back" className="icon-button"><ArrowLeft size={19} /></Link> : <Files className="brand-mark" size={23} strokeWidth={2.4} />}
          <Link to="/" search={{}} className="brand-name">FileMate</Link>
        </div>
        <button className="icon-button" aria-label="Switch theme" onClick={() => setLight(!light)}>{light ? <Moon size={20} /> : <Sun size={20} />}</button>
      </header>
      <main className="app-main">{children}</main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {[{ id: 'tools', label: 'Tools', icon: Grid2X2 }, { id: 'history', label: 'History', icon: History }, { id: 'settings', label: 'Settings', icon: SlidersHorizontal }].map(({ id, label, icon: Icon }) => <Link key={id} to="/" search={id === 'tools' ? {} : { tab: id }} className={`nav-item ${tab === id && pathname === '/' ? 'active' : ''}`} aria-current={tab === id && pathname === '/' ? 'page' : undefined}><Icon size={20} /><span>{label}</span></Link>)}
      </nav>
    </div>
  </ThemeContext.Provider>;
}
