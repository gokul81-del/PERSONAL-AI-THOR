import { useState } from 'react';
import { ShieldCheck, ShieldAlert, Check, X, Download } from 'lucide-react';
import { classifyAction, isExplicitOwnerApproval } from '../core/permissions';
import type { ApprovalRequest, AuditEntry, OperatingMode, GraphicsMode } from '../core/types';

interface SecurityViewProps {
  approvals: ApprovalRequest[];
  auditLogs: AuditEntry[];
  operatingMode: OperatingMode;
  graphicsMode: GraphicsMode;
  memoryCount: number;
  onDecideApproval: (id: string, decision: 'approved' | 'rejected') => void;
  onChangeOperatingMode: (mode: OperatingMode) => void;
  onChangeGraphicsMode: (mode: GraphicsMode) => void;
}

export function SecurityView({
  approvals,
  auditLogs,
  operatingMode,
  graphicsMode,
  memoryCount,
  onDecideApproval,
  onChangeOperatingMode,
  onChangeGraphicsMode,
}: SecurityViewProps) {
  const [policyTestInput, setPolicyTestInput] = useState(
    'Increase Google Ads budget to INR 2000 per day'
  );
  const [confirmWords, setConfirmWords] = useState<Record<string, string>>({});
  const [confirmWarning, setConfirmWarning] = useState<string | null>(null);
  const [auditFilter, setAuditFilter] = useState<'all' | AuditEntry['outcome']>('all');

  const pending = approvals.filter((a) => a.status === 'pending');
  const resolved = approvals.filter((a) => a.status !== 'pending');
  const policyPreview = classifyAction(policyTestInput);

  const filteredLogs =
    auditFilter === 'all' ? auditLogs : auditLogs.filter((l) => l.outcome === auditFilter);

  const handleExplicitApprove = (req: ApprovalRequest) => {
    const typed = confirmWords[req.id] || '';
    // For Level 3 financial approval, enforce explicit phrase check (rejects vague text!)
    if (req.level === 3 && !isExplicitOwnerApproval(typed)) {
      setConfirmWarning(
        `Level 3 Financial Approval requires typing an explicit confirmation ("Approve" or "Confirm"). Vague phrases like "${typed || '(empty)'}" are rejected.`
      );
      return;
    }
    setConfirmWarning(null);
    setConfirmWords((prev) => {
      const next = { ...prev };
      delete next[req.id];
      return next;
    });
    onDecideApproval(req.id, 'approved');
  };

  const handleExportAuditCsv = () => {
    const header = 'Timestamp,Department,Level,Outcome,Action,Details';
    const rows = auditLogs.map(
      (entry) =>
        `"${entry.timestamp}","${entry.department}",${entry.level},"${entry.outcome}","${entry.action.replace(/"/g, '""')}","${entry.details.replace(/"/g, '""')}"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'thor-audit-log.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const levelCounts = [1, 2, 3, 4].map((lvl) => ({
    level: lvl,
    count: auditLogs.filter((e) => e.level === lvl).length,
  }));

  return (
    <div className="flex-1 overflow-y-auto bg-[#040814] px-4 sm:px-8 py-6 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-sky-400/15 pb-5">
          <div>
            <h1 className="font-display text-3xl font-semibold text-slate-100">
              Security, Approvals & Audit
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Gokul is the final authority for all sensitive operations. Every Level 2 communication and Level 3 financial action requires explicit confirmation before execution.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <button
              type="button"
              onClick={() => onChangeOperatingMode(operatingMode === 'online' ? 'offline' : 'online')}
              className="px-3 py-2 rounded-lg bg-[#081229] border border-sky-400/25 text-sky-200 cursor-pointer"
            >
              Mode: {operatingMode === 'online' ? 'Online' : 'Offline'}
            </button>
            <select
              aria-label="3D Graphics preset"
              value={graphicsMode}
              onChange={(e) => onChangeGraphicsMode(e.target.value as GraphicsMode)}
              className="px-3 py-2 rounded-lg bg-[#081229] border border-sky-400/25 text-slate-200 cursor-pointer"
            >
              <option value="low">Graphics: Low</option>
              <option value="medium">Graphics: Medium</option>
              <option value="high">Graphics: High</option>
            </select>
          </div>
        </header>

        {/* Real Analytics Summary Row (strictly derived from live app state) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#081126] border border-sky-400/15">
            <p className="text-xs text-slate-400">Pending Approvals</p>
            <p className="font-display text-2xl font-semibold text-[#d4a853] tabular-nums mt-1">
              {pending.length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#081126] border border-sky-400/15">
            <p className="text-xs text-slate-400">Audit Events Recorded</p>
            <p className="font-display text-2xl font-semibold text-sky-300 tabular-nums mt-1">
              {auditLogs.length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#081126] border border-sky-400/15">
            <p className="text-xs text-slate-400">Level 4 Blocked</p>
            <p className="font-display text-2xl font-semibold text-red-300 tabular-nums mt-1">
              {auditLogs.filter((l) => l.outcome === 'blocked').length}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#081126] border border-sky-400/15">
            <p className="text-xs text-slate-400">Stored Memories</p>
            <p className="font-display text-2xl font-semibold text-slate-100 tabular-nums mt-1">
              {memoryCount}
            </p>
          </div>
        </section>

        {/* Owner Approval Queue */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#d4a853]" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-slate-100">
              Owner Approval Queue ({pending.length})
            </h2>
          </div>

          {confirmWarning && (
            <p role="alert" className="text-xs text-amber-100 bg-amber-500/15 border border-amber-400/40 rounded-lg p-3">
              {confirmWarning}
            </p>
          )}

          {pending.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#081126] border border-sky-400/15 text-sm text-slate-400">
              No pending approvals. Draft a WhatsApp reply, social post, or Google Ads budget in Departments to queue a confirmation request.
            </div>
          ) : (
            <div className="space-y-4">
              {pending.map((req) => (
                <article
                  key={req.id}
                  className="p-5 rounded-xl bg-[#0a142d] border border-[#d4a853]/35 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-[#e8c67a]">
                        Level {req.level} · {req.level === 3 ? 'Financial Approval' : 'Owner Confirmation'} · {req.department}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-slate-100 mt-1">
                        {req.action}
                      </h3>
                    </div>
                    <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                      {new Date(req.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                    <div>
                      <dt className="text-slate-400">Account / Application</dt>
                      <dd className="text-slate-200 mt-0.5">{req.targetApp}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Estimated Cost</dt>
                      <dd className="text-[#f0d08a] font-mono mt-0.5">{req.estimatedCost}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Information Shared</dt>
                      <dd className="text-slate-200 mt-0.5">{req.sharedInfo}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Consequences</dt>
                      <dd className="text-slate-200 mt-0.5">{req.consequences}</dd>
                    </div>
                  </dl>

                  <div className="p-3 rounded-lg bg-[#040918] border border-sky-400/15 text-xs font-mono text-slate-300 whitespace-pre-wrap">
                    {req.payloadPreview}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {req.level === 3 && (
                      <input
                        type="text"
                        value={confirmWords[req.id] || ''}
                        onChange={(e) =>
                          setConfirmWords((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        aria-label={`Type Approve to confirm ${req.action}`}
                        placeholder='Type "Approve" for Level 3...'
                        className="px-3 py-2 rounded-lg bg-[#040918] border border-[#d4a853]/40 text-xs text-slate-100 placeholder-slate-500 min-w-[220px]"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleExplicitApprove(req)}
                      className="px-4 py-2 rounded-lg bg-[#d4a853] text-[#080d1a] text-xs font-semibold hover:bg-[#e2ba6d] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmWarning(null);
                        onDecideApproval(req.id, 'rejected');
                      }}
                      className="px-4 py-2 rounded-lg bg-red-500/15 border border-red-400/35 text-red-200 text-xs font-semibold hover:bg-red-500/25 flex items-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {resolved.length > 0 && (
            <div className="pt-2 space-y-2">
              <h3 className="text-xs font-mono text-slate-400">Recently Decided</h3>
              <div className="space-y-2">
                {resolved.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 rounded-lg bg-[#081126] border border-sky-400/10 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-slate-300">{item.action}</span>
                    <span
                      className={`font-mono capitalize shrink-0 ${
                        item.status === 'approved' ? 'text-sky-300' : 'text-red-300'
                      }`}
                    >
                      {item.status} (Level {item.level})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Permission Policy Classifier Tester */}
        <section className="rounded-xl bg-[#081126] border border-sky-400/20 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-sky-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Permission Policy Simulator (Levels 1–4)
            </h2>
          </div>
          <input
            type="text"
            value={policyTestInput}
            onChange={(e) => setPolicyTestInput(e.target.value)}
            aria-label="Test action against THOR permission engine"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#040918] border border-sky-400/20 text-sm text-slate-100"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono bg-[#040918] border border-sky-400/15 rounded-lg p-4">
            <div className="space-y-1.5">
              <div>
                Result:{' '}
                <span
                  className={
                    policyPreview.level === 4
                      ? 'text-red-300'
                      : policyPreview.level >= 2
                        ? 'text-[#f0d08a]'
                        : 'text-sky-300'
                  }
                >
                  {policyPreview.label}
                </span>
              </div>
              <div>Department: {policyPreview.department}</div>
              <div>Target: {policyPreview.targetApp}</div>
            </div>
            <div className="space-y-1.5 text-slate-300">
              <div>Cost: {policyPreview.estimatedCost}</div>
              <div>Rationale: {policyPreview.reason}</div>
            </div>
          </div>
          <p className="text-xs font-mono text-slate-400 tabular-nums">
            Audit distribution:{' '}
            {levelCounts.map((c) => `L${c.level}: ${c.count}`).join(' · ')}
          </p>
        </section>

        {/* Audit Log */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-slate-100">Audit Log</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#081229] border border-sky-400/15">
                {(['all', 'executed', 'queued', 'approved', 'rejected', 'blocked'] as const).map(
                  (outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => setAuditFilter(outcome)}
                      className={`px-2.5 py-1 rounded text-xs capitalize cursor-pointer ${
                        auditFilter === outcome
                          ? 'bg-sky-500 text-[#040814] font-medium'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {outcome}
                    </button>
                  )
                )}
              </div>
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="px-3 py-1.5 rounded-lg bg-[#0b1630] border border-sky-400/25 text-xs text-sky-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-sky-400/15 bg-[#081126]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sky-400/15 text-slate-400 font-mono">
                <tr>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Dept</th>
                  <th className="px-4 py-3 font-medium">Level</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-4 py-3 font-medium">Action & Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10">
                {filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-sky-400/5">
                    <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200 whitespace-nowrap">
                      {entry.department}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200 tabular-nums whitespace-nowrap">
                      Level {entry.level}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono capitalize whitespace-nowrap ${
                        entry.outcome === 'blocked' || entry.outcome === 'rejected'
                          ? 'text-red-300'
                          : entry.outcome === 'queued'
                            ? 'text-[#f0d08a]'
                            : 'text-sky-300'
                      }`}
                    >
                      {entry.outcome}
                    </td>
                    <td className="px-4 py-3 text-slate-200">
                      <span className="font-medium block">{entry.action}</span>
                      <span className="text-slate-400 text-[11px]">{entry.details}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
