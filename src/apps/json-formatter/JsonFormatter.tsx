import React, { useState, useCallback, useMemo } from 'react';
import './JsonFormatter.css';

type IndentSize = 2 | 4 | 0;
type ViewMode = 'formatted' | 'tree';

interface TreeNodeProps {
  keyName: string | null;
  value: unknown;
  searchTerm: string;
  defaultExpanded?: boolean;
}

function highlightKey(text: string, searchTerm: string): React.ReactNode {
  if (!searchTerm) return text;
  const idx = text.toLowerCase().indexOf(searchTerm.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="jf-highlight-match">{text.slice(idx, idx + searchTerm.length)}</span>
      {text.slice(idx + searchTerm.length)}
    </>
  );
}

function keyMatches(key: string, searchTerm: string): boolean {
  if (!searchTerm) return true;
  return key.toLowerCase().includes(searchTerm.toLowerCase());
}

function treeContainsMatch(value: unknown, searchTerm: string): boolean {
  if (!searchTerm) return true;
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((v) => {
      if (v !== null && typeof v === 'object') return treeContainsMatch(v, searchTerm);
      return false;
    });
  }
  return Object.keys(value).some(
    (k) => keyMatches(k, searchTerm) || treeContainsMatch((value as Record<string, unknown>)[k], searchTerm)
  );
}

function renderPrimitive(value: unknown): React.ReactNode {
  if (value === null) return <span className="jf-null">null</span>;
  if (typeof value === 'string')
    return <span className="jf-string">"{value}"</span>;
  if (typeof value === 'number')
    return <span className="jf-number">{String(value)}</span>;
  if (typeof value === 'boolean')
    return <span className="jf-boolean">{String(value)}</span>;
  return <span>{String(value)}</span>;
}

function TreeNode({ keyName, value, searchTerm, defaultExpanded = true }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const isObject = value !== null && typeof value === 'object';
  const isArray = Array.isArray(value);

  if (!isObject) {
    return (
      <li className="jf-tree-item">
        {keyName !== null && (
          <>
            <span className="jf-key">{highlightKey(keyName, searchTerm)}</span>
            <span className="jf-punctuation">: </span>
          </>
        )}
        {renderPrimitive(value)}
      </li>
    );
  }

  const entries = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  const filtered = searchTerm
    ? entries.filter(([k, v]) => {
        if (!isArray && keyMatches(k, searchTerm)) return true;
        if (v !== null && typeof v === 'object') return treeContainsMatch(v, searchTerm);
        return false;
      })
    : entries;

  const openBracket = isArray ? '[' : '{';
  const closeBracket = isArray ? ']' : '}';
  const count = filtered.length;

  return (
    <li className="jf-tree-item">
      <span className="jf-tree-toggle" onClick={() => setExpanded(!expanded)}>
        {expanded ? '\u25BC' : '\u25B6'}
      </span>
      {keyName !== null && (
        <>
          <span className="jf-key">{highlightKey(keyName, searchTerm)}</span>
          <span className="jf-punctuation">: </span>
        </>
      )}
      <span className="jf-bracket">{openBracket}</span>
      {!expanded && (
        <span className="jf-collapsed-preview">
          {' '}{count} {count === 1 ? 'item' : 'items'}{' '}
        </span>
      )}
      {!expanded && <span className="jf-bracket">{closeBracket}</span>}
      {expanded && (
        <>
          <ul className="jf-tree">
            {filtered.map(([k, v]) => (
              <TreeNode
                key={k}
                keyName={isArray ? null : k}
                value={v}
                searchTerm={searchTerm}
              />
            ))}
          </ul>
          <span className="jf-bracket">{closeBracket}</span>
        </>
      )}
    </li>
  );
}

function syntaxHighlight(json: string): React.ReactNode[] {
  const lines = json.split('\n');
  return lines.map((line, i) => (
    <div key={i} className="jf-formatted-line">
      <span className="jf-line-num">{i + 1}</span>
      {colorize(line)}
    </div>
  ));
}

