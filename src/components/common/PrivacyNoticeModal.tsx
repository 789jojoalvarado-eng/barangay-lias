import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyNoticeModal: React.FC<PrivacyNoticeModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <h3 id="privacy-modal-title" className="text-base font-semibold text-slate-900">
              Data Privacy Notice (Republic Act No. 10173)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded"
            aria-label="Close privacy notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 text-sm text-slate-600 leading-relaxed">
          <p>
            The <strong className="text-slate-900">Barangay Lias Information System</strong> processes
            constituent records strictly in accordance with the{' '}
            <strong className="text-slate-900">Data Privacy Act of 2012 (RA 10173)</strong>, its
            Implementing Rules and Regulations, and National Privacy Commission (NPC) guidelines for
            Local Government Units.
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-slate-800">Purpose Limitation:</strong> Personal information is
              collected solely for barangay civil registry, certification issuance, Katarungang
              Pambarangay documentation, and local social welfare programs.
            </li>
            <li>
              <strong className="text-slate-800">Access &amp; Accountability:</strong> Only authorized
              Barangay Lias personnel may access records under role-based permissions. All record
              creations, edits, exports, and deletions are logged in the system Audit Log.
            </li>
            <li>
              <strong className="text-slate-800">Demonstration Dataset:</strong> This environment
              contains fictional sample records only and does not store real personal data of any
              resident.
            </li>
          </ul>
        </div>

        <div className="flex justify-end px-5 py-3.5 bg-emerald-50/70 border-t border-emerald-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
