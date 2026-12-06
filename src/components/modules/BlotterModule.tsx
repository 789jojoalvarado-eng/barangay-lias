import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Scale, Search, Trash2, X } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  BLOTTER_STATUSES,
  type BlotterRecord,
  type BlotterStatus,
  type PartyRole,
} from '../../types/schema';
import { formatDatePH, formatFullName } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface PartyDraft {
  party_role: PartyRole;
  resident_id: string | null;
  full_name: string;
  contact_number: string;
  address: string;
}

interface BlotterFormState {
  id?: string;
  blotter_no: string;
  incident_type: string;
  incident_date: string;
  incident_time: string;
  incident_location: string;
  incident_details: string;
  action_taken: string;
  status: BlotterStatus;
  parties: PartyDraft[];
}

const STATUS_TEXT_CLASS: Record<BlotterStatus, string> = {
  Open: 'text-red-700 font-semibold',
  Mediation: 'text-amber-700 font-semibold',
  Settled: 'text-emerald-700 font-semibold',
  Escalated: 'text-slate-700 font-semibold',
};

export const BlotterModule: React.FC = () => {
  const { db, upsertBlotter, deleteBlotter } = useDatabase();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BlotterStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlotterRecord | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<BlotterFormState>({
    blotter_no: '',
    incident_type: '',
    incident_date: new Date().toISOString().slice(0, 10),
    incident_time: '09:00',
    incident_location: '',
    incident_details: '',
    action_taken: '',
    status: 'Open',
    parties: [],
  });

  // Draft party input state
  const [newPartyRole, setNewPartyRole] = useState<PartyRole>('Complainant');
  const [newPartyResidentId, setNewPartyResidentId] = useState<string>('');
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyContact, setNewPartyContact] = useState('');
  const [newPartyAddress, setNewPartyAddress] = useState('');

  const residentMap = useMemo(
    () => new Map(db.residents.map((r) => [r.id, r])),
    [db.residents]
  );

  const enrichedBlotters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.blotters
      .map((b) => {
        const parties = db.blotter_parties.filter((p) => p.blotter_id === b.id);
        const complainants = parties.filter((p) => p.party_role === 'Complainant');
        const respondents = parties.filter((p) => p.party_role === 'Respondent');
        return { blotter: b, parties, complainants, respondents };
      })
      .filter(({ blotter, parties }) => {
        if (statusFilter !== 'ALL' && blotter.status !== statusFilter) return false;
        if (!q) return true;
        const partyNames = parties.map((p) => p.full_name).join(' ');
        return [
          blotter.blotter_no,
          blotter.incident_type,
          blotter.incident_location,
          blotter.incident_details,
          partyNames,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [db.blotters, db.blotter_parties, search, statusFilter]);

  const activeViewing = useMemo(() => {
    if (!viewingId) return null;
    return enrichedBlotters.find((item) => item.blotter.id === viewingId) ?? null;
  }, [enrichedBlotters, viewingId]);

  const openCreateModal = () => {
    setForm({
      blotter_no: `KP-LIAS-2026-${String(db.blotters.length + 40).padStart(3, '0')}`,
      incident_type: '',
      incident_date: new Date().toISOString().slice(0, 10),
      incident_time: '09:00',
      incident_location: '',
      incident_details: '',
      action_taken: 'Logged at Barangay Hall; Summons to be prepared.',
      status: 'Open',
      parties: [],
    });
    setNewPartyRole('Complainant');
    setNewPartyResidentId('');
    setNewPartyName('');
    setNewPartyContact('');
    setNewPartyAddress('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (b: BlotterRecord) => {
    const parties = db.blotter_parties
      .filter((p) => p.blotter_id === b.id)
      .map((p) => ({
        party_role: p.party_role,
        resident_id: p.resident_id,
        full_name: p.full_name,
        contact_number: p.contact_number,
        address: p.address,
      }));
    setForm({
      id: b.id,
      blotter_no: b.blotter_no,
      incident_type: b.incident_type,
      incident_date: b.incident_date,
      incident_time: b.incident_time,
      incident_location: b.incident_location,
      incident_details: b.incident_details,
      action_taken: b.action_taken,
      status: b.status,
      parties,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSelectPartyResident = (resId: string) => {
    setNewPartyResidentId(resId);
    const res = residentMap.get(resId);
    if (res) {
      setNewPartyName(formatFullName(res));
      setNewPartyContact(res.contact_number);
      setNewPartyAddress(`${res.street_address}, ${res.purok}`);
    } else {
      setNewPartyName('');
      setNewPartyContact('');
      setNewPartyAddress('');
    }
  };

  const handleAddParty = () => {
    if (!newPartyName.trim()) {
      setFormError('Party full name is required.');
      return;
    }
    setFormError(null);
    setForm((prev) => ({
      ...prev,
      parties: [
        ...prev.parties,
        {
          party_role: newPartyRole,
          resident_id: newPartyResidentId || null,
          full_name: newPartyName.trim(),
          contact_number: newPartyContact.trim(),
          address: newPartyAddress.trim() || 'Barangay Lias, Marilao',
        },
      ],
    }));
    setNewPartyResidentId('');
    setNewPartyName('');
    setNewPartyContact('');
    setNewPartyAddress('');
  };

  const handleRemoveParty = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      parties: prev.parties.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.incident_type.trim()) {
      setFormError('Incident type / nature of complaint is required.');
      return;
    }
    if (!form.incident_date) {
      setFormError('Incident date is required.');
      return;
    }
    if (!form.incident_location.trim()) {
      setFormError('Incident location is required.');
      return;
    }
    if (!form.incident_details.trim()) {
      setFormError('Incident narrative / details are required.');
      return;
    }
    const hasComplainant = form.parties.some((p) => p.party_role === 'Complainant');
    const hasRespondent = form.parties.some((p) => p.party_role === 'Respondent');
    if (!hasComplainant || !hasRespondent) {
      setFormError('Please add at least one Complainant and one Respondent.');
      return;
    }

    const res = upsertBlotter({
      blotter: {
        id: form.id,
        blotter_no: form.blotter_no.trim(),
        incident_type: form.incident_type.trim(),
        incident_date: form.incident_date,
        incident_time: form.incident_time,
        incident_location: form.incident_location.trim(),
        incident_details: form.incident_details.trim(),
        action_taken: form.action_taken.trim(),
        status: form.status,
      },
      parties: form.parties,
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save blotter case.');
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Blotter &amp; Katarungang Pambarangay
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {db.blotters.length} total cases · Lupong Tagapamayapa Conciliation Records
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>File Blotter Case</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blotter no., incident, complainant, respondent..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
          {(['ALL', ...BLOTTER_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'ALL' ? 'All Cases' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Blotter Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {enrichedBlotters.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Scale className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No blotter cases found.</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search/status filter or file a new Katarungang Pambarangay case.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Blotter No.</th>
                  <th className="py-3 px-4">Incident &amp; Location</th>
                  <th className="py-3 px-4">Complainant(s)</th>
                  <th className="py-3 px-4">Respondent(s)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Incident Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {enrichedBlotters.map(({ blotter, complainants, respondents }) => (
                  <tr key={blotter.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {blotter.blotter_no}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{blotter.incident_type}</div>
                      <div className="text-xs text-slate-500">{blotter.incident_location}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {complainants.map((c) => c.full_name).join(', ') || '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {respondents.map((r) => r.full_name).join(', ') || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDatePH(blotter.incident_date)} · {blotter.incident_time}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs">
                      <span className={STATUS_TEXT_CLASS[blotter.status]}>{blotter.status}</span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingId(blotter.id)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 rounded hover:bg-slate-100"
                          title="View Case"
                          aria-label={`View ${blotter.blotter_no}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(blotter)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 rounded hover:bg-slate-100"
                          title="Edit / Update Status"
                          aria-label={`Edit ${blotter.blotter_no}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(blotter)}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                          title="Delete Blotter"
                          aria-label={`Delete ${blotter.blotter_no}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Blotter Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {form.id ? `Update Blotter Case ${form.blotter_no}` : 'File New Blotter Case'}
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

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Blotter Case No.
                  </label>
                  <input
                    type="text"
                    value={form.blotter_no}
                    onChange={(e) => setForm({ ...form, blotter_no: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Incident Date *
                  </label>
                  <input
                    type="date"
                    value={form.incident_date}
                    onChange={(e) => setForm({ ...form, incident_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Incident Time
                  </label>
                  <input
                    type="time"
                    value={form.incident_time}
                    onChange={(e) => setForm({ ...form, incident_time: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nature of Complaint / Incident Type *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Boundary Dispute, Noise Complaint, Unsettled Debt"
                    value={form.incident_type}
                    onChange={(e) => setForm({ ...form, incident_type: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Case Status *
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as BlotterStatus })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {BLOTTER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Incident Location *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Purok 3 - Mabolo, Phase 1"
                  value={form.incident_location}
                  onChange={(e) => setForm({ ...form, incident_location: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Incident Details / Narrative *
                </label>
                <textarea
                  rows={3}
                  value={form.incident_details}
                  onChange={(e) => setForm({ ...form, incident_details: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Action Taken / Lupon Schedule
                </label>
                <textarea
                  rows={2}
                  value={form.action_taken}
                  onChange={(e) => setForm({ ...form, action_taken: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              {/* Parties Involved Section */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Parties Involved (Complainant &amp; Respondent) *
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4">
                    <select
                      value={newPartyRole}
                      onChange={(e) => setNewPartyRole(e.target.value as PartyRole)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="Complainant">Complainant</option>
                      <option value="Respondent">Respondent</option>
                      <option value="Witness">Witness</option>
                    </select>
                  </div>
                  <div className="sm:col-span-8">
                    <select
                      value={newPartyResidentId}
                      onChange={(e) => handleSelectPartyResident(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">-- Non-Resident / Enter Manually Below --</option>
                      {db.residents.map((r) => (
                        <option key={r.id} value={r.id}>
                          Resident: {formatFullName(r)} ({r.purok})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Full Name *"
                      value={newPartyName}
                      onChange={(e) => setNewPartyName(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      placeholder="Contact No."
                      value={newPartyContact}
                      onChange={(e) => setNewPartyContact(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      placeholder="Address"
                      value={newPartyAddress}
                      onChange={(e) => setNewPartyAddress(e.target.value)}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddParty}
                      className="w-full px-3 py-2 text-sm font-medium text-white bg-slate-800 rounded-md hover:bg-slate-700"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {form.parties.length > 0 && (
                  <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
                    {form.parties.map((p, idx) => (
                      <div
                        key={`${p.party_role}-${p.full_name}-${idx}`}
                        className="px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">{p.party_role}:</span>{' '}
                          <span className="font-medium text-slate-800">{p.full_name}</span>
                          {p.address && <span className="text-slate-500"> · {p.address}</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveParty(idx)}
                          className="text-slate-400 hover:text-red-600 p-1"
                          aria-label="Remove party"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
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
                  {form.id ? 'Save Case Update' : 'Record Blotter Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Blotter Detail Modal */}
      {activeViewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {activeViewing.blotter.blotter_no} ·{' '}
                  <span className={STATUS_TEXT_CLASS[activeViewing.blotter.status]}>
                    {activeViewing.blotter.status}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {activeViewing.blotter.incident_type}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingId(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close case details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Date &amp; Time</div>
                  <div className="font-medium text-slate-900 tabular-nums">
                    {formatDatePH(activeViewing.blotter.incident_date)} at{' '}
                    {activeViewing.blotter.incident_time}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Location</div>
                  <div className="font-medium text-slate-900">
                    {activeViewing.blotter.incident_location}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">Parties Involved</div>
                <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
                  {activeViewing.parties.map((p) => (
                    <div key={p.id} className="px-3 py-2 text-xs">
                      <span className="font-semibold text-slate-900">{p.party_role}: </span>
                      <span className="text-slate-800">{p.full_name}</span>
                      <span className="text-slate-500">
                        {' '}
                        · {p.address}
                        {p.contact_number ? ` · ${p.contact_number}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">Incident Details</div>
                <p className="text-slate-700 leading-relaxed">
                  {activeViewing.blotter.incident_details}
                </p>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">Action Taken / Lupon Notes</div>
                <p className="text-slate-700 leading-relaxed">
                  {activeViewing.blotter.action_taken || 'Pending initial action.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-3.5 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const b = activeViewing.blotter;
                  setViewingId(null);
                  openEditModal(b);
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Edit / Update Status
              </button>
              <button
                type="button"
                onClick={() => setViewingId(null)}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Blotter Case"
        message={
          deleteTarget
            ? `Permanently remove blotter case ${deleteTarget.blotter_no} (${deleteTarget.incident_type}) and its linked parties? This will be logged in the Audit Log.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteBlotter(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
