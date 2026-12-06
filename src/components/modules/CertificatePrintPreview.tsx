import React from 'react';
import { Printer, X } from 'lucide-react';
import type { CertificateRecord, OfficialRecord, ResidentRecord } from '../../types/schema';
import {
  calculateAge,
  formatDatePH,
  formatFullName,
  getOrdinalDay,
} from '../../utils/formatters';
import { BarangaySeal } from '../common/BarangaySeal';
import { QrCodeSvg } from '../common/QrCodeSvg';

interface CertificatePrintPreviewProps {
  certificate: CertificateRecord;
  resident: ResidentRecord;
  officials: OfficialRecord[];
  onClose?: () => void;
  isModal?: boolean;
}

export const CertificatePrintPreview: React.FC<CertificatePrintPreviewProps> = ({
  certificate,
  resident,
  officials,
  onClose,
  isModal = false,
}) => {
  const punongBarangay =
    officials.find((o) => o.position.toLowerCase().includes('punong barangay'))?.full_name ??
    'Hon. Roberto M. Evangelista';
  const secretary =
    officials.find((o) => o.position.toLowerCase().includes('secretary'))?.full_name ??
    'Marisol D. Dela Cruz';

  const fullName = formatFullName(resident).toUpperCase();
  const age = calculateAge(resident.birthdate);
  const fullAddress = `${resident.street_address}, ${resident.purok}, Barangay Lias, Marilao, Bulacan`;

  const qrPayload = JSON.stringify({
    brgy: 'Barangay Lias, Marilao, Bulacan',
    ctrl: certificate.control_number,
    type: certificate.certificate_type,
    resident: formatFullName(resident),
    or: certificate.or_number,
    issued: certificate.issued_date,
    valid: certificate.valid_until,
  });

  const handlePrint = () => {
    window.print();
  };

  const documentContent = (
    <div className="print-container bg-white border border-slate-300 rounded-md p-8 sm:p-10 max-w-[780px] mx-auto text-slate-900 shadow-xs">
      {/* Official Barangay Header */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b-2 border-emerald-800">
        <BarangaySeal size={76} className="shrink-0" />
        <div className="text-center flex-1">
          <p className="text-xs font-medium tracking-wider text-slate-700">
            REPUBLIC OF THE PHILIPPINES
          </p>
          <p className="text-xs font-medium text-slate-700">
            PROVINCE OF BULACAN · MUNICIPALITY OF MARILAO
          </p>
          <h2 className="text-xl font-bold tracking-wide text-emerald-900 mt-0.5">
            BARANGAY LIAS
          </h2>
          <p className="text-xs font-semibold tracking-wider text-emerald-700 mt-0.5">
            OFFICE OF THE PUNONG BARANGAY
          </p>
        </div>
        <div className="w-[76px] hidden sm:flex flex-col items-end justify-center text-right shrink-0">
          <span className="text-[10px] font-mono text-slate-500">CONTROL NO.</span>
          <span className="text-[11px] font-mono font-semibold text-slate-900 tabular-nums">
            {certificate.control_number}
          </span>
        </div>
      </div>

      {/* Document Title */}
      <div className="text-center my-7">
        <h3 className="text-2xl font-bold tracking-widest text-emerald-950 uppercase">
          {certificate.certificate_type}
        </h3>
        <div className="w-24 h-0.5 bg-emerald-600 mx-auto mt-2" />
      </div>

      {/* Salutation & Body */}
      <div className="space-y-4 text-[14.5px] leading-relaxed text-slate-800">
        <p className="font-semibold tracking-wide">TO WHOM IT MAY CONCERN:</p>

        {certificate.certificate_type === 'Barangay Clearance' && (
          <>
            <p className="indent-8 text-justify">
              THIS IS TO CERTIFY that <strong>{fullName}</strong>,{' '}
              <strong className="tabular-nums">{age}</strong> years old, {resident.sex.toLowerCase()},{' '}
              {resident.civil_status.toLowerCase()}, Filipino citizen, is a bonafide resident of{' '}
              <strong>{fullAddress}</strong>.
            </p>
            <p className="indent-8 text-justify">
              Based on available records of the Office of the Lupong Tagapamayapa and Barangay
              Secretariat, the above-named person is known to be of good moral character,
              law-abiding, and has <strong>no derogatory record or pending case</strong> filed
              against them in this Barangay as of the date of issuance.
            </p>
          </>
        )}

        {certificate.certificate_type === 'Certificate of Indigency' && (
          <>
            <p className="indent-8 text-justify">
              THIS IS TO CERTIFY that <strong>{fullName}</strong>,{' '}
              <strong className="tabular-nums">{age}</strong> years old, {resident.sex.toLowerCase()},{' '}
              {resident.civil_status.toLowerCase()}, Filipino citizen, and a resident of{' '}
              <strong>{fullAddress}</strong>, belongs to an indigent family in Barangay Lias whose
              household income falls below the regional poverty threshold.
            </p>
            <p className="indent-8 text-justify">
              This certification is issued free of charge in accordance with Barangay Ordinance to
              assist the requesting party in availing government social, medical, or educational
              assistance programs.
            </p>
          </>
        )}

        {certificate.certificate_type === 'Certificate of Residency' && (
          <>
            <p className="indent-8 text-justify">
              THIS IS TO CERTIFY that <strong>{fullName}</strong>,{' '}
              <strong className="tabular-nums">{age}</strong> years old, {resident.sex.toLowerCase()},{' '}
              {resident.civil_status.toLowerCase()}, Filipino citizen, is a permanent and actual
              resident of <strong>{fullAddress}</strong>.
            </p>
            <p className="indent-8 text-justify">
              Further, the undersigned certifies that the subject constituent is duly listed in the
              official Registry of Barangay Inhabitants (RBI) of Barangay Lias, Marilao, Bulacan.
            </p>
          </>
        )}

        <p className="indent-8 text-justify">
          This certification is issued upon the request of the interested party specifically for{' '}
          <strong>{certificate.purpose}</strong>.
        </p>

        <p className="indent-8 text-justify">
          ISSUED this <strong>{getOrdinalDay(certificate.issued_date)}</strong> at Barangay Hall,
          Barangay Lias, Marilao, Bulacan, Philippines.
        </p>
      </div>

      {/* Signature & Verification Footer */}
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-12 gap-6 items-end">
        {/* Left: QR Code & Issuance Metadata */}
        <div className="sm:col-span-6 flex items-start gap-3.5">
          <QrCodeSvg value={qrPayload} size={88} />
          <div className="text-[11px] font-mono text-slate-600 space-y-0.5 tabular-nums">
            <div className="font-semibold text-slate-900">QR VERIFICATION</div>
            <div>Ctrl: {certificate.control_number}</div>
            <div>O.R. No.: {certificate.or_number}</div>
            <div>
              Fee:{' '}
              {certificate.amount_php > 0
                ? `₱${certificate.amount_php.toFixed(2)}`
                : 'Exempt (₱0.00)'}
            </div>
            <div>Issued: {formatDatePH(certificate.issued_date)}</div>
            <div>Valid Until: {formatDatePH(certificate.valid_until)}</div>
          </div>
        </div>

        {/* Right: Signatories */}
        <div className="sm:col-span-6 space-y-7 text-center">
          <div>
            <div className="border-b border-slate-800 pb-1 font-bold text-sm text-slate-900 uppercase">
              {punongBarangay}
            </div>
            <div className="text-xs text-slate-600 mt-1">Punong Barangay</div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div>
              <div className="border-b border-slate-400 pb-1 text-xs font-semibold text-slate-800">
                {secretary}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Attested: Brgy. Secretary</div>
            </div>
            <div>
              <div className="border-b border-slate-400 pb-1 text-xs text-slate-500">&nbsp;</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Applicant Signature</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
        <span>Not valid without official Barangay Lias dry seal</span>
        <span>Prepared by: {certificate.issued_by_name}</span>
      </div>
    </div>
  );

  if (!isModal) {
    return (
      <div className="space-y-3">
        <div className="no-print flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Print Certificate</span>
          </button>
        </div>
        {documentContent}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl bg-slate-100 rounded-lg shadow-xl overflow-hidden my-6 print:bg-white print:shadow-none print:my-0">
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Printable Certificate · {certificate.control_number}
            </h3>
            <p className="text-xs text-slate-500">
              Use browser print dialog to print or save as PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-slate-700 rounded-md hover:bg-slate-100"
                aria-label="Close certificate preview"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
        <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto print:p-0 print:max-h-none print:overflow-visible">
          {documentContent}
        </div>
      </div>
    </div>
  );
};
