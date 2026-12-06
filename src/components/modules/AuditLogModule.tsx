import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, ShieldAlert } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import type { AuditLogRecord } from '../../types/schema';
import { formatDateTimePH } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

const MODULES: Array<AuditLogRecord['module']> = [
  'Auth',
  'Residents',
  'Households',
  'Certificates',
  'Blotter',
  'Officials',
  'Reports',
  'System',
];

export const AuditLogModule: React.FC = () => {
  const { db, currentUser, resetDemoDatabase } = useDatabase();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<'ALL' | AuditLogRecord['module']>('ALL');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.audit_logs.filter((log) => {
      if (moduleFilter !== 'ALL' && log.module !== moduleFilter) return false;
      if (!q) return true;
      return [log.user_name, log.action, log.module, log.target_id, log.details]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [db.audit_logs, search, moduleFilter]);

  if (currentUser?.role !== 'admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-2" />
        <h2 className="text-base font-semibold text-slate-900">Restricted Access</h2>
        <p className="text-sm text-slate-500 mt-1">
          Only the Barangay Secretary (Admin) can inspect system Audit Logs.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Audit Log</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {db.audit_logs.length} recorded accountability events (RA 10173 traceability)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user, action, target ID, or details..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value as 'ALL' | AuditLogRecord['module'])}
            aria-label="Filter audit logs by module"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
          >
            <option value="ALL">All Modules</option>
            {MODULES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Timestamp</th>
                <th className="py-3 px-4 whitespace-nowrap">User / Role</th>
                <th className="py-3 px-4 whitespace-nowrap">Module · Action</th>
                <th className="py-3 px-4 whitespace-nowrap">Target Ref</th>
                <th className="py-3 px-4">Activity Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDateTimePH(log.timestamp)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-medium text-slate-900">{log.user_name}</div>
                    <div className="text-xs text-slate-500 capitalize">{log.user_role}</div>
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span className="font-semibold text-slate-800">{log.module}</span> ·{' '}
                    <span className="font-mono text-slate-600">{log.action}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {log.target_id}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmReset}
        title="Reset Demonstration Database"
        message="Restore all Barangay Lias sample records (residents, households, certificates, blotters, officials) back to the initial demonstration seed? Any custom edits stored in your browser will be replaced."
        confirmLabel="Reset Seed Data"
        variant="warning"
        onConfirm={() => {
          resetDemoDatabase();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};
