import { useCallback, useEffect, useMemo, useState } from 'react';
import { SearchModal } from './portal/components';
import {
  DOC_PAGES,
  NAV_GROUPS,
  getPageMeta,
  isValidPageId,
  type PageId,
} from './portal/navigation';
import { AnnotationsPage } from './portal/pages/AnnotationsPage';
import { ApiReferencePage } from './portal/pages/ApiReferencePage';
import { AreaChartPage } from './portal/pages/AreaChartPage';
import { BarChartPage } from './portal/pages/BarChartPage';
import { BoxPlotPage } from './portal/pages/BoxPlotPage';
import { DataScalesPage } from './portal/pages/DataScalesPage';
import { DualAxisPage } from './portal/pages/DualAxisPage';
import { ExportPage } from './portal/pages/ExportPage';
import { GalleryPage } from './portal/pages/GalleryPage';
import { GettingStartedPage } from './portal/pages/GettingStartedPage';
import { HistogramPage } from './portal/pages/HistogramPage';
import { LegendPage } from './portal/pages/LegendPage';
import { LineChartPage } from './portal/pages/LineChartPage';
import { OverviewPage } from './portal/pages/OverviewPage';
import { PerformanceStressPage } from './portal/pages/PerformanceStressPage';
import { PluginsCustomLayerPage } from './portal/pages/PluginsCustomLayerPage';
import { ScatterChartPage } from './portal/pages/ScatterChartPage';
import { StateHistoryPage } from './portal/pages/StateHistoryPage';
import { StreamingPage } from './portal/pages/StreamingPage';
import { ThemingStylingPage } from './portal/pages/ThemingStylingPage';
import { TimeSeriesPage } from './portal/pages/TimeSeriesPage';
import { TooltipsCrosshairPage } from './portal/pages/TooltipsCrosshairPage';
import { ZoomPanPage } from './portal/pages/ZoomPanPage';

function readPageFromHash(): PageId {
  if (typeof window === 'undefined') return 'overview';
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return isValidPageId(raw) ? raw : 'overview';
}

