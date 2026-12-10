import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  API_SEARCH_SYMBOLS,
  DOC_PAGES,
  getPageMeta,
  type PageId,
} from './navigation';

/* ============================================================================
 * Zero-Dependency Editorial TSX / TypeScript Syntax Highlighter
 * ============================================================================ */

const TS_KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'function', 'return', 'const', 'let', 'var',
  'type', 'interface', 'extends', 'implements', 'new', 'if', 'else', 'for', 'while',
  'true', 'false', 'null', 'undefined', 'async', 'await', 'as', 'readonly', 'typeof',
]);

interface CodeToken {
  kind: 'plain' | 'kw' | 'str' | 'num' | 'com' | 'tag' | 'prop';
  text: string;
}

function tokenizeCode(source: string): CodeToken[] {
  const tokens: CodeToken[] = [];
  let i = 0;
  const n = source.length;

  const push = (kind: CodeToken['kind'], text: string) => {
    if (!text) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.kind === kind) prev.text += text;
    else tokens.push({ kind, text });
  };

  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      const end = source.indexOf('\n', i);
      const slice = end === -1 ? source.slice(i) : source.slice(i, end);
      push('com', slice);
      i += slice.length;
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const slice = end === -1 ? source.slice(i) : source.slice(i, end + 2);
      push('com', slice);
      i += slice.length;
      continue;
    }

    // Strings
    if (ch === '\'' || ch === '"' || ch === '`') {
      let j = i + 1;
      while (j < n && source[j] !== ch) {
        if (source[j] === '\\') j++;
        j++;
      }
      const slice = source.slice(i, Math.min(n, j + 1));
      push('str', slice);
      i += slice.length;
      continue;
    }

    // JSX component or tag start: <Chart or </Chart
    if (ch === '<' && (next === '/' || (next >= 'A' && next <= 'Z') || (next >= 'a' && next <= 'z'))) {
      let j = i + 1;
      if (source[j] === '/') j++;
      const nameStart = j;
      while (j < n && /[A-Za-z0-9_.-]/.test(source[j])) j++;
      if (j > nameStart) {
        push('plain', source.slice(i, nameStart));
        push('tag', source.slice(nameStart, j));
        i = j;
        continue;
      }
    }

    // Numbers
    if ((ch >= '0' && ch <= '9') && (i === 0 || !/[A-Za-z0-9_$]/.test(source[i - 1]))) {
      let j = i;
      while (j < n && /[0-9._eExXa-fA-F]/.test(source[j])) j++;
      push('num', source.slice(i, j));
      i = j;
      continue;
    }

    // Identifiers / keywords / props
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_$]/.test(source[j])) j++;
      const word = source.slice(i, j);
      if (TS_KEYWORDS.has(word)) {
        push('kw', word);
      } else if (source[j] === '=' && source[j + 1] !== '=') {
        push('prop', word);
      } else {
        push('plain', word);
      }
      i = j;
      continue;
    }

    push('plain', ch);
    i++;
  }

  return tokens;
}

export function HighlightedCode({ code }: { code: string }) {
  const tokens = useMemo(() => tokenizeCode(code.trim()), [code]);
  return (
    <pre className="docs-pre">
      <code>
        {tokens.map((t, idx) =>
          t.kind === 'plain' ? (
            <React.Fragment key={idx}>{t.text}</React.Fragment>
          ) : (
            <span key={idx} className={`tok-${t.kind}`}>
              {t.text}
            </span>
          )
        )}
      </code>
    </pre>
  );
}

/* ============================================================================
 * CodeBlock
 * ============================================================================ */

export function CodeBlock({
  title = 'TSX',
  code,
}: {
  title?: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code.trim()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="docs-code-wrap">
      <div className="docs-code-bar">
        <span>{title}</span>
        <button
          type="button"
          className="code-copy-btn"
          onClick={handleCopy}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <HighlightedCode code={code} />
    </div>
  );
}

/* ============================================================================
 * AG Charts-Style Interactive <DocExample> Runner
 * Supports Preview / Code / Split views + live reactive controls + code copy
 * ============================================================================ */

export interface DocExampleProps {
  id?: string;
  kicker?: string;
  title: string;
  description?: string;
  controls?: React.ReactNode;
  code: string;
  codeTitle?: string;
  defaultView?: 'preview' | 'split' | 'code';
  children: React.ReactNode;
}

