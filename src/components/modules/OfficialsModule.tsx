import React, { useState } from 'react';
import { Award, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import type { OfficialRecord } from '../../types/schema';
import { formatDatePH } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface OfficialFormState {
  id?: string;
  full_name: string;
  position: string;
  committee: string;
  term_start: string;
  term_end: string;
  contact_number: string;
  status: 'Active' | 'On Leave' | 'Former';
  display_order: number;
}

const POSITION_OPTIONS = [
  'Punong Barangay',
  'Sangguniang Barangay Kagawad',
  'SK Chairperson',
  'Barangay Secretary',
  'Barangay Treasurer',
  'Barangay Record Keeper',
];

export const OfficialsModule: React.FC = () => {
  const { db, currentUser, upsertOfficial, deleteOfficial } = useDatabase();
  const isAdmin = currentUser?.role === 'admin';

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<OfficialFormState>({
    full_name: '',
    position: POSITION_OPTIONS[1],
    committee: '',
    term_start: '2023-11-30',
    term_end: '2026-12-31',
    contact_number: '',
    status: 'Active',
    display_order: db.officials.length + 1,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OfficialRecord | null>(null);

  const openCreate = () => {
    setForm({
      full_name: '',
      position: POSITION_OPTIONS[1],
      committee: '',
      term_start: '2023-11-30',
      term_end: '2026-12-31',
      contact_number: '',
      status: 'Active',
      display_order: db.officials.length + 1,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (off: OfficialRecord) => {
    setForm({ ...off });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      setFormError('Official full name is required.');
      return;
    }
    if (!form.committee.trim()) {
      setFormError('Committee or office assignment is required.');
      return;
    }
    const res = upsertOfficial({
      ...form,
      full_name: form.full_name.trim(),
      committee: form.committee.trim(),
      contact_number: form.contact_number.trim(),
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Unable to save official record.');
      return;
    }
    setModalOpen(false);
  };

  const punong = db.officials.find((o) =>
    o.position.toLowerCase().includes('punong barangay')
  );
  const otherOfficials = db.officials.filter((o) => o.id !== punong?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barangay Lias Officials</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sangguniang Barangay Council, SK Chairperson, Secretariat, and Treasury
            {!isAdmin && ' · Read-only view (Staff)'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Official</span>
          </button>
        )}
      </div>

      {/* Punong Barangay Feature Row */}
      {punong && (
        <div className="bg-white border border-emerald-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-700">
                {punong.position} · {punong.status}
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">{punong.full_name}</h2>
              <p className="text-sm text-slate-600 mt-0.5">{punong.committee}</p>
              <p className="text-xs text-slate-500 mt-1 tabular-nums">
                Term: {formatDatePH(punong.term_start)} – {formatDatePH(punong.term_end)}
                {punong.contact_number ? ` · ${punong.contact_number}` : ''}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openEdit(punong)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Edit
              </button>
            </div>
          )}
        </div>
      )}

      {/* Council & Appointed Officials Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-12 text-right">#</th>
                <th className="py-3 px-4">Official Name</th>
                <th className="py-3 px-4">Position</th>
                <th className="py-3 px-4">Committee / Office</th>
                <th className="py-3 px-4 whitespace-nowrap">Term Period</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                {isAdmin && (
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {otherOfficials.map((off) => (
                <tr key={off.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {off.display_order}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{off.full_name}</div>
                    {off.contact_number && (
                      <div className="text-xs text-slate-500 tabular-nums">{off.contact_number}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-800">{off.position}</td>
                  <td className="py-3 px-4 text-slate-600">{off.committee}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDatePH(off.term_start)} – {formatDatePH(off.term_end)}
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span
                      className={
                        off.status === 'Active'
                          ? 'text-emerald-700 font-semibold'
                          : 'text-slate-600 font-medium'
                      }
                    >
                      {off.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(off)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 rounded hover:bg-slate-100"
                          title="Edit Official"
                          aria-label={`Edit ${off.full_name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(off)}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                          title="Remove Official"
                          aria-label={`Remove ${off.full_name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Official Modal (Admin only) */}
      {modalOpen && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {form.id ? 'Edit Barangay Official' : 'Add Barangay Official'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hon. Juan D. Dela Cruz"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Position *</label>
                  <select
                    value={form.position}
                    onChange={(e) => setForm({ ...form, position: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {POSITION_OPTIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.display_order}
                    onChange={(e) =>
                      setForm({ ...form, display_order: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Committee / Office Assignment *
                </label>
                <input
                  type="text"
                  value={form.committee}
                  onChange={(e) => setForm({ ...form, committee: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Term Start
                  </label>
                  <input
                    type="date"
                    value={form.term_start}
                    onChange={(e) => setForm({ ...form, term_start: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Term End
                  </label>
                  <input
                    type="date"
                    value={form.term_end}
                    onChange={(e) => setForm({ ...form, term_end: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'Active' | 'On Leave' | 'Former',
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Former">Former</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contact Number
                </label>
                <input
                  type="text"
                  value={form.contact_number}
                  onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                >
                  Save Official
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Barangay Official"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.full_name} (${deleteTarget.position}) from the Barangay Lias officials roster?`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteOfficial(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
