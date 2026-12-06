// Relational Database Schema Definitions for Barangay Lias Information System
// Designed for straightforward migration to MySQL / PostgreSQL / Firebase Firestore.

export type UserRole = 'admin' | 'staff';

export type Sex = 'Male' | 'Female';

export type CivilStatus = 'Single' | 'Married' | 'Widowed' | 'Separated';

export type ResidentTag = 'Senior' | 'PWD' | '4Ps' | 'Solo Parent';

export type CertificateType =
  | 'Barangay Clearance'
  | 'Certificate of Indigency'
  | 'Certificate of Residency';

export type BlotterStatus = 'Open' | 'Mediation' | 'Settled' | 'Escalated';

export type PartyRole = 'Complainant' | 'Respondent' | 'Witness';

export type HousingType = 'Owned' | 'Rented' | 'Living with Relatives' | 'Informal Settler';

export const PUROK_LIST = [
  'Purok 1 - Centro',
  'Purok 2 - Tabing Ilog',
  'Purok 3 - Mabolo',
  'Purok 4 - Sampaguita',
  'Purok 5 - Bagumbayan',
  'Purok 6 - Manggahan',
] as const;

export const RESIDENT_TAGS: ResidentTag[] = ['Senior', 'PWD', '4Ps', 'Solo Parent'];

export const CIVIL_STATUSES: CivilStatus[] = ['Single', 'Married', 'Widowed', 'Separated'];

export const CERTIFICATE_TYPES: CertificateType[] = [
  'Barangay Clearance',
  'Certificate of Indigency',
  'Certificate of Residency',
];

export const BLOTTER_STATUSES: BlotterStatus[] = ['Open', 'Mediation', 'Settled', 'Escalated'];

export const HOUSEHOLD_RELATIONSHIPS = [
  'Head',
  'Spouse',
  'Son',
  'Daughter',
  'Parent',
  'Sibling',
  'Grandchild',
  'In-Law',
  'Relative',
  'Boarder / Helper',
] as const;

// 1. users table
export interface UserRecord {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  position_title: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

// 2. residents table
export interface ResidentRecord {
  id: string;
  resident_code: string; // e.g., LIAS-2026-0001
  first_name: string;
  middle_name: string;
  last_name: string;
  suffix: string;
  birthdate: string; // ISO YYYY-MM-DD
  sex: Sex;
  civil_status: CivilStatus;
  purok: string;
  street_address: string;
  contact_number: string;
  occupation: string;
  is_voter: boolean;
  tags: ResidentTag[];
  created_at: string;
  updated_at: string;
}

// 3. households table
export interface HouseholdRecord {
  id: string;
  household_no: string; // e.g., HH-LIAS-001
  head_resident_id: string; // FK -> residents.id
  purok: string;
  address: string;
  housing_type: HousingType;
  monthly_income_bracket: string;
  created_at: string;
  updated_at: string;
}

// 4. household_members junction table
export interface HouseholdMemberRecord {
  id: string;
  household_id: string; // FK -> households.id
  resident_id: string; // FK -> residents.id
  relationship_to_head: string;
  added_at: string;
}

// 5. certificates table
export interface CertificateRecord {
  id: string;
  control_number: string; // e.g., CERT-2026-0001
  resident_id: string; // FK -> residents.id
  certificate_type: CertificateType;
  purpose: string;
  or_number: string;
  amount_php: number;
  issued_by_user_id: string; // FK -> users.id
  issued_by_name: string;
  issued_date: string; // ISO YYYY-MM-DD
  valid_until: string; // ISO YYYY-MM-DD
  remarks: string;
  created_at: string;
}

// 6. blotters table
export interface BlotterRecord {
  id: string;
  blotter_no: string; // e.g., KP-LIAS-2026-001
  incident_type: string;
  incident_date: string; // ISO YYYY-MM-DD
  incident_time: string; // HH:mm
  incident_location: string;
  incident_details: string;
  action_taken: string;
  status: BlotterStatus;
  recorded_by_user_id: string; // FK -> users.id
  created_at: string;
  updated_at: string;
}

// 7. blotter_parties table
export interface BlotterPartyRecord {
  id: string;
  blotter_id: string; // FK -> blotters.id
  party_role: PartyRole;
  resident_id: string | null; // Nullable FK -> residents.id (null if non-resident)
  full_name: string;
  contact_number: string;
  address: string;
}

// 8. officials table
export interface OfficialRecord {
  id: string;
  full_name: string;
  position: string;
  committee: string;
  term_start: string; // YYYY-MM-DD
  term_end: string; // YYYY-MM-DD
  contact_number: string;
  status: 'Active' | 'On Leave' | 'Former';
  display_order: number;
}

// 9. audit_logs table
export interface AuditLogRecord {
  id: string;
  user_id: string; // FK -> users.id
  user_name: string;
  user_role: UserRole;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ISSUE' | 'EXPORT' | 'LOGIN' | 'LOGOUT' | 'RESET';
  module:
    | 'Auth'
    | 'Residents'
    | 'Households'
    | 'Certificates'
    | 'Blotter'
    | 'Officials'
    | 'Reports'
    | 'System';
  target_id: string;
  details: string;
  timestamp: string; // ISO datetime
}

export interface DatabaseState {
  users: UserRecord[];
  residents: ResidentRecord[];
  households: HouseholdRecord[];
  household_members: HouseholdMemberRecord[];
  certificates: CertificateRecord[];
  blotters: BlotterRecord[];
  blotter_parties: BlotterPartyRecord[];
  officials: OfficialRecord[];
  audit_logs: AuditLogRecord[];
}