function colorize(line: string): React.ReactNode {
  // Tokenize a single line of JSON with syntax colors
  const parts: React.ReactNode[] = [];
  let i = 0;
  let partKey = 0;

  while (i < line.length) {
    const ch = line[i];

    if (ch === ' ' || ch === '\t') {
      let ws = '';
      while (i < line.length && (line[i] === ' ' || line[i] === '\t')) {
        ws += line[i];
        i++;
      }
      parts.push(<span key={partKey++}>{ws}</span>);
      continue;
    }

    if (ch === '"') {
      // Find closing quote
      let end = i + 1;
      while (end < line.length && line[end] !== '"') {
        if (line[end] === '\\') end++;
        end++;
      }
      end++; // include closing quote
      const str = line.slice(i, end);
      // Check if this is a key (followed by colon)
      const rest = line.slice(end).trimStart();
      if (rest.startsWith(':')) {
        parts.push(<span key={partKey++} className="jf-key">{str}</span>);
      } else {
        parts.push(<span key={partKey++} className="jf-string">{str}</span>);
      }
      i = end;
      continue;
    }

    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      let num = '';
      while (i < line.length && /[\d.eE+\-]/.test(line[i])) {
        num += line[i];
        i++;
      }
      parts.push(<span key={partKey++} className="jf-number">{num}</span>);
      continue;
    }

    if (line.slice(i, i + 4) === 'true') {
      parts.push(<span key={partKey++} className="jf-boolean">true</span>);
      i += 4;
      continue;
    }
    if (line.slice(i, i + 5) === 'false') {
      parts.push(<span key={partKey++} className="jf-boolean">false</span>);
      i += 5;
      continue;
    }
    if (line.slice(i, i + 4) === 'null') {
      parts.push(<span key={partKey++} className="jf-null">null</span>);
      i += 4;
      continue;
    }

    // Brackets, colons, commas
    parts.push(<span key={partKey++} className="jf-punctuation">{ch}</span>);
    i++;
  }

  return <>{parts}</>;
}

function parseError(e: unknown, input: string): string {
  const msg = e instanceof Error ? e.message : String(e);
  // Try to extract position from error message
  const posMatch = msg.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = parseInt(posMatch[1], 10);
    const before = input.slice(0, pos);
    const lineNum = before.split('\n').length;
    const col = pos - before.lastIndexOf('\n');
    return `Error at line ${lineNum}, column ${col}:\n${msg}`;
  }
  return msg;
}

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<IndentSize>(2);
  const [viewMode, setViewMode] = useState<ViewMode>('formatted');
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(false);

  const parsed = useMemo(() => {
    if (!input.trim()) return { ok: true as const, value: undefined, formatted: '' };
    try {
      const value = JSON.parse(input);
      const formatted = indent === 0 ? JSON.stringify(value) : JSON.stringify(value, null, indent);
      return { ok: true as const, value, formatted };
    } catch (e) {
      return { ok: false as const, error: parseError(e, input) };
    }
  }, [input, indent]);

  const handleCopy = useCallback(() => {
    if (parsed.ok && parsed.formatted) {
      navigator.clipboard.writeText(parsed.formatted).then(() => {
        setToast(true);
        setTimeout(() => setToast(false), 1500);
      });
    }
  }, [parsed]);

  return (
    <div className="jf-container">
      <div className="jf-toolbar">
        <div className="jf-tabs">
          <button className={indent === 2 ? 'jf-active' : ''} onClick={() => setIndent(2)}>
            2 Space
          </button>
          <button className={indent === 4 ? 'jf-active' : ''} onClick={() => setIndent(4)}>
            4 Space
          </button>
          <button className={indent === 0 ? 'jf-active' : ''} onClick={() => setIndent(0)}>
            Minify
          </button>
        </div>
        <div className="jf-view-tabs">
          <button
            className={viewMode === 'formatted' ? 'jf-active' : ''}
            onClick={() => setViewMode('formatted')}
          >
            Formatted
          </button>
          <button
            className={viewMode === 'tree' ? 'jf-active' : ''}
            onClick={() => setViewMode('tree')}
          >
            Tree
          </button>
        </div>
        <button className="jf-copy" onClick={handleCopy} disabled={!parsed.ok || !parsed.formatted}>
          Copy
        </button>
        <input
          className="jf-search-input"
          type="text"
          placeholder="Filter by key name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <div className="jf-main">
        <div className="jf-panel">
          <div className="jf-panel-header">Input</div>
          <textarea
            className="jf-input-area"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Paste or type JSON here...'
            spellCheck={false}
          />
        </div>
        <div className="jf-divider" />
        <div className="jf-panel">
          <div className="jf-panel-header">Output</div>
          <div className="jf-output">
            {!input.trim() && <div className="jf-empty">Paste JSON in the left panel to get started</div>}
            {input.trim() && !parsed.ok && (
              <div className="jf-error">{parsed.error}</div>
            )}
            {parsed.ok && parsed.formatted && viewMode === 'formatted' && (
              <div>{syntaxHighlight(parsed.formatted)}</div>
            )}
            {parsed.ok && parsed.value !== undefined && viewMode === 'tree' && (
              <ul className="jf-tree">
                <TreeNode keyName={null} value={parsed.value} searchTerm={searchTerm} />
              </ul>
            )}
          </div>
        </div>
      </div>
      {toast && <div className="jf-copy-toast">Copied to clipboard</div>}
    </div>
  );
}
