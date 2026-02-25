import React, { useState, useEffect, useCallback } from 'react';
import './MarkdownNotes.css';

interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

const STORAGE_KEY = 'markdown-notes-data';

function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveNotes(notes: Note[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function extractTitle(content: string): string {
  const firstLine = content.trim().split('\n')[0] || '';
  const cleaned = firstLine.replace(/^#+\s*/, '').trim();
  return cleaned || 'Untitled';
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const month = d.toLocaleString('default', { month: 'short' });
  const day = d.getDate();
  const hour = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 || 12;
  return `${month} ${day}, ${h}:${min} ${ampm}`;
}

// Simple markdown parser — no external libraries
function parseMarkdown(src: string): string {
  // Escape HTML
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const lines = src.split('\n');
  let html = '';
  let i = 0;
  let inUl = false;
  let inOl = false;

  const closeList = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };

  const inlineFormat = (text: string): string => {
    let out = esc(text);
    // images (before links)
    out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" style="max-width:100%"/>');
    // links
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    // bold + italic
    out = out.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
    // bold
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // italic
    out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // inline code
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    return out;
  };

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (line.startsWith('```')) {
      closeList();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(esc(lines[i]));
        i++;
      }
      i++; // skip closing ```
      html += `<pre><code>${codeLines.join('\n')}</code></pre>`;
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      closeList();
      i++;
      continue;
    }

    // Headers
    const headerMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headerMatch) {
      closeList();
      const level = headerMatch[1].length;
      html += `<h${level}>${inlineFormat(headerMatch[2])}</h${level}>`;
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      closeList();
      html += '<hr/>';
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      closeList();
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      html += `<blockquote><p>${inlineFormat(quoteLines.join(' '))}</p></blockquote>`;
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^[-*+]\s+(.+)/);
    if (ulMatch) {
      if (!inUl) { closeList(); html += '<ul>'; inUl = true; }
      html += `<li>${inlineFormat(ulMatch[1])}</li>`;
      i++;
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^\d+\.\s+(.+)/);
    if (olMatch) {
      if (!inOl) { closeList(); html += '<ol>'; inOl = true; }
      html += `<li>${inlineFormat(olMatch[1])}</li>`;
      i++;
      continue;
    }

    // Paragraph
    closeList();
    html += `<p>${inlineFormat(line)}</p>`;
    i++;
  }

  closeList();
  return html;
}

export default function MarkdownNotes() {
  const [notes, setNotes] = useState<Note[]>(loadNotes);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const n = loadNotes();
    return n.length > 0 ? n[0].id : null;
  });
  const [view, setView] = useState<'write' | 'preview'>('write');

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  const activeNote = notes.find((n) => n.id === activeId) || null;

  const addNote = useCallback(() => {
    const note: Note = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: 'Untitled',
      content: '',
      updatedAt: Date.now(),
    };
    setNotes((prev) => [note, ...prev]);
    setActiveId(note.id);
    setView('write');
  }, []);

  const deleteNote = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        if (activeId === id) {
          setActiveId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
    },
    [activeId],
  );

  const updateContent = useCallback(
    (content: string) => {
      if (!activeId) return;
      setNotes((prev) =>
        prev.map((n) =>
          n.id === activeId
            ? { ...n, content, title: extractTitle(content), updatedAt: Date.now() }
            : n,
        ),
      );
    },
    [activeId],
  );

  return (
    <div className="mn-container">
      <div className="mn-sidebar">
        <div className="mn-sidebar-header">
          <h2>Notes</h2>
          <button className="mn-add-btn" onClick={addNote} title="New note">
            +
          </button>
        </div>
        <div className="mn-note-list">
          {notes.map((note) => (
            <div
              key={note.id}
              className={`mn-note-item${note.id === activeId ? ' active' : ''}`}
              onClick={() => setActiveId(note.id)}
            >
              <div className="mn-note-item-text">
                <div className="mn-note-item-title">{note.title}</div>
                <div className="mn-note-item-date">{formatDate(note.updatedAt)}</div>
              </div>
              <button
                className="mn-delete-btn"
                onClick={(e) => deleteNote(note.id, e)}
                title="Delete note"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="mn-main">
        {activeNote ? (
          <>
            <div className="mn-toolbar">
              <button
                className={`mn-tab-btn${view === 'write' ? ' active' : ''}`}
                onClick={() => setView('write')}
              >
                Write
              </button>
              <button
                className={`mn-tab-btn${view === 'preview' ? ' active' : ''}`}
                onClick={() => setView('preview')}
              >
                Preview
              </button>
            </div>
            <div className="mn-editor-area">
              {view === 'write' ? (
                <textarea
                  className="mn-editor"
                  value={activeNote.content}
                  onChange={(e) => updateContent(e.target.value)}
                  placeholder="Start writing in markdown..."
                  autoFocus
                />
              ) : (
                <div
                  className="mn-preview"
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(activeNote.content) }}
                />
              )}
            </div>
          </>
        ) : (
          <div className="mn-empty">
            Create a note to get started
          </div>
        )}
      </div>
    </div>
  );
}
