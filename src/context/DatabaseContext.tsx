import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  BarangayRepository,
  CertificateCreateInput,
  OfficialUpsertInput,
  ResidentUpsertInput,
  UpsertBlotterPayload,
  UpsertHouseholdPayload,
} from '../services/repository';
import type {
  BlotterRecord,
  CertificateRecord,
  DatabaseState,
  HouseholdRecord,
  OfficialRecord,
  ResidentRecord,
  UserRecord,
} from '../types/schema';
import { formatFullName, generateId } from '../utils/formatters';

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface DatabaseContextValue {
  db: DatabaseState;
  currentUser: UserRecord | null;
  login: (username: string, passcode: string) => ActionResult<UserRecord>;
  quickLogin: (role: 'admin' | 'staff') => void;
  logout: () => void;
  // Residents
  upsertResident: (input: ResidentUpsertInput) => ActionResult<ResidentRecord>;
  deleteResident: (residentId: string) => ActionResult;
  // Households
  upsertHousehold: (payload: UpsertHouseholdPayload) => ActionResult<HouseholdRecord>;
  deleteHousehold: (householdId: string) => ActionResult;
  // Certificates
  issueCertificate: (input: CertificateCreateInput) => ActionResult<CertificateRecord>;
  deleteCertificate: (certificateId: string) => ActionResult;
  // Blotters
  upsertBlotter: (payload: UpsertBlotterPayload) => ActionResult<BlotterRecord>;
  deleteBlotter: (blotterId: string) => ActionResult;
  // Officials (Admin only for mutations)
  upsertOfficial: (input: OfficialUpsertInput) => ActionResult<OfficialRecord>;
  deleteOfficial: (officialId: string) => ActionResult;
  // Reports / Audit
  logReportExport: (reportName: string, format: 'CSV' | 'PDF', rowCount: number) => void;
  resetDemoDatabase: () => ActionResult;
}

const DatabaseContext = createContext<DatabaseContextValue | undefined>(undefined);

