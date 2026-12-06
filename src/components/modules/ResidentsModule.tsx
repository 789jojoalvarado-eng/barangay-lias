import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  CIVIL_STATUSES,
  PUROK_LIST,
  RESIDENT_TAGS,
  type CivilStatus,
  type ResidentRecord,
  type ResidentTag,
  type Sex,
} from '../../types/schema';
import {
  calculateAge,
  formatDatePH,
  formatFullName,
  isValidPHMobile,
} from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface ResidentFormState {
  id?: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  suffix: string;
  birthdate: string;
  sex: Sex;
  civil_status: CivilStatus;
  purok: string;
  street_address: string;
  contact_number: string;
  occupation: string;
  is_voter: boolean;
  tags: ResidentTag[];
}

const EMPTY_FORM: ResidentFormState = {
  first_name: '',
  middle_name: '',
  last_name: '',
  suffix: '',
  birthdate: '',
  sex: 'Male',
  civil_status: 'Single',
  purok: PUROK_LIST[0],
  street_address: '',
  contact_number: '',
  occupation: '',
  is_voter: true,
  tags: [],
};

export const ResidentsModule: React.FC = () => {
  const { db, upsertResident, deleteResident } = useDatabase();

  const [search, setSearch] = useState('');
  const [purokFilter, setPurokFilter] = useState<string>('ALL');
  const [sexFilter, setSexFilter] = useState<string>('ALL');
  const [voterFilter, setVoterFilter] = useState<'ALL' | 'VOTER' | 'NON_VOTER'>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ResidentFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [viewingResident, setViewingResident] = useState<ResidentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResidentRecord | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const filteredResidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.residents.filter((r) => {
      if (purokFilter !== 'ALL' && r.purok !== purokFilter) return false;
      if (sexFilter !== 'ALL' && r.sex !== sexFilter) return false;
      if (voterFilter === 'VOTER' && !r.is_voter) return false;
      if (voterFilter === 'NON_VOTER' && r.is_voter) return false;
      if (tagFilter !== 'ALL' && !r.tags.includes(tagFilter as ResidentTag)) return false;

      if (!q) return true;
      const haystack = [
        r.resident_code,
        formatFullName(r),
        r.last_name,
        r.first_name,
        r.street_address,
        r.purok,
        r.occupation,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [db.residents, search, purokFilter, sexFilter, voterFilter, tagFilter]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFeedbackError(null);
    setModalOpen(true);
  };

  const openEditModal = (resident: ResidentRecord) => {
    setForm({
      id: resident.id,
      first_name: resident.first_name,
      middle_name: resident.middle_name,
      last_name: resident.last_name,
      suffix: resident.suffix,
      birthdate: resident.birthdate,
      sex: resident.sex,
      civil_status: resident.civil_status,
      purok: resident.purok,
      street_address: resident.street_address,
      contact_number: resident.contact_number,
      occupation: resident.occupation,
      is_voter: resident.is_voter,
      tags: [...resident.tags],
    });
    setFormErrors({});
    setFeedbackError(null);
    setModalOpen(true);
  };

  const toggleTag = (tag: ResidentTag) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
    }));
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!form.first_name.trim()) errors.first_name = 'First name is required.';
    if (!form.last_name.trim()) errors.last_name = 'Last name is required.';
    if (!form.birthdate) {
      errors.birthdate = 'Birthdate is required.';
    } else if (new Date(form.birthdate) > new Date()) {
      errors.birthdate = 'Birthdate cannot be in the future.';
    }
    if (!form.street_address.trim()) errors.street_address = 'Street / house address is required.';
    if (!isValidPHMobile(form.contact_number)) {
      errors.contact_number = 'Use valid PH mobile format (e.g. 0917-123-4567).';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    const res = upsertResident({
      ...form,
      first_name: form.first_name.trim(),
      middle_name: form.middle_name.trim(),
      last_name: form.last_name.trim(),
      suffix: form.suffix.trim(),
      street_address: form.street_address.trim(),
      contact_number: form.contact_number.trim(),
      occupation: form.occupation.trim() || 'Unemployed / None',
    });
    if (!res.ok) {
      setFeedbackError(res.error ?? 'Failed to save resident.');
      return;
    }
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const res = deleteResident(deleteTarget.id);
    if (!res.ok) {
      setFeedbackError(res.error ?? 'Unable to delete resident.');
    } else {
      setFeedbackError(null);
    }
    setDeleteTarget(null);
  };

  const getResidentHousehold = (residentId: string) => {
    const membership = db.household_members.find((m) => m.resident_id === residentId);
    if (!membership) return null;
    const hh = db.households.find((h) => h.id === membership.household_id);
    return hh ? { household: hh, relationship: membership.relationship_to_head } : null;
  };

  const clearFilters = () => {
    setSearch('');
    setPurokFilter('ALL');
    setSexFilter('ALL');
    setVoterFilter('ALL');
    setTagFilter('ALL');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Residents Registry</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {filteredResidents.length} of {db.residents.length} registered residents in Barangay Lias
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Resident</span>
        </button>
      </div>

      {feedbackError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-700"
        >
          <span>{feedbackError}</span>
          <button
            type="button"
            onClick={() => setFeedbackError(null)}
            className="text-red-500 hover:text-red-700"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, street, occupation..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={purokFilter}
              onChange={(e) => setPurokFilter(e.target.value)}
              aria-label="Filter by Purok"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="ALL">All Puroks</option>
              {PUROK_LIST.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sexFilter}
              onChange={(e) => setSexFilter(e.target.value)}
              aria-label="Filter by Sex"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="ALL">All Sex</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filter by Tag"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="ALL">All Sectoral Tags</option>
              {RESIDENT_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'All Residents' },
                { id: 'VOTER', label: 'Registered Voters' },
                { id: 'NON_VOTER', label: 'Non-Voters' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVoterFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  voterFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(search || purokFilter !== 'ALL' || sexFilter !== 'ALL' || voterFilter !== 'ALL' || tagFilter !== 'ALL') && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Residents Data Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredResidents.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              No resident records match your current search or filter criteria.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing active filters or register a new Barangay Lias resident.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={clearFilters}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
              >
                Add Resident
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Code</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Age</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sex / Civil Status</th>
                  <th className="py-3 px-4">Purok &amp; Address</th>
                  <th className="py-3 px-4">Voter &amp; Tags</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredResidents.map((r) => {
                  const age = calculateAge(r.birthdate);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {r.resident_code}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{formatFullName(r)}</div>
                        <div className="text-xs text-slate-500">
                          {r.occupation}
                          {r.contact_number ? ` · ${r.contact_number}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {age}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {r.sex} · {r.civil_status}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{r.purok}</div>
                        <div className="text-xs text-slate-500 truncate max-w-[220px]">
                          {r.street_address}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{r.is_voter ? 'Registered Voter' : 'Non-Voter'}</div>
                        {r.tags.length > 0 && (
                          <div className="text-slate-500 font-medium mt-0.5">
                            {r.tags.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingResident(r)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 rounded hover:bg-slate-100"
                            title="View Details"
                            aria-label={`View ${formatFullName(r)}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 rounded hover:bg-slate-100"
                            title="Edit Resident"
                            aria-label={`Edit ${formatFullName(r)}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                            title="Delete Resident"
                            aria-label={`Delete ${formatFullName(r)}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Resident Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {form.id ? 'Edit Resident Profile' : 'Register New Resident'}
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

            <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  {formErrors.first_name && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.first_name}</p>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Middle Name
                  </label>
                  <input
                    type="text"
                    value={form.middle_name}
                    onChange={(e) => setForm({ ...form, middle_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  {formErrors.last_name && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.last_name}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Suffix</label>
                  <input
                    type="text"
                    placeholder="Jr. / Sr."
                    value={form.suffix}
                    onChange={(e) => setForm({ ...form, suffix: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Birthdate *{' '}
                    {form.birthdate && (
                      <span className="text-slate-500 font-normal tabular-nums">
                        ({calculateAge(form.birthdate)} yrs old)
                      </span>
                    )}
                  </label>
                  <input
                    type="date"
                    value={form.birthdate}
                    onChange={(e) => setForm({ ...form, birthdate: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  {formErrors.birthdate && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.birthdate}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sex *</label>
                  <select
                    value={form.sex}
                    onChange={(e) => setForm({ ...form, sex: e.target.value as Sex })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Civil Status *
                  </label>
                  <select
                    value={form.civil_status}
                    onChange={(e) =>
                      setForm({ ...form, civil_status: e.target.value as CivilStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {CIVIL_STATUSES.map((cs) => (
                      <option key={cs} value={cs}>
                        {cs}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Purok *</label>
                  <select
                    value={form.purok}
                    onChange={(e) => setForm({ ...form, purok: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {PUROK_LIST.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    House No. / Street / Sitio *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 14 Calle Rizal"
                    value={form.street_address}
                    onChange={(e) => setForm({ ...form, street_address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  {formErrors.street_address && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.street_address}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    placeholder="0917-000-0000"
                    value={form.contact_number}
                    onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                  {formErrors.contact_number && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.contact_number}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Occupation / Livelihood
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sari-Sari Store Owner"
                    value={form.occupation}
                    onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Electoral Status
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_voter}
                      onChange={(e) => setForm({ ...form, is_voter: e.target.checked })}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Registered Barangay Lias Voter</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Sectoral Classifications
                  </label>
                  <div className="flex flex-wrap gap-3">
                    {RESIDENT_TAGS.map((tag) => (
                      <label
                        key={tag}
                        className="inline-flex items-center gap-1.5 text-sm text-slate-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={form.tags.includes(tag)}
                          onChange={() => toggleTag(tag)}
                          className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                        />
                        <span>{tag}</span>
                      </label>
                    ))}
                  </div>
                </div>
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
                  {form.id ? 'Save Changes' : 'Save Resident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Resident Detail Modal */}
      {viewingResident && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {formatFullName(viewingResident)}
                </h2>
                <p className="text-xs font-mono text-slate-500">{viewingResident.resident_code}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingResident(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Birthdate &amp; Age</div>
                  <div className="font-medium text-slate-900 tabular-nums">
                    {formatDatePH(viewingResident.birthdate)} ({calculateAge(viewingResident.birthdate)}{' '}
                    yrs)
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Sex &amp; Civil Status</div>
                  <div className="font-medium text-slate-900">
                    {viewingResident.sex} · {viewingResident.civil_status}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Address</div>
                  <div className="font-medium text-slate-900">
                    {viewingResident.street_address}, {viewingResident.purok}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Contact &amp; Occupation</div>
                  <div className="font-medium text-slate-900">
                    {viewingResident.occupation}
                    {viewingResident.contact_number ? ` · ${viewingResident.contact_number}` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Voter &amp; Sectoral Tags</div>
                  <div className="font-medium text-slate-900">
                    {viewingResident.is_voter ? 'Registered Voter' : 'Non-Voter'}
                    {viewingResident.tags.length > 0
                      ? ` · ${viewingResident.tags.join(', ')}`
                      : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Linked Household</div>
                  {(() => {
                    const hhInfo = getResidentHousehold(viewingResident.id);
                    return hhInfo ? (
                      <div className="font-medium text-slate-900">
                        {hhInfo.household.household_no} ({hhInfo.relationship})
                      </div>
                    ) : (
                      <div className="text-slate-500">Not assigned to a household</div>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-3.5 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const r = viewingResident;
                  setViewingResident(null);
                  openEditModal(r);
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => setViewingResident(null)}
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
        title="Delete Resident Record"
        message={
          deleteTarget
            ? `Are you sure you want to permanently remove ${formatFullName(deleteTarget)} (${deleteTarget.resident_code}) from the Barangay Lias registry? This action will be recorded in the Audit Log.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
