import { CornerDownLeft, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  items: CommandItem[];
  onClose: () => void;
}

export function CommandPalette({ open, items, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        (i.hint && i.hint.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[activeIdx]) {
      e.preventDefault();
      filtered[activeIdx].onSelect();
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-[#0C0E12]/55 backdrop-blur-[2px] p-4 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#E2DFD7] rounded-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E2DFD7]">
          <Search className="w-4 h-4 text-[#68707C] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view or run an action…"
            className="flex-1 bg-transparent text-sm text-[#0C0E12] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={onClose}
            className="p-1 text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#68707C]">
              No matching pages or actions.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                  idx === activeIdx ? 'bg-[#EFECE5]' : 'hover:bg-[#F9F8F5]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#0C0E12] truncate">{item.label}</div>
                  <div className="text-[11px] text-[#68707C] truncate">
                    {item.group}
                    {item.hint ? ` · ${item.hint}` : ''}
                  </div>
                </div>
                {idx === activeIdx ? (
                  <CornerDownLeft className="w-3.5 h-3.5 text-[#68707C] shrink-0" />
                ) : null}
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E2DFD7] flex items-center justify-between text-[11px] text-[#68707C]">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span className="font-mono">ESC</span>
        </div>
      </div>
    </div>
  );
}
