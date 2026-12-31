import { useState } from 'react';
import { ArrowUpRight, Download, ShieldAlert, Layers, Send } from 'lucide-react';
import { DEPARTMENTS, ARCHITECTURE_ROADMAP } from '../core/departments';
import type { ApprovalRequest, DepartmentId, DepartmentSpec } from '../core/types';

interface DepartmentsViewProps {
  onRunDepartmentPrompt: (dept: DepartmentId, prompt: string) => void;
  onQueueApproval: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
}

type WorkbenchTab = 'whatsapp' | 'social' | 'ads' | 'document';

export function DepartmentsView({ onRunDepartmentPrompt, onQueueApproval }: DepartmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | DepartmentSpec['status']>('all');
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('whatsapp');
  const [notice, setNotice] = useState<string | null>(null);

  // Workbench states
  const [waClient, setWaClient] = useState('Arjun — Studio Web Project');
  const [waDraft, setWaDraft] = useState(
    'Vanakkam Arjun! Proposal ready panniten — 3D landing page + CMS admin dashboard with 3-week timeline. Tomorrow 4 PM IST call lock pannalama?'
  );

  const [socialPlatform, setSocialPlatform] = useState('Instagram & LinkedIn');
  const [socialCaption, setSocialCaption] = useState(
    'Building Project THOR while studying B.Sc AI & DS and directing short films in Chennai. Code meets cinema. #AI #Filmmaking #Chennai #Builders'
  );

  const [adsCampaign, setAdsCampaign] = useState('Chennai AI & Web Development Search');
  const [adsDailyInr, setAdsDailyInr] = useState('500');
  const [adsKeywords, setAdsKeywords] = useState('web developer chennai, ai automation studio, custom software india');

  const [docTitle, setDocTitle] = useState('Client Discovery Summary');
  const [docFormat, setDocFormat] = useState<'md' | 'txt' | 'csv'>('md');
  const [docContent, setDocContent] = useState(
    '# Meeting Summary — Client Discovery\n\n- Project: Responsive portfolio & 3D showcase\n- Owner: Gokul\n- Next step: Share revised quotation after approval\n- Timeline: 3 weeks from sign-off\n'
  );

  const filtered =
    statusFilter === 'all' ? DEPARTMENTS : DEPARTMENTS.filter((d) => d.status === statusFilter);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 5000);
  };

  const handleQueueWhatsapp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waClient.trim() || !waDraft.trim()) return;
    onQueueApproval({
      level: 2,
      department: 'BUSINESS',
      action: `Send WhatsApp reply to ${waClient.trim()}`,
      targetApp: 'WhatsApp Business API (Requires Connection)',
      sharedInfo: `Reply draft addressed to ${waClient.trim()}`,
      estimatedCost: 'INR 0 (reply window)',
      consequences: 'External client message will be sent only after API connection and explicit approval.',
      payloadPreview: waDraft.trim(),
    });
    showNotice('WhatsApp draft queued in Security -> Approvals (Level 2 Owner Confirmation).');
  };

  const handleQueueSocial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socialCaption.trim()) return;
    onQueueApproval({
      level: 2,
      department: 'SOCIAL',
      action: `Publish post on ${socialPlatform}`,
      targetApp: `${socialPlatform} (Requires OAuth Connection)`,
      sharedInfo: 'Public caption and hashtags',
      estimatedCost: 'INR 0 (organic post)',
      consequences: 'Content will appear publicly under your brand account once connected and approved.',
      payloadPreview: socialCaption.trim(),
    });
    showNotice('Social media draft queued in Security -> Approvals (Level 2 Owner Confirmation).');
  };

  const handleQueueAds = (e: React.FormEvent) => {
    e.preventDefault();
    const numericBudget = Number(adsDailyInr);
    if (!adsCampaign.trim() || Number.isNaN(numericBudget) || numericBudget <= 0) return;
    onQueueApproval({
      level: 3,
      department: 'ADS',
      action: `Approve Google Ads budget for "${adsCampaign.trim()}"`,
      targetApp: 'Google Ads API (Requires Billing & Developer Token)',
      sharedInfo: `Keywords: ${adsKeywords.trim()}`,
      estimatedCost: `INR ${numericBudget.toLocaleString()} / day (INR ${(numericBudget * 7).toLocaleString()} / week cap)`,
      consequences: 'Financial expenditure occurs ONLY after Google Ads OAuth/billing setup and explicit Level 3 approval.',
      payloadPreview: `Campaign: ${adsCampaign.trim()} | Daily Cap: INR ${numericBudget} | Keywords: ${adsKeywords.trim()}`,
    });
    showNotice(`Google Ads budget request (INR ${numericBudget}/day) queued as Level 3 Financial Approval.`);
  };

  const handleDownloadDocument = () => {
    const safeName = (docTitle.trim() || 'thor-document').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    let payload = docContent;
    let mime = 'text/plain;charset=utf-8';
    if (docFormat === 'md') {
      mime = 'text/markdown;charset=utf-8';
    } else if (docFormat === 'csv') {
      mime = 'text/csv;charset=utf-8';
      const lines = docContent
        .split('\n')
        .filter((l) => l.trim().length > 0)
        .map((line, idx) => `${idx + 1},"${line.replace(/"/g, '""')}"`);
      payload = `Line,Content\n${lines.join('\n')}`;
    }
    const blob = new Blob([payload], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.${docFormat}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${safeName}.${docFormat} locally.`);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#040814] px-4 sm:px-8 py-6 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sky-400/15 pb-6">
          <div>
            <h1 className="font-display text-3xl font-semibold text-slate-100">
              Departments & System Blueprint
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              All 15 THOR departments operate under the shared Level 1–4 permission engine. Readiness statuses honestly distinguish active MVP modules from integrations requiring external APIs or desktop bridges.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#081229] border border-sky-400/15">
            {(['all', 'Active', 'Draft & Prep', 'Requires External API'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  statusFilter === status
                    ? 'bg-sky-500 text-[#040814]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {status === 'all' ? 'All (15)' : status}
              </button>
            ))}
          </div>
        </section>

        {notice && (
          <div
            role="status"
            className="px-4 py-3 rounded-lg bg-[#0b1f3a] border border-sky-400/40 text-sm text-sky-100 flex items-center justify-between gap-3"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs text-sky-300 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Interactive Approval-Gated Workbench */}
        <section className="rounded-xl bg-[#081126] border border-sky-400/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-sky-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Action Workbench
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Draft communications, social posts, ad budgets, or exportable reports without bypassing owner approval.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#050b1a] border border-sky-400/15">
              {(
                [
                  { id: 'whatsapp', label: 'WhatsApp' },
                  { id: 'social', label: 'Social Post' },
                  { id: 'ads', label: 'Google Ads' },
                  { id: 'document', label: 'Export Doc' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkbenchTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    workbenchTab === tab.id
                      ? 'bg-[#d4a853] text-[#080d1a]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5">
            {workbenchTab === 'whatsapp' && (
              <form onSubmit={handleQueueWhatsapp} className="space-y-4 max-w-3xl">
                <div>
                  <label htmlFor="wa-client" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Client or Contact
                  </label>
                  <input
                    id="wa-client"
                    value={waClient}
                    onChange={(e) => setWaClient(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="wa-draft" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Draft Reply (Tamil / English / Tanglish)
                  </label>
                  <textarea
                    id="wa-draft"
                    rows={3}
                    value={waDraft}
                    onChange={(e) => setWaDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#d4a853] text-[#080d1a] font-semibold text-sm hover:bg-[#e2ba6d] transition-colors cursor-pointer flex items-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>Queue for Level 2 Approval</span>
                </button>
              </form>
            )}

            {workbenchTab === 'social' && (
              <form onSubmit={handleQueueSocial} className="space-y-4 max-w-3xl">
                <div>
                  <label htmlFor="soc-plat" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Target Platform(s)
                  </label>
                  <input
                    id="soc-plat"
                    value={socialPlatform}
                    onChange={(e) => setSocialPlatform(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="soc-cap" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Caption & Hashtags
                  </label>
                  <textarea
                    id="soc-cap"
                    rows={3}
                    value={socialCaption}
                    onChange={(e) => setSocialCaption(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-[#d4a853] text-[#080d1a] font-semibold text-sm hover:bg-[#e2ba6d] transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Queue Post for Owner Review</span>
                </button>
              </form>
            )}

            {workbenchTab === 'ads' && (
              <form onSubmit={handleQueueAds} className="space-y-4 max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ads-camp" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Campaign Name
                    </label>
                    <input
                      id="ads-camp"
                      value={adsCampaign}
                      onChange={(e) => setAdsCampaign(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="ads-budget" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Proposed Daily Budget (INR)
                    </label>
                    <input
                      id="ads-budget"
                      type="number"
                      min="1"
                      value={adsDailyInr}
                      onChange={(e) => setAdsDailyInr(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 tabular-nums font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ads-kw" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Target Search Keywords
                  </label>
                  <input
                    id="ads-kw"
                    value={adsKeywords}
                    onChange={(e) => setAdsKeywords(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-lg bg-amber-500 text-[#080d1a] font-semibold text-sm hover:bg-amber-400 transition-colors cursor-pointer flex items-center gap-2"
                >
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>Submit for Level 3 Financial Approval</span>
                </button>
              </form>
            )}

            {workbenchTab === 'document' && (
              <div className="space-y-4 max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="doc-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Document Title
                    </label>
                    <input
                      id="doc-title"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-fmt" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Format
                    </label>
                    <select
                      id="doc-fmt"
                      value={docFormat}
                      onChange={(e) => setDocFormat(e.target.value as 'md' | 'txt' | 'csv')}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100 cursor-pointer"
                    >
                      <option value="md">Markdown (.md)</option>
                      <option value="txt">Plain Text (.txt)</option>
                      <option value="csv">Spreadsheet (.csv)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="doc-body" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Content
                  </label>
                  <textarea
                    id="doc-body"
                    rows={5}
                    value={docContent}
                    onChange={(e) => setDocContent(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm font-mono text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDownloadDocument}
                  className="px-4 py-2.5 rounded-lg bg-sky-500 text-[#040814] font-semibold text-sm hover:bg-sky-400 transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download .{docFormat} File</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 15 Departments Grid */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-100">
            15 Modular Departments
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((dept) => (
              <article
                key={dept.id}
                className="flex flex-col justify-between p-5 rounded-xl bg-[#081126] border border-sky-400/15 hover:border-sky-400/35 transition-colors"
              >
                <div>
                  <div className="text-xs font-mono text-slate-400 mb-2">
                    <span
                      className={
                        dept.status === 'Active'
                          ? 'text-sky-300'
                          : dept.status === 'Draft & Prep'
                            ? 'text-[#d4a853]'
                            : 'text-amber-300'
                      }
                    >
                      {dept.status}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>Level {dept.defaultLevel}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-sky-300/90 mt-0.5">{dept.shortTitle}</p>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed">{dept.description}</p>
                  <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                    <span className="text-slate-300 font-medium">Dependency:</span> {dept.dependencies}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-sky-400/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onRunDepartmentPrompt(dept.id, dept.samplePrompt)}
                    className="text-xs font-semibold text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Send sample task</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Architecture Blueprint & Phased Roadmap */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#d4a853]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-slate-100">
              System Architecture & Implementation Roadmap
            </h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {ARCHITECTURE_ROADMAP.map((phase) => (
              <div
                key={phase.phase}
                className="p-5 rounded-xl bg-[#081126] border border-sky-400/15 space-y-3"
              >
                <div className="text-xs font-mono text-slate-400">
                  <span className="text-[#d4a853] font-medium">{phase.phase}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{phase.complexity} Complexity</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-sky-300">{phase.status}</span>
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  {phase.title}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">{phase.notes}</p>
                <ul className="pt-2 border-t border-sky-400/10 space-y-1 text-xs text-slate-400 font-mono">
                  {phase.modules.map((mod) => (
                    <li key={mod}>• {mod}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
