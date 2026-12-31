import { useState } from 'react';
import { Plus, Trash2, Search, Download, ShieldCheck, Edit3, Check, X } from 'lucide-react';
import { validateNewMemory } from '../core/memory';
import type { MemoryCategory, MemoryItem } from '../core/types';

interface MemoryViewProps {
  memories: MemoryItem[];
  onAddMemory: (item: MemoryItem) => void;
  onUpdateMemory: (id: string, patch: Partial<MemoryItem>) => void;
  onDeleteMemory: (id: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | MemoryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'personal', label: 'Personal' },
  { id: 'education', label: 'Education' },
  { id: 'creative', label: 'Creative' },
  { id: 'business', label: 'Business' },
];

export function MemoryView({
  memories,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
}: MemoryViewProps) {
  const [filterCat, setFilterCat] = useState<'all' | MemoryCategory>('all');
  const [query, setQuery] = useState('');

  // Add form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('personal');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [sensitive, setSensitive] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const filtered = memories.filter((item) => {
    const matchCat = filterCat === 'all' || item.category === filterCat;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q) ||
      item.tags.some((t) => t.toLowerCase().includes(q));
    return matchCat && matchQuery;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const check = validateNewMemory({ title, content, category });
    if (!check.valid) {
      setFormError(check.error || 'Invalid memory entry.');
      return;
    }

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    onAddMemory({
      id: `mem-${Date.now()}`,
      category,
      title: title.trim(),
      content: content.trim(),
      tags: parsedTags.length > 0 ? parsedTags : [category],
      sensitive,
      updatedAt: new Date().toISOString().slice(0, 10),
    });

    setTitle('');
    setContent('');
    setTagsText('');
    setSensitive(false);
    setFormSuccess('Memory saved to owner-controlled local vault.');
  };

  const handleStartEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditContent(item.content);
    setEditError(null);
  };

  const handleSaveEdit = (item: MemoryItem) => {
    const check = validateNewMemory({
      title: item.title,
      content: editContent,
      category: item.category,
    });
    if (!check.valid) {
      setEditError(check.error || 'Cannot save this update.');
      return;
    }
    onUpdateMemory(item.id, {
      content: editContent.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setEditingId(null);
    setEditError(null);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(memories, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'thor-memory-vault.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#040814] px-4 sm:px-8 py-6 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sky-400/15 pb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-slate-100">
              THOR Memory Vault
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Personal, education, creative, and business memory organized separately. Sensitive records are excluded from default cloud retrieval, and passwords, OTPs, or banking credentials are blocked automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="px-4 py-2 rounded-lg bg-[#0b1630] border border-sky-400/25 text-xs font-medium text-sky-200 hover:border-sky-400 flex items-center gap-2 self-start cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Add Memory Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-[#081126] border border-sky-400/20 p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#d4a853]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-100">
                Add Authorized Memory
              </h2>
            </div>

            <div>
              <label htmlFor="mem-cat" className="block text-xs font-medium text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="mem-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryCategory)}
                className="w-full px-3 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 cursor-pointer"
              >
                <option value="personal">Personal</option>
                <option value="education">Education</option>
                <option value="creative">Creative</option>
                <option value="business">Business</option>
              </select>
            </div>

            <div>
              <label htmlFor="mem-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                Title
              </label>
              <input
                id="mem-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Short Film Title Idea"
                className="w-full px-3 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 placeholder-slate-500"
              />
            </div>

            <div>
              <label htmlFor="mem-content" className="block text-xs font-medium text-slate-300 mb-1.5">
                Memory Details
              </label>
              <textarea
                id="mem-content"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Useful context for future tasks (never passwords or OTPs)"
                className="w-full px-3 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 placeholder-slate-500"
              />
            </div>

            <div>
              <label htmlFor="mem-tags" className="block text-xs font-medium text-slate-300 mb-1.5">
                Tags (comma separated)
              </label>
              <input
                id="mem-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="cinema, script, chennai"
                className="w-full px-3 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 placeholder-slate-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sensitive}
                onChange={(e) => setSensitive(e.target.checked)}
                className="rounded border-sky-400/40"
              />
              <span>Mark as private (exclude from automatic cloud prompts)</span>
            </label>

            {formError && (
              <p role="alert" className="text-xs text-red-200 bg-red-500/15 border border-red-400/40 rounded-lg p-3">
                {formError}
              </p>
            )}
            {formSuccess && (
              <p role="status" className="text-xs text-sky-200 bg-sky-500/15 border border-sky-400/40 rounded-lg p-3">
                {formSuccess}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-sky-500 text-[#040814] font-semibold text-sm hover:bg-sky-400 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Save Memory</span>
            </button>
          </form>

          {/* Memory List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#081229] border border-sky-400/15">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFilterCat(cat.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                      filterCat === cat.id
                        ? 'bg-sky-500 text-[#040814]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search memory vault"
                  placeholder="Search memory..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#081229] border border-sky-400/20 text-sm text-slate-100 placeholder-slate-500"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <p className="p-6 rounded-xl bg-[#081126] border border-sky-400/15 text-sm text-slate-400">
                No memories match this filter. Add a new memory record on the left.
              </p>
            ) : (
              <div className="space-y-3">
                {filtered.map((item) => (
                  <article
                    key={item.id}
                    className="p-5 rounded-xl bg-[#081126] border border-sky-400/15 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-slate-400">
                          <span className="capitalize text-sky-300">{item.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{item.sensitive ? 'Private (Local Only)' : 'Context Eligible'}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">Updated {item.updatedAt}</span>
                        </p>
                        <h3 className="font-display text-base font-semibold text-slate-100 mt-1">
                          {item.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(item)}
                          aria-label={`Edit memory '${item.title}'`}
                          className="p-2 rounded-md text-slate-400 hover:text-sky-300 hover:bg-slate-800/70 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(item.id)}
                          aria-label={`Delete memory '${item.title}'`}
                          className="p-2 rounded-md text-slate-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {editingId === item.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          aria-label={`Edit details for ${item.title}`}
                          className="w-full px-3 py-2 rounded-lg bg-[#040918] border border-sky-400/35 text-sm text-slate-100"
                        />
                        {editError && (
                          <p role="alert" className="text-xs text-red-300">
                            {editError}
                          </p>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item)}
                            className="px-3 py-1.5 rounded-md bg-sky-500 text-[#040814] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-300 leading-relaxed">{item.content}</p>
                    )}

                    <p className="text-[11px] font-mono text-slate-400">
                      Tags: {item.tags.join(' · ')}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
