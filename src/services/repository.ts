import { INITIAL_DATABASE_STATE } from '../data/seedData';
import type {
  AuditLogRecord,
  BlotterPartyRecord,
  BlotterRecord,
  CertificateRecord,
  DatabaseState,
  HouseholdMemberRecord,
  HouseholdRecord,
  OfficialRecord,
  ResidentRecord,
  UserRecord,
} from '../types/schema';
import { generateId } from '../utils/formatters';

const STORAGE_KEY = 'bmis_lias_marilao_db_v1';
const SESSION_KEY = 'bmis_lias_marilao_session_v1';

// Repository abstraction designed so localStorage can be replaced with
// MySQL/REST or Firebase Firestore calls without modifying UI modules.
export class BarangayRepository {
  static loadDatabase(): DatabaseState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.saveDatabase(INITIAL_DATABASE_STATE);
        return structuredClone(INITIAL_DATABASE_STATE);
      }
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      return {
        users: parsed.users ?? structuredClone(INITIAL_DATABASE_STATE.users),
        residents: parsed.residents ?? structuredClone(INITIAL_DATABASE_STATE.residents),
        households: parsed.households ?? structuredClone(INITIAL_DATABASE_STATE.households),
        household_members: parsed.household_members ?? structuredClone(INITIAL_DATABASE_STATE.household_members),
        certificates: parsed.certificates ?? structuredClone(INITIAL_DATABASE_STATE.certificates),
        blotters: parsed.blotters ?? structuredClone(INITIAL_DATABASE_STATE.blotters),
        blotter_parties: parsed.blotter_parties ?? structuredClone(INITIAL_DATABASE_STATE.blotter_parties),
        officials: parsed.officials ?? structuredClone(INITIAL_DATABASE_STATE.officials),
        audit_logs: parsed.audit_logs ?? structuredClone(INITIAL_DATABASE_STATE.audit_logs),
      };
    } catch {
      this.saveDatabase(INITIAL_DATABASE_STATE);
      return structuredClone(INITIAL_DATABASE_STATE);
    }
  }

  static saveDatabase(state: DatabaseState): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  static resetToSeed(): DatabaseState {
    const fresh = structuredClone(INITIAL_DATABASE_STATE);
    this.saveDatabase(fresh);
    return fresh;
  }

  static loadSessionUserId(): string | null {
    return localStorage.getItem(SESSION_KEY);
  }

  static saveSessionUserId(userId: string | null): void {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  static createAuditEntry(
    user: UserRecord,
    action: AuditLogRecord['action'],
    module: AuditLogRecord['module'],
    target_id: string,
    details: string
  ): AuditLogRecord {
    return {
      id: generateId('AUD'),
      user_id: user.id,
      user_name: user.full_name,
      user_role: user.role,
      action,
      module,
      target_id,
      details,
      timestamp: new Date().toISOString(),
    };
  }
}

export interface UpsertHouseholdPayload {
  household: Omit<HouseholdRecord, 'id' | 'created_at' | 'updated_at'> & { id?: string };
  members: Array<{
    resident_id: string;
    relationship_to_head: string;
  }>;
}

export interface UpsertBlotterPayload {
  blotter: Omit<BlotterRecord, 'id' | 'created_at' | 'updated_at' | 'recorded_by_user_id'> & { id?: string };
  parties: Array<Omit<BlotterPartyRecord, 'id' | 'blotter_id'>>;
}

export type ResidentUpsertInput = Omit<ResidentRecord, 'id' | 'resident_code' | 'created_at' | 'updated_at'> & {
  id?: string;
  resident_code?: string;
};

export type CertificateCreateInput = Omit<
  CertificateRecord,
  'id' | 'control_number' | 'issued_by_user_id' | 'issued_by_name' | 'created_at'
>;

export type OfficialUpsertInput = Omit<OfficialRecord, 'id'> & { id?: string };

export type HouseholdMemberLink = HouseholdMemberRecord;
