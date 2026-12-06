import React from 'react';
import { Database, ShieldAlert } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';

interface TableBlueprint {
  table: string;
  count: number;
  description: string;
  columns: string[];
  relations: string[];
}

export const SchemaBlueprintModule: React.FC = () => {
  const { db, currentUser } = useDatabase();

  if (currentUser?.role !== 'admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-2" />
        <h2 className="text-base font-semibold text-slate-900">Restricted Access</h2>
        <p className="text-sm text-slate-500 mt-1">
          Only the Barangay Secretary (Admin) can inspect the database schema blueprint.
        </p>
      </div>
    );
  }

  const tables: TableBlueprint[] = [
    {
      table: 'residents',
      count: db.residents.length,
      description: 'Core Registry of Barangay Inhabitants (RBI) profile records.',
      columns: [
        'id (PK)',
        'resident_code (UNIQUE)',
        'first_name, middle_name, last_name, suffix',
        'birthdate, sex, civil_status',
        'purok, street_address, contact_number, occupation',
        'is_voter, tags (Senior/PWD/4Ps/Solo Parent)',
      ],
      relations: ['1:N household_members', '1:N certificates', '1:N blotter_parties'],
    },
    {
      table: 'households',
      count: db.households.length,
      description: 'Physical dwelling units with assigned Punong Tahanan (head).',
      columns: [
        'id (PK)',
        'household_no (UNIQUE)',
        'head_resident_id (FK -> residents.id)',
        'purok, address, housing_type, monthly_income_bracket',
      ],
      relations: ['N:1 residents (head)', '1:N household_members'],
    },
    {
      table: 'household_members',
      count: db.household_members.length,
      description: 'Junction table linking residents to households and family roles.',
      columns: [
        'id (PK)',
        'household_id (FK -> households.id)',
        'resident_id (FK -> residents.id)',
        'relationship_to_head, added_at',
      ],
      relations: ['N:1 households', 'N:1 residents'],
    },
    {
      table: 'certificates',
      count: db.certificates.length,
      description: 'Issued Clearances, Indigency, and Residency certificates with OR tracking.',
      columns: [
        'id (PK)',
        'control_number (UNIQUE)',
        'resident_id (FK -> residents.id)',
        'certificate_type, purpose, or_number, amount_php',
        'issued_by_user_id (FK -> users.id)',
        'issued_date, valid_until, remarks',
      ],
      relations: ['N:1 residents', 'N:1 users'],
    },
    {
      table: 'blotters',
      count: db.blotters.length,
      description: 'Katarungang Pambarangay incident and conciliation dockets.',
      columns: [
        'id (PK)',
        'blotter_no (UNIQUE)',
        'incident_type, incident_date, incident_time, incident_location',
        'incident_details, action_taken, status',
        'recorded_by_user_id (FK -> users.id)',
      ],
      relations: ['1:N blotter_parties', 'N:1 users'],
    },
    {
      table: 'blotter_parties',
      count: db.blotter_parties.length,
      description: 'Complainants, respondents, and witnesses linked to blotter dockets.',
      columns: [
        'id (PK)',
        'blotter_id (FK -> blotters.id)',
        'party_role (Complainant/Respondent/Witness)',
        'resident_id (Nullable FK -> residents.id)',
        'full_name, contact_number, address',
      ],
      relations: ['N:1 blotters', 'N:1 residents (optional)'],
    },
    {
      table: 'officials',
      count: db.officials.length,
      description: 'Elected Sangguniang Barangay council and appointed officers.',
      columns: [
        'id (PK)',
        'full_name, position, committee',
        'term_start, term_end, contact_number, status, display_order',
      ],
      relations: ['Referenced in printable certificate signatories'],
    },
    {
      table: 'users',
      count: db.users.length,
      description: 'System operator accounts with role-based access control (Admin / Staff).',
      columns: [
        'id (PK)',
        'username (UNIQUE), full_name, role (admin/staff)',
        'position_title, email, is_active, created_at',
      ],
      relations: ['1:N certificates', '1:N blotters', '1:N audit_logs'],
    },
    {
      table: 'audit_logs',
      count: db.audit_logs.length,
      description: 'Immutable operational trail for RA 10173 accountability.',
      columns: [
        'id (PK)',
        'user_id (FK -> users.id), user_name, user_role',
        'action, module, target_id, details, timestamp',
      ],
      relations: ['N:1 users'],
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Relational Database Schema</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          9 normalized entities backing BarangayRepository — structured for direct MySQL or Firebase
          migration.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((t) => (
          <div key={t.table} className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-700" />
                <span className="font-mono text-sm font-semibold text-slate-900">{t.table}</span>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {t.count} rows
              </span>
            </div>

            <p className="text-xs text-slate-600">{t.description}</p>

            <div>
              <div className="text-[11px] font-semibold text-slate-500 mb-1">Columns</div>
              <ul className="space-y-0.5 font-mono text-[11px] text-slate-700">
                {t.columns.map((col) => (
                  <li key={col} className="truncate" title={col}>
                    {col}
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 mb-1">Relationships</div>
              <div className="text-[11px] font-mono text-slate-600">
                {t.relations.join(' · ')}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
