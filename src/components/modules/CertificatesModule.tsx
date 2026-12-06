import React, { useMemo, useState } from 'react';
import { FileCheck2, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import {
  CERTIFICATE_TYPES,
  type CertificateRecord,
  type CertificateType,
} from '../../types/schema';
import { calculateAge, formatDatePH, formatFullName } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CertificatePrintPreview } from './CertificatePrintPreview';

const DEFAULT_PURPOSES: Record<CertificateType, string> = {
  'Barangay Clearance': 'Local Employment Application',
  'Certificate of Indigency': 'Medical / Financial Assistance',
  'Certificate of Residency': 'Government ID & Address Verification',
};

export const CertificatesModule: React.FC = () => {
  const { db, issueCertificate, deleteCertificate } = useDatabase();

  const todayIso = new Date().toISOString().slice(0, 10);
  const sixMonthsLater = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  }, []);

  const [residentId, setResidentId] = useState(db.residents[0]?.id ?? '');
  const [certType, setCertType] = useState<CertificateType>('Barangay Clearance');
  const [purpose, setPurpose] = useState(DEFAULT_PURPOSES['Barangay Clearance']);
  const [orNumber, setOrNumber] = useState(() => `OR-2026-${8843 + db.certificates.length}`);
  const [amountPhp, setAmountPhp] = useState<number>(50);
  const [issuedDate, setIssuedDate] = useState(todayIso);
  const [validUntil, setValidUntil] = useState(sixMonthsLater);
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | CertificateType>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<CertificateRecord | null>(null);

  const residentMap = useMemo(
    () => new Map(db.residents.map((r) => [r.id, r])),
    [db.residents]
  );

  const selectedResident = residentMap.get(residentId);

  const handleTypeChange = (nextType: CertificateType) => {
    setCertType(nextType);
    setPurpose(DEFAULT_PURPOSES[nextType]);
    if (nextType === 'Certificate of Indigency') {
      setAmountPhp(0);
      setOrNumber(`EXEMPT-${String(db.certificates.length + 145).padStart(4, '0')}`);
    } else {
      setAmountPhp(50);
      setOrNumber(`OR-2026-${8843 + db.certificates.length}`);
    }
  };

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!residentId) {
      setFormError('Please select a resident.');
      return;
    }
    if (!purpose.trim()) {
      setFormError('Purpose of certificate is required.');
      return;
    }
    if (!orNumber.trim()) {
      setFormError('OR Number or Exemption reference is required.');
      return;
    }
    if (amountPhp < 0) {
      setFormError('Amount cannot be negative.');
      return;
    }

    const res = issueCertificate({
      resident_id: residentId,
      certificate_type: certType,
      purpose: purpose.trim(),
      or_number: orNumber.trim(),
      amount_php: Number(amountPhp),
      issued_date: issuedDate,
      valid_until: validUntil,
      remarks: remarks.trim(),
    });

    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Failed to issue certificate.');
      return;
    }

    setPreviewCert(res.data);
    setRemarks('');
    if (certType === 'Certificate of Indigency') {
      setOrNumber(`EXEMPT-${String(db.certificates.length + 146).padStart(4, '0')}`);
    } else {
      setOrNumber(`OR-2026-${8844 + db.certificates.length}`);
    }
  };

  const filteredCertificates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.certificates.filter((c) => {
      if (typeFilter !== 'ALL' && c.certificate_type !== typeFilter) return false;
      if (!q) return true;
      const res = residentMap.get(c.resident_id);
      const resName = res ? formatFullName(res) : '';
      return [c.control_number, c.or_number, c.purpose, c.certificate_type, resName]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [db.certificates, residentMap, search, typeFilter]);

  const previewResident = previewCert ? residentMap.get(previewCert.resident_id) : undefined;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-bold text-slate-900">Barangay Certificates &amp; Clearances</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Auto-fill resident details, record Official Receipt (OR) numbers, and print QR-verified
          certifications.
        </p>
      </div>

      {/* Issuance Workbench */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleIssue}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-700" />
              <span>Issue New Certificate</span>
            </h2>
          </div>

          {formError && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Certificate Type *
              </label>
              <select
                value={certType}
                onChange={(e) => handleTypeChange(e.target.value as CertificateType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {CERTIFICATE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Resident *
              </label>
              <select
                value={residentId}
                onChange={(e) => setResidentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="">Choose resident...</option>
                {db.residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatFullName(r)} ({r.purok})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purpose / Request Reason *
            </label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Local Employment, NBI Requirement, Scholarship"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                O.R. / Exemption No. *
              </label>
              <input
                type="text"
                value={orNumber}
                onChange={(e) => setOrNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fee (PHP)
              </label>
              <input
                type="number"
                min={0}
                step={1}
                value={amountPhp}
                onChange={(e) => setAmountPhp(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Date Issued *
              </label>
              <input
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Valid Until
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Remarks (Optional)
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Fee waived per ordinance"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Record &amp; Preview Printable Certificate</span>
            </button>
          </div>
        </form>

        {/* Auto-Filled Resident Summary Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
            Auto-Filled Resident Details
          </h2>
          {selectedResident ? (
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs text-slate-500">Full Name</div>
                <div className="font-semibold text-slate-900 text-base">
                  {formatFullName(selectedResident)}
                </div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedResident.resident_code}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">Age &amp; Sex</div>
                  <div className="font-medium text-slate-800 tabular-nums">
                    {calculateAge(selectedResident.birthdate)} yrs · {selectedResident.sex}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Civil Status</div>
                  <div className="font-medium text-slate-800">{selectedResident.civil_status}</div>
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Address</div>
                <div className="font-medium text-slate-800">
                  {selectedResident.street_address}, {selectedResident.purok}, Brgy. Lias, Marilao,
                  Bulacan
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Classifications</div>
                <div className="text-slate-700">
                  {selectedResident.is_voter ? 'Registered Voter' : 'Non-Voter'}
                  {selectedResident.tags.length > 0
                    ? ` · ${selectedResident.tags.join(' · ')}`
                    : ''}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a resident to auto-fill details.</p>
          )}
        </div>
      </div>

      {/* Issuance History Table */}
      <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Certificate Issuance Log ({filteredCertificates.length})
            </h2>
            <p className="text-xs text-slate-500">
              Audit-tracked issuances with QR verification and Official Receipt numbers
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search control no., resident, OR..."
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | CertificateType)}
              aria-label="Filter by certificate type"
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">All Types</option>
              {CERTIFICATE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Control No.</th>
                <th className="py-3 px-4">Resident</th>
                <th className="py-3 px-4">Certificate Type &amp; Purpose</th>
                <th className="py-3 px-4 whitespace-nowrap">O.R. No. &amp; Fee</th>
                <th className="py-3 px-4 whitespace-nowrap">Issued Date / By</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredCertificates.map((cert) => {
                const res = residentMap.get(cert.resident_id);
                return (
                  <tr key={cert.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {cert.control_number}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {res ? formatFullName(res) : 'Unknown Resident'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{cert.certificate_type}</div>
                      <div className="text-xs text-slate-500">{cert.purpose}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      <div>{cert.or_number}</div>
                      <div className="text-slate-500">
                        {cert.amount_php > 0 ? `₱${cert.amount_php.toFixed(2)}` : 'Exempt'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      <div>{formatDatePH(cert.issued_date)}</div>
                      <div className="text-slate-500">{cert.issued_by_name}</div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewCert(cert)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 border border-slate-200 rounded hover:bg-slate-100"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print / QR</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cert)}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                          title="Delete Certificate Record"
                          aria-label={`Delete ${cert.control_number}`}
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
      </div>

      {/* Printable Preview Modal */}
      {previewCert && previewResident && (
        <CertificatePrintPreview
          certificate={previewCert}
          resident={previewResident}
          officials={db.officials}
          isModal
          onClose={() => setPreviewCert(null)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Certificate Record"
        message={
          deleteTarget
            ? `Remove certificate issuance record ${deleteTarget.control_number} (${deleteTarget.certificate_type})? This action will be recorded in the Audit Log.`
            : ''
        }
        onConfirm={() => {
          if (deleteTarget) deleteCertificate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