export function App() {
  const [pageId, setPageId] = useState<PageId>(() => readPageFromHash());
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigate = useCallback((nextId: PageId) => {
    setPageId(nextId);
    setMobileNavOpen(false);
    if (typeof window !== 'undefined') {
      const targetHash = `#/${nextId}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const meta = getPageMeta(pageId);
    document.title = `${meta.shortTitle} — SLATE Docs`;
  }, [pageId]);

  useEffect(() => {
    const onHashOrPop = () => {
      setPageId(readPageFromHash());
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  // Global Ctrl+K / Cmd+K / '/' search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (
        e.key === '/' &&
        !searchOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const filteredPages = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return DOC_PAGES;
    return DOC_PAGES.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.shortTitle.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [sidebarFilter]);

  const activeMeta = getPageMeta(pageId);

  const renderPage = () => {
    switch (pageId) {
      case 'overview':
        return <OverviewPage theme={theme} onNavigate={navigate} />;
      case 'getting-started':
        return <GettingStartedPage theme={theme} onNavigate={navigate} />;
      case 'gallery':
        return <GalleryPage theme={theme} onNavigate={navigate} />;
      case 'charts/line':
        return <LineChartPage theme={theme} onNavigate={navigate} />;
      case 'charts/area':
        return <AreaChartPage theme={theme} onNavigate={navigate} />;
      case 'charts/scatter':
        return <ScatterChartPage theme={theme} onNavigate={navigate} />;
      case 'charts/bar':
        return <BarChartPage theme={theme} onNavigate={navigate} />;
      case 'charts/histogram':
        return <HistogramPage theme={theme} onNavigate={navigate} />;
      case 'charts/boxplot':
        return <BoxPlotPage theme={theme} onNavigate={navigate} />;
      case 'charts/time-series':
        return <TimeSeriesPage theme={theme} onNavigate={navigate} />;
      case 'charts/dual-axis':
        return <DualAxisPage theme={theme} onNavigate={navigate} />;
      case 'data/formats-and-scales':
        return <DataScalesPage theme={theme} onNavigate={navigate} />;
      case 'interactivity/zoom-pan':
        return <ZoomPanPage theme={theme} onNavigate={navigate} />;
      case 'interactivity/tooltips-crosshair':
        return <TooltipsCrosshairPage theme={theme} onNavigate={navigate} />;
      case 'interactivity/legends':
        return <LegendPage theme={theme} onNavigate={navigate} />;
      case 'interactivity/annotations':
        return <AnnotationsPage theme={theme} onNavigate={navigate} />;
      case 'interactivity/state-history':
        return <StateHistoryPage theme={theme} onNavigate={navigate} />;
      case 'customization/theming':
        return <ThemingStylingPage theme={theme} onNavigate={navigate} />;
      case 'customization/plugins':
        return <PluginsCustomLayerPage theme={theme} onNavigate={navigate} />;
      case 'customization/streaming':
        return <StreamingPage theme={theme} onNavigate={navigate} />;
      case 'customization/export':
        return <ExportPage theme={theme} onNavigate={navigate} />;
      case 'performance/stress-lab':
        return <PerformanceStressPage theme={theme} onNavigate={navigate} />;
      case 'api-reference':
        return <ApiReferencePage theme={theme} onNavigate={navigate} />;
    }
  };

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <div className="portal-header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileNavOpen((v) => !v)}
          >
            {mobileNavOpen ? '✕' : '☰'}
          </button>

          <button type="button" className="portal-brand" onClick={() => navigate('overview')}>
            <span className="brand-wordmark">SLATE</span>
            <span className="brand-docs-tag">DOCS</span>
            <span className="brand-version">v0.1</span>
          </button>

          <nav className="portal-top-nav" aria-label="Primary documentation sections">
            <button
              type="button"
              className={`top-nav-link ${pageId === 'overview' || pageId === 'getting-started' ? 'active' : ''}`}
              onClick={() => navigate('overview')}
            >
              Overview
            </button>
            <button
              type="button"
              className={`top-nav-link ${pageId === 'gallery' ? 'active' : ''}`}
              onClick={() => navigate('gallery')}
            >
              Gallery
            </button>
            <button
              type="button"
              className={`top-nav-link ${activeMeta.group === 'Chart Types' ? 'active' : ''}`}
              onClick={() => navigate('charts/line')}
            >
              Chart Types
            </button>
            <button
              type="button"
              className={`top-nav-link ${activeMeta.group === 'Customization' ? 'active' : ''}`}
              onClick={() => navigate('customization/theming')}
            >
              Customization
            </button>
            <button
              type="button"
              className={`top-nav-link ${pageId === 'performance/stress-lab' ? 'active' : ''}`}
              onClick={() => navigate('performance/stress-lab')}
            >
              Stress Lab
            </button>
            <button
              type="button"
              className={`top-nav-link ${pageId === 'api-reference' ? 'active' : ''}`}
              onClick={() => navigate('api-reference')}
            >
              API
            </button>
          </nav>
        </div>

        <div className="portal-header-right">
          <button
            type="button"
            className="search-trigger"
            onClick={() => setSearchOpen(true)}
            aria-label="Search documentation"
          >
            <span>Search docs &amp; API…</span>
            <span className="search-kbd">Ctrl K</span>
          </button>

          <div className="seg-group" role="group" aria-label="Surface theme">
            <button
              type="button"
              className={`seg-btn ${theme === 'light' ? 'active' : ''}`}
              onClick={() => setTheme('light')}
            >
              Paper
            </button>
            <button
              type="button"
              className={`seg-btn ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => setTheme('dark')}
            >
              Charcoal
            </button>
          </div>
        </div>
      </header>

      <div className="portal-body">
        <aside className={`portal-sidebar ${mobileNavOpen ? 'open' : ''}`} aria-label="Documentation navigation">
          <input
            type="text"
            className="sidebar-filter"
            value={sidebarFilter}
            onChange={(e) => setSidebarFilter(e.target.value)}
            placeholder="Filter navigation…"
          />

          {NAV_GROUPS.map((group) => {
            const items = filteredPages.filter((p) => p.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="sidebar-group">
                <div className="sidebar-group-heading">{group}</div>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-link ${pageId === item.id ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <span>{item.shortTitle}</span>
                    {item.badge && (
                      <span className={`nav-badge badge-${item.badge.toLowerCase()}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            );
          })}
        </aside>

        <main className="portal-main">{renderPage()}</main>
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
}