const DEMO_PASSCODES: Record<string, string> = {
  'sec.delacruz': 'admin123',
  'staff.mendoza': 'staff123',
};

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => BarangayRepository.loadDatabase());
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(() => {
    const savedId = BarangayRepository.loadSessionUserId();
    if (!savedId) return null;
    const loaded = BarangayRepository.loadDatabase();
    return loaded.users.find((u) => u.id === savedId && u.is_active) ?? null;
  });

  useEffect(() => {
    BarangayRepository.saveDatabase(db);
  }, [db]);

  const commitState = (updater: (prev: DatabaseState) => DatabaseState) => {
    setDb((prev) => {
      const next = updater(prev);
      BarangayRepository.saveDatabase(next);
      return next;
    });
  };

  const login = (username: string, passcode: string): ActionResult<UserRecord> => {
    const normalized = username.trim().toLowerCase();
    const user = db.users.find((u) => u.username.toLowerCase() === normalized && u.is_active);
    if (!user) {
      return { ok: false, error: 'Account not found or inactive.' };
    }
    const expectedPass = DEMO_PASSCODES[user.username] ?? 'barangay123';
    if (passcode !== expectedPass) {
      return { ok: false, error: 'Incorrect passcode. Check the demo credentials below.' };
    }

    BarangayRepository.saveSessionUserId(user.id);
    setCurrentUser(user);
    commitState((prev) => ({
      ...prev,
      audit_logs: [
        BarangayRepository.createAuditEntry(
          user,
          'LOGIN',
          'Auth',
          user.id,
          `Signed in as ${user.full_name} (${user.position_title})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true, data: user };
  };

  const quickLogin = (role: 'admin' | 'staff') => {
    const user = db.users.find((u) => u.role === role && u.is_active);
    if (!user) return;
    BarangayRepository.saveSessionUserId(user.id);
    setCurrentUser(user);
    commitState((prev) => ({
      ...prev,
      audit_logs: [
        BarangayRepository.createAuditEntry(
          user,
          'LOGIN',
          'Auth',
          user.id,
          `Signed in via quick access as ${user.full_name} (${user.position_title})`
        ),
        ...prev.audit_logs,
      ],
    }));
  };

  const logout = () => {
    if (currentUser) {
      const userSnapshot = currentUser;
      commitState((prev) => ({
        ...prev,
        audit_logs: [
          BarangayRepository.createAuditEntry(
            userSnapshot,
            'LOGOUT',
            'Auth',
            userSnapshot.id,
            `Signed out (${userSnapshot.position_title})`
          ),
          ...prev.audit_logs,
        ],
      }));
    }
    BarangayRepository.saveSessionUserId(null);
    setCurrentUser(null);
  };

  const upsertResident = (input: ResidentUpsertInput): ActionResult<ResidentRecord> => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const now = new Date().toISOString();

    if (input.id) {
      const existing = db.residents.find((r) => r.id === input.id);
      if (!existing) return { ok: false, error: 'Resident record not found.' };

      const updated: ResidentRecord = {
        ...existing,
        ...input,
        id: existing.id,
        resident_code: existing.resident_code,
        created_at: existing.created_at,
        updated_at: now,
      };

      commitState((prev) => ({
        ...prev,
        residents: prev.residents.map((r) => (r.id === updated.id ? updated : r)),
        audit_logs: [
          BarangayRepository.createAuditEntry(
            currentUser,
            'UPDATE',
            'Residents',
            updated.resident_code,
            `Updated resident profile: ${formatFullName(updated)}`
          ),
          ...prev.audit_logs,
        ],
      }));
      return { ok: true, data: updated };
    }

    const nextSeq = String(db.residents.length + 1).padStart(4, '0');
    const created: ResidentRecord = {
      ...input,
      id: generateId('res'),
      resident_code: input.resident_code || `LIAS-2026-${nextSeq}`,
      created_at: now,
      updated_at: now,
    };

    commitState((prev) => ({
      ...prev,
      residents: [created, ...prev.residents],
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'CREATE',
          'Residents',
          created.resident_code,
          `Registered new resident: ${formatFullName(created)} (${created.purok})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true, data: created };
  };

  const deleteResident = (residentId: string): ActionResult => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const target = db.residents.find((r) => r.id === residentId);
    if (!target) return { ok: false, error: 'Resident not found.' };

    const isHead = db.households.some((h) => h.head_resident_id === residentId);
    if (isHead) {
      return {
        ok: false,
        error:
          'Cannot delete a resident who is assigned as a Household Head. Reassign or remove their household first.',
      };
    }

    commitState((prev) => ({
      ...prev,
      residents: prev.residents.filter((r) => r.id !== residentId),
      household_members: prev.household_members.filter((m) => m.resident_id !== residentId),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'DELETE',
          'Residents',
          target.resident_code,
          `Deleted resident record: ${formatFullName(target)}`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true };
  };

  const upsertHousehold = (payload: UpsertHouseholdPayload): ActionResult<HouseholdRecord> => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const now = new Date().toISOString();
    const { household, members } = payload;

    const headExists = db.residents.some((r) => r.id === household.head_resident_id);
    if (!headExists) {
      return { ok: false, error: 'Selected Household Head does not exist.' };
    }

    // Ensure head is included in household_members with relationship 'Head'
    const normalizedMembers = [
      { resident_id: household.head_resident_id, relationship_to_head: 'Head' },
      ...members.filter((m) => m.resident_id !== household.head_resident_id),
    ];

    if (household.id) {
      const existing = db.households.find((h) => h.id === household.id);
      if (!existing) return { ok: false, error: 'Household record not found.' };

      const updated: HouseholdRecord = {
        ...existing,
        ...household,
        id: existing.id,
        created_at: existing.created_at,
        updated_at: now,
      };

      const memberIdsToInclude = new Set(normalizedMembers.map((m) => m.resident_id));

      commitState((prev) => ({
        ...prev,
        households: prev.households.map((h) => (h.id === updated.id ? updated : h)),
        household_members: [
          // Keep members of other households that aren't being reassigned here
          ...prev.household_members.filter(
            (m) => m.household_id !== updated.id && !memberIdsToInclude.has(m.resident_id)
          ),
          ...normalizedMembers.map((m) => ({
            id: generateId('hm'),
            household_id: updated.id,
            resident_id: m.resident_id,
            relationship_to_head: m.relationship_to_head,
            added_at: now,
          })),
        ],
        audit_logs: [
          BarangayRepository.createAuditEntry(
            currentUser,
            'UPDATE',
            'Households',
            updated.household_no,
            `Updated household ${updated.household_no} (${normalizedMembers.length} member/s)`
          ),
          ...prev.audit_logs,
        ],
      }));
      return { ok: true, data: updated };
    }

    const nextSeq = String(db.households.length + 1).padStart(3, '0');
    const created: HouseholdRecord = {
      ...household,
      id: generateId('hh'),
      household_no: household.household_no || `HH-LIAS-${nextSeq}`,
      created_at: now,
      updated_at: now,
    };

    const memberIdsToInclude = new Set(normalizedMembers.map((m) => m.resident_id));

    commitState((prev) => ({
      ...prev,
      households: [created, ...prev.households],
      household_members: [
        ...prev.household_members.filter((m) => !memberIdsToInclude.has(m.resident_id)),
        ...normalizedMembers.map((m) => ({
          id: generateId('hm'),
          household_id: created.id,
          resident_id: m.resident_id,
          relationship_to_head: m.relationship_to_head,
          added_at: now,
        })),
      ],
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'CREATE',
          'Households',
          created.household_no,
          `Created household ${created.household_no} (${created.purok}, ${normalizedMembers.length} member/s)`
        ),
        ...prev.audit_logs,
      ],
    }));

    return { ok: true, data: created };
  };

  const deleteHousehold = (householdId: string): ActionResult => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const target = db.households.find((h) => h.id === householdId);
    if (!target) return { ok: false, error: 'Household not found.' };

    commitState((prev) => ({
      ...prev,
      households: prev.households.filter((h) => h.id !== householdId),
      household_members: prev.household_members.filter((m) => m.household_id !== householdId),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'DELETE',
          'Households',
          target.household_no,
          `Deleted household ${target.household_no} (${target.address})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true };
  };

  const issueCertificate = (input: CertificateCreateInput): ActionResult<CertificateRecord> => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const resident = db.residents.find((r) => r.id === input.resident_id);
    if (!resident) return { ok: false, error: 'Selected resident not found.' };

    const prefixMap = {
      'Barangay Clearance': 'BC',
      'Certificate of Indigency': 'CI',
      'Certificate of Residency': 'CR',
    } as const;

    const seq = String(db.certificates.length + 140).padStart(4, '0');
    const controlNumber = `LIAS-${prefixMap[input.certificate_type]}-2026-${seq}`;
    const created: CertificateRecord = {
      ...input,
      id: generateId('cert'),
      control_number: controlNumber,
      issued_by_user_id: currentUser.id,
      issued_by_name: currentUser.full_name,
      created_at: new Date().toISOString(),
    };

    commitState((prev) => ({
      ...prev,
      certificates: [created, ...prev.certificates],
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'ISSUE',
          'Certificates',
          created.control_number,
          `Issued ${created.certificate_type} for ${formatFullName(resident)} (${created.or_number})`
        ),
        ...prev.audit_logs,
      ],
    }));

    return { ok: true, data: created };
  };

  const deleteCertificate = (certificateId: string): ActionResult => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const target = db.certificates.find((c) => c.id === certificateId);
    if (!target) return { ok: false, error: 'Certificate record not found.' };

    commitState((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== certificateId),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'DELETE',
          'Certificates',
          target.control_number,
          `Removed certificate issuance record ${target.control_number} (${target.certificate_type})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true };
  };

  const upsertBlotter = (payload: UpsertBlotterPayload): ActionResult<BlotterRecord> => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const now = new Date().toISOString();
    const { blotter, parties } = payload;

    if (blotter.id) {
      const existing = db.blotters.find((b) => b.id === blotter.id);
      if (!existing) return { ok: false, error: 'Blotter case not found.' };

      const updated: BlotterRecord = {
        ...existing,
        ...blotter,
        id: existing.id,
        recorded_by_user_id: existing.recorded_by_user_id,
        created_at: existing.created_at,
        updated_at: now,
      };

      commitState((prev) => ({
        ...prev,
        blotters: prev.blotters.map((b) => (b.id === updated.id ? updated : b)),
        blotter_parties: [
          ...prev.blotter_parties.filter((p) => p.blotter_id !== updated.id),
          ...parties.map((p) => ({
            ...p,
            id: generateId('bp'),
            blotter_id: updated.id,
          })),
        ],
        audit_logs: [
          BarangayRepository.createAuditEntry(
            currentUser,
            'UPDATE',
            'Blotter',
            updated.blotter_no,
            `Updated blotter ${updated.blotter_no} — Status: ${updated.status}`
          ),
          ...prev.audit_logs,
        ],
      }));
      return { ok: true, data: updated };
    }

    const seq = String(db.blotters.length + 40).padStart(3, '0');
    const created: BlotterRecord = {
      ...blotter,
      id: generateId('blt'),
      blotter_no: blotter.blotter_no || `KP-LIAS-2026-${seq}`,
      recorded_by_user_id: currentUser.id,
      created_at: now,
      updated_at: now,
    };

    commitState((prev) => ({
      ...prev,
      blotters: [created, ...prev.blotters],
      blotter_parties: [
        ...prev.blotter_parties,
        ...parties.map((p) => ({
          ...p,
          id: generateId('bp'),
          blotter_id: created.id,
        })),
      ],
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'CREATE',
          'Blotter',
          created.blotter_no,
          `Filed blotter case ${created.blotter_no} (${created.incident_type})`
        ),
        ...prev.audit_logs,
      ],
    }));

    return { ok: true, data: created };
  };

  const deleteBlotter = (blotterId: string): ActionResult => {
    if (!currentUser) return { ok: false, error: 'Authentication required.' };
    const target = db.blotters.find((b) => b.id === blotterId);
    if (!target) return { ok: false, error: 'Blotter record not found.' };

    commitState((prev) => ({
      ...prev,
      blotters: prev.blotters.filter((b) => b.id !== blotterId),
      blotter_parties: prev.blotter_parties.filter((p) => p.blotter_id !== blotterId),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'DELETE',
          'Blotter',
          target.blotter_no,
          `Deleted blotter case ${target.blotter_no} (${target.incident_type})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true };
  };

  const upsertOfficial = (input: OfficialUpsertInput): ActionResult<OfficialRecord> => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'Only the Barangay Secretary (Admin) can modify barangay officials.' };
    }

    if (input.id) {
      const existing = db.officials.find((o) => o.id === input.id);
      if (!existing) return { ok: false, error: 'Official not found.' };
      const updated: OfficialRecord = { ...existing, ...input, id: existing.id };
      commitState((prev) => ({
        ...prev,
        officials: prev.officials
          .map((o) => (o.id === updated.id ? updated : o))
          .sort((a, b) => a.display_order - b.display_order),
        audit_logs: [
          BarangayRepository.createAuditEntry(
            currentUser,
            'UPDATE',
            'Officials',
            updated.id,
            `Updated official: ${updated.full_name} (${updated.position})`
          ),
          ...prev.audit_logs,
        ],
      }));
      return { ok: true, data: updated };
    }

    const created: OfficialRecord = { ...input, id: generateId('off') };
    commitState((prev) => ({
      ...prev,
      officials: [...prev.officials, created].sort((a, b) => a.display_order - b.display_order),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'CREATE',
          'Officials',
          created.id,
          `Added barangay official: ${created.full_name} (${created.position})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true, data: created };
  };

  const deleteOfficial = (officialId: string): ActionResult => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'Only the Barangay Secretary (Admin) can remove barangay officials.' };
    }
    const target = db.officials.find((o) => o.id === officialId);
    if (!target) return { ok: false, error: 'Official not found.' };

    commitState((prev) => ({
      ...prev,
      officials: prev.officials.filter((o) => o.id !== officialId),
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'DELETE',
          'Officials',
          target.id,
          `Removed official record: ${target.full_name} (${target.position})`
        ),
        ...prev.audit_logs,
      ],
    }));
    return { ok: true };
  };

  const logReportExport = (reportName: string, format: 'CSV' | 'PDF', rowCount: number) => {
    if (!currentUser) return;
    commitState((prev) => ({
      ...prev,
      audit_logs: [
        BarangayRepository.createAuditEntry(
          currentUser,
          'EXPORT',
          'Reports',
          reportName,
          `Exported ${reportName} as ${format} (${rowCount} record/s)`
        ),
        ...prev.audit_logs,
      ],
    }));
  };

  const resetDemoDatabase = (): ActionResult => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { ok: false, error: 'Only Admin can reset demonstration data.' };
    }
    const fresh = BarangayRepository.resetToSeed();
    const audit = BarangayRepository.createAuditEntry(
      currentUser,
      'RESET',
      'System',
      'DEMO-SEED',
      'Reset demonstration database to initial Barangay Lias seed data'
    );
    const withAudit: DatabaseState = {
      ...fresh,
      audit_logs: [audit, ...fresh.audit_logs],
    };
    BarangayRepository.saveDatabase(withAudit);
    setDb(withAudit);
    return { ok: true };
  };

  return (
    <DatabaseContext.Provider
      value={{
        db,
        currentUser,
        login,
        quickLogin,
        logout,
        upsertResident,
        deleteResident,
        upsertHousehold,
        deleteHousehold,
        issueCertificate,
        deleteCertificate,
        upsertBlotter,
        deleteBlotter,
        upsertOfficial,
        deleteOfficial,
        logReportExport,
        resetDemoDatabase,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export function useDatabase(): DatabaseContextValue {
  const ctx = useContext(DatabaseContext);
  if (!ctx) {
    throw new Error('useDatabase must be used inside DatabaseProvider');
  }
  return ctx;
}
