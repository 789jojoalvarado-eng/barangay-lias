import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  CERTIFICATE_TYPES,
  PUROK_LIST,
  RESIDENT_TAGS,
  type CertificateType,
  type ResidentTag,
} from '../../types/schema';
import {
  calculateAge,
  exportToCSV,
  formatDatePH,
  formatFullName,
} from '../../utils/formatters';
import { BarangaySeal } from '../common/BarangaySeal';

type ReportTab = 'residents' | 'certificates';

export const ReportsModule: React.FC = () => {
  const { db, currentUser, logReportExport } = useDatabase();

  const [activeTab, setActiveTab] = useState<ReportTab>('residents');
  const [purokFilter, setPurokFilter] = useState<string>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [certTypeFilter, setCertTypeFilter] = useState<'ALL' | CertificateType>('ALL');
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const residentMap = useMemo(
    () => new Map(db.residents.map((r) => [r.id, r])),
    [db.residents]
  );

  const filteredResidents = useMemo(() => {
    return db.residents.filter((r) => {
      if (purokFilter !== 'ALL' && r.purok !== purokFilter) return false;
      if (tagFilter !== 'ALL' && !r.tags.includes(tagFilter as ResidentTag)) return false;
      return true;
    });
  }, [db.residents, purokFilter, tagFilter]);

  const filteredCertificates = useMemo(() => {
    return db.certificates.filter((c) => {
      if (certTypeFilter !== 'ALL' && c.certificate_type !== certTypeFilter) return false;
      return true;
    });
  }, [db.certificates, certTypeFilter]);

  const handleExportResidentsCSV = () => {
    const headers = [
      'Resident Code',
      'Full Name',
      'Birthdate',
      'Age',
      'Sex',
      'Civil Status',
      'Purok',
      'Street Address',
      'Contact Number',
      'Occupation',
      'Registered Voter',
      'Sectoral Tags',
    ];
    const rows = filteredResidents.map((r) => [
      r.resident_code,
      formatFullName(r),
      r.birthdate,
      calculateAge(r.birthdate),
      r.sex,
      r.civil_status,
      r.purok,
      r.street_address,
      r.contact_number || 'N/A',
      r.occupation,
      r.is_voter ? 'Yes' : 'No',
      r.tags.join('; ') || 'None',
    ]);
    const filename = `Barangay_Lias_Residents_${new Date().toISOString().slice(0, 10)}.csv`;
    exportToCSV(filename, headers, rows);
    logReportExport('Residents Masterlist', 'CSV', rows.length);
    setExportSuccess(`Downloaded ${filename} (${rows.length} resident records).`);
  };

  const handleExportCertificatesCSV = () => {
    const headers = [
      'Control Number',
      'Certificate Type',
      'Resident Name',
      'Purpose',
      'OR / Exemption No.',
      'Fee (PHP)',
      'Issued Date',
      'Valid Until',
      'Issued By',
    ];
    const rows = filteredCertificates.map((c) => {
      const res = residentMap.get(c.resident_id);
      return [
        c.control_number,
        c.certificate_type,
        res ? formatFullName(res) : 'Unknown Resident',
        c.purpose,
        c.or_number,
        c.amount_php.toFixed(2),
        c.issued_date,
        c.valid_until,
        c.issued_by_name,
      ];
    });
    const filename = `Barangay_Lias_Certificates_${new Date().toISOString().slice(0, 10)}.csv`;
    exportToCSV(filename, headers, rows);
    logReportExport('Certificates Issuance Register', 'CSV', rows.length);
    setExportSuccess(`Downloaded ${filename} (${rows.length} certificate records).`);
  };

  const handlePrintPDF = () => {
    const count =
      activeTab === 'residents' ? filteredResidents.length : filteredCertificates.length;
    const reportLabel =
      activeTab === 'residents' ? 'Residents Masterlist' : 'Certificates Issuance Register';
    logReportExport(reportLabel, 'PDF', count);
    window.print();
  };

  const totalFeesPhp = filteredCertificates.reduce((sum, c) => sum + c.amount_php, 0);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barangay Reports &amp; Exports</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Generate filtered CSV spreadsheets or print-ready PDF registers for Barangay Lias.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={
              activeTab === 'residents' ? handleExportResidentsCSV : handleExportCertificatesCSV
            }
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPDF}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Export / Print PDF</span>
          </button>
        </div>
      </div>

      {exportSuccess && (
        <div className="no-print p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {exportSuccess}
        </div>
      )}

      {/* Report Selector & Filters */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start">
          <button
            type="button"
            onClick={() => {
              setActiveTab('residents');
              setExportSuccess(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'residents'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Residents Report ({filteredResidents.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('certificates');
              setExportSuccess(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'certificates'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Certificates Report ({filteredCertificates.length})
          </button>
        </div>

        {activeTab === 'residents' ? (
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={purokFilter}
              onChange={(e) => setPurokFilter(e.target.value)}
              aria-label="Filter report by Purok"
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Puroks</option>
              {PUROK_LIST.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              aria-label="Filter report by Sectoral Tag"
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Sectoral Tags</option>
              {RESIDENT_TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <select
              value={certTypeFilter}
              onChange={(e) => setCertTypeFilter(e.target.value as 'ALL' | CertificateType)}
              aria-label="Filter certificates report by type"
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Certificate Types</option>
              {CERTIFICATE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Printable Report Sheet */}
      <div className="print-container bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <BarangaySeal size={48} />
            <div>
              <div className="text-xs text-slate-500">
                Republic of the Philippines · Municipality of Marilao, Bulacan
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                Barangay Lias —{' '}
                {activeTab === 'residents'
                  ? 'Residents Registry Report'
                  : 'Certificates Issuance Report'}
              </h2>
            </div>
          </div>
          <div className="text-right text-xs text-slate-500 tabular-nums">
            <div>Generated: {formatDatePH(new Date().toISOString().slice(0, 10))}</div>
            <div>Prepared by: {currentUser?.full_name}</div>
          </div>
        </div>

        {activeTab === 'residents' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3 text-right">Age</th>
                  <th className="py-2.5 px-3">Sex</th>
                  <th className="py-2.5 px-3">Purok &amp; Address</th>
                  <th className="py-2.5 px-3">Voter</th>
                  <th className="py-2.5 px-3">Tags</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredResidents.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600">
                      {r.resident_code}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900">{formatFullName(r)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {calculateAge(r.birthdate)}
                    </td>
                    <td className="py-2 px-3">{r.sex}</td>
                    <td className="py-2 px-3">
                      {r.purok} · {r.street_address}
                    </td>
                    <td className="py-2 px-3">{r.is_voter ? 'Yes' : 'No'}</td>
                    <td className="py-2 px-3">{r.tags.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-600 flex justify-between tabular-nums">
              <span>Total Listed Residents: {filteredResidents.length}</span>
              <span>
                Filter: {purokFilter === 'ALL' ? 'All Puroks' : purokFilter} /{' '}
                {tagFilter === 'ALL' ? 'All Tags' : tagFilter}
              </span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Control No.</th>
                  <th className="py-2.5 px-3">Certificate Type</th>
                  <th className="py-2.5 px-3">Resident</th>
                  <th className="py-2.5 px-3">Purpose</th>
                  <th className="py-2.5 px-3">O.R. No.</th>
                  <th className="py-2.5 px-3 text-right">Fee</th>
                  <th className="py-2.5 px-3">Issued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCertificates.map((c) => {
                  const res = residentMap.get(c.resident_id);
                  return (
                    <tr key={c.id}>
                      <td className="py-2 px-3 font-mono tabular-nums">{c.control_number}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">
                        {c.certificate_type}
                      </td>
                      <td className="py-2 px-3">
                        {res ? formatFullName(res) : 'Unknown Resident'}
                      </td>
                      <td className="py-2 px-3">{c.purpose}</td>
                      <td className="py-2 px-3 font-mono tabular-nums">{c.or_number}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        ₱{c.amount_php.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 tabular-nums">{formatDatePH(c.issued_date)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-700 flex justify-between font-medium tabular-nums">
              <span>Total Certificates Issued: {filteredCertificates.length}</span>
              <span>Total Fees Collected: ₱{totalFeesPhp.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
