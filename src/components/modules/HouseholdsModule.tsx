import React, { useMemo, useState } from 'react';
import { Home, Pencil, Plus, Search, Trash2, UserMinus, Users, X } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  HOUSEHOLD_RELATIONSHIPS,
  PUROK_LIST,
  type HouseholdRecord,
  type HousingType,
} from '../../types/schema';
import { calculateAge, formatFullName } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface MemberDraft {
  resident_id: string;
  relationship_to_head: string;
}

interface HouseholdFormState {
  id?: string;
  household_no: string;
  head_resident_id: string;
  purok: string;
  address: string;
  housing_type: HousingType;
  monthly_income_bracket: string;
  members: MemberDraft[];
}

const INCOME_BRACKETS = [
  'Below ₱10,000',
  '₱10,000 – ₱15,000',
  '₱15,000 – ₱25,000',
  '₱25,001 – ₱45,000',
  'Above ₱45,000',
];

const HOUSING_TYPES: HousingType[] = [
  'Owned',
  'Rented',
  'Living with Relatives',
  'Informal Settler',
];

export const HouseholdsModule: React.FC = () => {
  const { db, upsertHousehold, deleteHousehold } = useDatabase();

  const [search, setSearch] = useState('');
  const [purokFilter, setPurokFilter] = useState('ALL');
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(
    db.households[0]?.id ?? null
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<HouseholdFormState>({
    household_no: '',
    head_resident_id: '',
    purok: PUROK_LIST[0],
    address: '',
    housing_type: 'Owned',
    monthly_income_bracket: INCOME_BRACKETS[2],
    members: [],
  });
  const [memberToAdd, setMemberToAdd] = useState('');
  const [memberRelation, setMemberRelation] = useState('Spouse');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HouseholdRecord | null>(null);

  const residentMap = useMemo(() => {
    const map = new Map(db.residents.map((r) => [r.id, r]));
    return map;
  }, [db.residents]);

  const enrichedHouseholds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.households
      .map((hh) => {
        const head = residentMap.get(hh.head_resident_id);
        const members = db.household_members
          .filter((m) => m.household_id === hh.id)
          .map((m) => ({
            ...m,
            resident: residentMap.get(m.resident_id),
          }))
          .filter((m) => Boolean(m.resident));
        return { hh, head, members };
      })
      .filter(({ hh, head, members }) => {
        if (purokFilter !== 'ALL' && hh.purok !== purokFilter) return false;
        if (!q) return true;
        const headName = head ? formatFullName(head) : '';
        const memberNames = members
          .map((m) => (m.resident ? formatFullName(m.resident) : ''))
          .join(' ');
        return [hh.household_no, hh.address, hh.purok, headName, memberNames]
          .join(' ')
          .toLowerCase()
          .includes(q);
      });
  }, [db.households, db.household_members, residentMap, search, purokFilter]);

  const activeDetail = useMemo(() => {
    return (
      enrichedHouseholds.find((item) => item.hh.id === selectedHouseholdId) ??
      enrichedHouseholds[0] ??
      null
    );
  }, [enrichedHouseholds, selectedHouseholdId]);

  const openCreateModal = () => {
    const firstAvailableHead = db.residents[0]?.id ?? '';
    const headObj = residentMap.get(firstAvailableHead);
    setForm({
      household_no: `HH-LIAS-${String(db.households.length + 1).padStart(3, '0')}`,
      head_resident_id: firstAvailableHead,
      purok: headObj?.purok ?? PUROK_LIST[0],
      address: headObj?.street_address ?? '',
      housing_type: 'Owned',
      monthly_income_bracket: INCOME_BRACKETS[2],
      members: [],
    });
    setFormError(null);
    setMemberToAdd('');
    setModalOpen(true);
  };

  const openEditModal = (hh: HouseholdRecord) => {
    const existingMembers = db.household_members
      .filter((m) => m.household_id === hh.id && m.resident_id !== hh.head_resident_id)
      .map((m) => ({
        resident_id: m.resident_id,
        relationship_to_head: m.relationship_to_head,
      }));
    setForm({
      id: hh.id,
      household_no: hh.household_no,
      head_resident_id: hh.head_resident_id,
      purok: hh.purok,
      address: hh.address,
      housing_type: hh.housing_type,
      monthly_income_bracket: hh.monthly_income_bracket,
      members: existingMembers,
    });
    setFormError(null);
    setMemberToAdd('');
    setModalOpen(true);
  };

  const handleAddMemberToDraft = () => {
    if (!memberToAdd) return;
    if (memberToAdd === form.head_resident_id) {
      setFormError('The Household Head is automatically included.');
      return;
    }
    if (form.members.some((m) => m.resident_id === memberToAdd)) {
      setFormError('This resident is already listed in this household.');
      return;
    }
    setFormError(null);
    setForm((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { resident_id: memberToAdd, relationship_to_head: memberRelation },
      ],
    }));
    setMemberToAdd('');
  };

  const handleRemoveDraftMember = (residentId: string) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.filter((m) => m.resident_id !== residentId),
    }));
  };

  const handleSaveHousehold = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.head_resident_id) {
      setFormError('Please select a Household Head.');
      return;
    }
    if (!form.address.trim()) {
      setFormError('Household address is required.');
      return;
    }
    const res = upsertHousehold({
      household: {
        id: form.id,
        household_no: form.household_no.trim(),
        head_resident_id: form.head_resident_id,
        purok: form.purok,
        address: form.address.trim(),
        housing_type: form.housing_type,
        monthly_income_bracket: form.monthly_income_bracket,
      },
      members: form.members,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save household.');
      return;
    }
    if (res.data) setSelectedHouseholdId(res.data.id);
    setModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteHousehold(deleteTarget.id);
    if (selectedHouseholdId === deleteTarget.id) {
      setSelectedHouseholdId(null);
    }
    setDeleteTarget(null);
  };

  const availableMemberChoices = db.residents.filter(
    (r) =>
      r.id !== form.head_resident_id &&
      !form.members.some((m) => m.resident_id === r.id)
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Households Directory</h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {db.households.length} registered households · {db.household_members.length} linked
            members
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Household</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-7 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search household no., head name, member, or address..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>
        <div className="md:col-span-5">
          <select
            value={purokFilter}
            onChange={(e) => setPurokFilter(e.target.value)}
            aria-label="Filter households by Purok"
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
      </div>

      {/* Master-Detail Household View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {enrichedHouseholds.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="text-sm font-medium text-slate-700">No households found.</p>
              <p className="text-xs text-slate-500 mt-1">
                Create a household record to link a Household Head with family members.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {enrichedHouseholds.map(({ hh, head, members }) => {
                const isSelected = activeDetail?.hh.id === hh.id;
                return (
                  <button
                    key={hh.id}
                    type="button"
                    onClick={() => setSelectedHouseholdId(hh.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                        <span>{hh.household_no}</span>
                        <span>·</span>
                        <span>{hh.purok}</span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                        {head ? formatFullName(head) : 'Unassigned Head'}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">{hh.address}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-slate-800 tabular-nums">
                        {members.length}
                      </div>
                      <div className="text-[11px] text-slate-500">members</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Household Roster Panel */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {activeDetail ? (
            <div>
              <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-slate-500 tabular-nums">
                    {activeDetail.hh.household_no} · {activeDetail.hh.housing_type}
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                    {activeDetail.head
                      ? `${formatFullName(activeDetail.head)} Household`
                      : 'Household Roster'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeDetail.hh.address}, {activeDetail.hh.purok} · Income:{' '}
                    {activeDetail.hh.monthly_income_bracket}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(activeDetail.hh)}
                    className="p-2 text-slate-600 hover:text-emerald-700 border border-slate-200 rounded-md hover:bg-slate-50"
                    title="Edit Household"
                    aria-label="Edit Household"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(activeDetail.hh)}
                    className="p-2 text-slate-600 hover:text-red-700 border border-slate-200 rounded-md hover:bg-red-50"
                    title="Delete Household"
                    aria-label="Delete Household"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>Linked Household Members ({activeDetail.members.length})</span>
                  </h3>
                </div>

                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3">Member Name</th>
                        <th className="py-2.5 px-3">Relationship</th>
                        <th className="py-2.5 px-3 text-right">Age</th>
                        <th className="py-2.5 px-3">Occupation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {activeDetail.members.map((m) =>
                        m.resident ? (
                          <tr key={m.id}>
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {formatFullName(m.resident)}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              {m.relationship_to_head}
                            </td>
                            <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                              {calculateAge(m.resident.birthdate)}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">
                              {m.resident.occupation}
                            </td>
                          </tr>
                        ) : null
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-slate-500">
              <Home className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              Select a household on the left to view linked members.
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Household Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {form.id ? `Edit Household ${form.household_no}` : 'Create New Household'}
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

            <form onSubmit={handleSaveHousehold} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Household Number
                  </label>
                  <input
                    type="text"
                    value={form.household_no}
                    onChange={(e) => setForm({ ...form, household_no: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Household Head (Punong Tahanan) *
                  </label>
                  <select
                    value={form.head_resident_id}
                    onChange={(e) => {
                      const nextHeadId = e.target.value;
                      const headRec = residentMap.get(nextHeadId);
                      setForm((prev) => ({
                        ...prev,
                        head_resident_id: nextHeadId,
                        purok: headRec?.purok ?? prev.purok,
                        address: prev.address || headRec?.street_address || '',
                        members: prev.members.filter((m) => m.resident_id !== nextHeadId),
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    <option value="">Select resident...</option>
                    {db.residents.map((r) => (
                      <option key={r.id} value={r.id}>
                        {formatFullName(r)} ({r.purok})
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
                    Street / House Address *
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Housing Tenure
                  </label>
                  <select
                    value={form.housing_type}
                    onChange={(e) =>
                      setForm({ ...form, housing_type: e.target.value as HousingType })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {HOUSING_TYPES.map((ht) => (
                      <option key={ht} value={ht}>
                        {ht}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Household Income Bracket
                  </label>
                  <select
                    value={form.monthly_income_bracket}
                    onChange={(e) =>
                      setForm({ ...form, monthly_income_bracket: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {INCOME_BRACKETS.map((ib) => (
                      <option key={ib} value={ib}>
                        {ib}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Link Family Members */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Link Household Members</h3>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-6">
                    <select
                      value={memberToAdd}
                      onChange={(e) => setMemberToAdd(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="">Select resident to link...</option>
                      {availableMemberChoices.map((r) => (
                        <option key={r.id} value={r.id}>
                          {formatFullName(r)} ({r.purok})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={memberRelation}
                      onChange={(e) => setMemberRelation(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {HOUSEHOLD_RELATIONSHIPS.filter((rel) => rel !== 'Head').map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddMemberToDraft}
                      className="w-full px-3 py-2 text-sm font-medium text-white bg-slate-800 rounded-md hover:bg-slate-700"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
                  {form.head_resident_id && (
                    <div className="px-3 py-2 flex items-center justify-between text-sm bg-slate-50">
                      <span className="font-medium text-slate-900">
                        {(() => {
                          const headRes = residentMap.get(form.head_resident_id);
                          return headRes ? formatFullName(headRes) : 'Head';
                        })()}
                      </span>
                      <span className="text-xs font-medium text-slate-600">Head</span>
                    </div>
                  )}
                  {form.members.map((m) => {
                    const resObj = residentMap.get(m.resident_id);
                    return (
                      <div
                        key={m.resident_id}
                        className="px-3 py-2 flex items-center justify-between text-sm"
                      >
                        <div>
                          <span className="font-medium text-slate-800">
                            {resObj ? formatFullName(resObj) : m.resident_id}
                          </span>
                          <span className="text-xs text-slate-500 ml-2">
                            · {m.relationship_to_head}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftMember(m.resident_id)}
                          className="text-slate-400 hover:text-red-600 p-1"
                          aria-label="Remove member"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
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
                  {form.id ? 'Save Household' : 'Create Household'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Household Record"
        message={
          deleteTarget
            ? `Are you sure you want to delete Household ${deleteTarget.household_no} (${deleteTarget.address})? Residents will remain in the Residents Registry, but their household link will be removed.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