export function DocExample({
  id,
  kicker,
  title,
  description,
  controls,
  code,
  codeTitle = 'React (TSX)',
  defaultView = 'preview',
  children,
}: DocExampleProps) {
  const [view, setView] = useState<'preview' | 'split' | 'code'>(defaultView);
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard?.writeText(code.trim()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <section id={id} className="doc-example">
      <div className="doc-example-head">
        <div className="doc-example-meta">
          {kicker && <div className="figure-kicker">{kicker}</div>}
          <h3 className="doc-example-title">{title}</h3>
          {description && <p className="doc-example-desc">{description}</p>}
        </div>

        <div className="doc-example-bar-actions">
          <div className="seg-group" role="group" aria-label="Example view mode">
            <button
              type="button"
              className={`seg-btn ${view === 'preview' ? 'active' : ''}`}
              onClick={() => setView('preview')}
            >
              Preview
            </button>
            <button
              type="button"
              className={`seg-btn ${view === 'split' ? 'active' : ''}`}
              onClick={() => setView('split')}
            >
              Split
            </button>
            <button
              type="button"
              className={`seg-btn ${view === 'code' ? 'active' : ''}`}
              onClick={() => setView('code')}
            >
              Code
            </button>
          </div>
          <button type="button" className="seg-btn standalone-btn" onClick={copyCode}>
            {copied ? '✓ Copied' : 'Copy TSX'}
          </button>
        </div>
      </div>

      {controls && <div className="doc-example-controls">{controls}</div>}

      <div className={`doc-example-body view-${view}`}>
        {view !== 'code' && <div className="doc-example-stage">{children}</div>}
        {view !== 'preview' && (
          <div className="doc-example-code-pane">
            <div className="docs-code-bar">
              <span>{codeTitle} · Live Synced</span>
              <span className="mono">{code.trim().split('\n').length} lines</span>
            </div>
            <HighlightedCode code={code} />
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * Filterable API Reference Table
 * ============================================================================ */

export interface ApiRow {
  name: string;
  type: string;
  defaultValue?: string;
  description: string;
  isNew?: boolean;
  required?: boolean;
}

export function ApiTable({
  id,
  title,
  rows,
  searchable,
}: {
  id?: string;
  title?: string;
  rows: readonly ApiRow[];
  searchable?: boolean;
}) {
  const [filter, setFilter] = useState('');
  const showSearch = searchable ?? rows.length >= 8;

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [rows, filter]);

  return (
    <div id={id} className="api-table-wrap">
      {(title || showSearch) && (
        <div className="api-table-header">
          {title ? <h3 className="api-table-title">{title}</h3> : <span />}
          {showSearch && (
            <input
              type="text"
              className="api-filter-input"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Filter ${rows.length} properties…`}
            />
          )}
        </div>
      )}
      <div className="api-table-scroll">
        <table className="docs-table">
          <thead>
            <tr>
              <th style={{ width: '22%' }}>Property</th>
              <th style={{ width: '28%' }}>Type</th>
              <th style={{ width: '13%' }}>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.name}>
                <td>
                  <code className="prop-name">{row.name}</code>
                  {row.required && <span className="pill-req">REQ</span>}
                  {row.isNew && <span className="pill-new">NEW</span>}
                </td>
                <td>
                  <code className="prop-type">{row.type}</code>
                </td>
                <td>
                  <code className="prop-def">{row.defaultValue ?? '—'}</code>
                </td>
                <td>{row.description}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} style={{ color: 'var(--ink-muted)', textAlign: 'center', padding: 18 }}>
                  No properties match &ldquo;{filter}&rdquo;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * Editorial Callout
 * ============================================================================ */

export function Callout({
  kind = 'note',
  title,
  children,
}: {
  kind?: 'note' | 'tip' | 'warning' | 'new';
  title?: string;
  children: React.ReactNode;
}) {
  const defaultTitle =
    kind === 'tip' ? 'Tip' : kind === 'warning' ? 'Important' : kind === 'new' ? 'Customization Upgrade' : 'Note';
  return (
    <div className={`docs-callout callout-${kind}`}>
      <div className="callout-kicker">{title ?? defaultTitle}</div>
      <div>{children}</div>
    </div>
  );
}

/* ============================================================================
 * DocPage Shell with Breadcrumb, Right TOC Rail & Prev/Next Pagination
 * ============================================================================ */

export function DocPage({
  pageId,
  onNavigate,
  children,
}: {
  pageId: PageId;
  onNavigate: (id: PageId) => void;
  children: React.ReactNode;
}) {
  const meta = getPageMeta(pageId);
  const idx = DOC_PAGES.findIndex((p) => p.id === pageId);
  const prevPage = idx > 0 ? DOC_PAGES[idx - 1] : null;
  const nextPage = idx >= 0 && idx < DOC_PAGES.length - 1 ? DOC_PAGES[idx + 1] : null;
  const [activeHeading, setActiveHeading] = useState<string>(meta.headings[0]?.id ?? '');

  useEffect(() => {
    setActiveHeading(meta.headings[0]?.id ?? '');
    if (meta.headings.length === 0) return;

    const handleScroll = () => {
      let current = meta.headings[0].id;
      for (const h of meta.headings) {
        const el = document.getElementById(h.id);
        if (el) {
          const top = el.getBoundingClientRect().top;
          if (top <= 130) current = h.id;
        }
      }
      setActiveHeading(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pageId, meta.headings]);

  const jumpToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveHeading(id);
    }
  };

  return (
    <div className="doc-page-grid">
      <article className="doc-article">
        <header className="doc-page-header">
          <div className="doc-breadcrumb">
            <span>{meta.group}</span>
            <span className="crumb-sep">/</span>
            <span>{meta.shortTitle}</span>
            {meta.badge && <span className={`nav-badge badge-${meta.badge.toLowerCase()}`}>{meta.badge}</span>}
          </div>
          <h1 className="doc-page-title">{meta.title}</h1>
          <p className="doc-page-lead">{meta.description}</p>
        </header>

        <div className="doc-page-body">{children}</div>

        <nav className="doc-pager" aria-label="Page pagination">
          {prevPage ? (
            <button type="button" className="pager-btn pager-prev" onClick={() => onNavigate(prevPage.id)}>
              <span className="pager-kicker">← Previous</span>
              <span className="pager-title">{prevPage.shortTitle}</span>
              <span className="pager-group">{prevPage.group}</span>
            </button>
          ) : (
            <span />
          )}
          {nextPage ? (
            <button type="button" className="pager-btn pager-next" onClick={() => onNavigate(nextPage.id)}>
              <span className="pager-kicker">Next →</span>
              <span className="pager-title">{nextPage.shortTitle}</span>
              <span className="pager-group">{nextPage.group}</span>
            </button>
          ) : (
            <span />
          )}
        </nav>
      </article>

      {meta.headings.length > 0 && (
        <aside className="doc-toc" aria-label="On this page">
          <div className="toc-heading">On This Page</div>
          <ul className="toc-list">
            {meta.headings.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className={`toc-link ${activeHeading === h.id ? 'active' : ''}`}
                  onClick={() => jumpToHeading(h.id)}
                >
                  {h.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="toc-divider" />
          <div className="toc-meta">
            <div>Package: <code>slate</code></div>
            <div>Zero Runtime Deps</div>
            <div>Canvas 2D + WebGL2</div>
          </div>
        </aside>
      )}
    </div>
  );
}

/* ============================================================================
 * Global Ctrl+K Command Search Modal
 * ============================================================================ */

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  pageId: PageId;
}

export function SearchModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (pageId: PageId) => void;
}) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResultItem[] = [];

    for (const p of DOC_PAGES) {
      if (
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.shortTitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        out.push({
          id: `page-${p.id}`,
          title: p.title,
          subtitle: p.description,
          badge: p.group,
          pageId: p.id,
        });
      }
    }

    if (q) {
      for (const sym of API_SEARCH_SYMBOLS) {
        if (
          sym.name.toLowerCase().includes(q) ||
          sym.summary.toLowerCase().includes(q) ||
          sym.kind.toLowerCase().includes(q)
        ) {
          out.push({
            id: `sym-${sym.name}`,
            title: sym.name,
            subtitle: sym.summary,
            badge: sym.kind,
            pageId: sym.pageId,
          });
        }
      }
    }

    return out.slice(0, 14);
  }, [query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  if (!open) return null;

  const selectItem = (item: SearchResultItem) => {
    onNavigate(item.pageId);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(results.length - 1, c + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === 'Enter' && results[cursor]) {
      e.preventDefault();
      selectItem(results[cursor]);
    }
  };

  return (
    <div className="search-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Search Slate docs">
      <div className="search-dialog" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="search-input-row">
          <span className="search-icon" aria-hidden="true">⌘</span>
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search charts, components, hooks, props, themes, plugins…"
          />
          <button type="button" className="seg-btn" onClick={onClose}>
            ESC
          </button>
        </div>

        <div className="search-results">
          {results.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`search-row ${i === cursor ? 'selected' : ''}`}
              onMouseEnter={() => setCursor(i)}
              onClick={() => selectItem(item)}
            >
              <div className="search-row-top">
                <span className="search-row-title">{item.title}</span>
                <span className="search-row-badge">{item.badge}</span>
              </div>
              <div className="search-row-sub">{item.subtitle}</div>
            </button>
          ))}
          {results.length === 0 && (
            <div className="search-empty">No matching documentation pages or API symbols for &ldquo;{query}&rdquo;.</div>
          )}
        </div>

        <div className="search-footer">
          <span>↑↓ Navigate</span>
          <span>↵ Open</span>
          <span>ESC Close</span>
        </div>
      </div>
    </div>
  );
}
