import React, { useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { BarangaySeal } from '../common/BarangaySeal';
import { PrivacyNoticeModal } from '../common/PrivacyNoticeModal';

export const LoginPage: React.FC = () => {
  const { login, quickLogin } = useDatabase();
  const [username, setUsername] = useState('sec.delacruz');
  const [passcode, setPasscode] = useState('admin123');
  const [error, setError] = useState<string | null>(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !passcode.trim()) {
      setError('Please enter both username and passcode.');
      return;
    }
    const result = login(username, passcode);
    if (!result.ok) {
      setError(result.error ?? 'Sign-in failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F3FAF5] flex flex-col justify-between">
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-emerald-200 rounded-lg overflow-hidden shadow-sm">
          {/* Left Panel: Light Green Barangay Identity & RA 10173 Notice */}
          <div className="lg:col-span-5 bg-[#E3F4E9] text-emerald-950 p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-emerald-200">
            <div>
              <div className="flex items-center gap-3.5 mb-6">
                <BarangaySeal size={60} />
                <div>
                  <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                    Republic of the Philippines
                  </p>
                  <h1 className="text-xl font-bold tracking-tight text-emerald-950">
                    Barangay Lias
                  </h1>
                  <p className="text-xs text-emerald-800">Marilao, Province of Bulacan</p>
                </div>
              </div>

              <h2 className="text-lg font-semibold text-emerald-950 mb-2">
                Barangay Information System
              </h2>
              <p className="text-sm text-emerald-900/80 leading-relaxed mb-6">
                Centralized records portal for resident profiling, household mapping, barangay
                certifications, Katarungang Pambarangay blotter cases, and official reports.
              </p>

              <div className="border-t border-emerald-300/70 pt-5 space-y-3 text-xs text-emerald-900">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-emerald-950">Admin · Barangay Secretary</p>
                    <p className="text-emerald-800">
                      Full access to all modules, Officials registry, Audit Logs, and system reset.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-emerald-950">Staff · Administrative Clerk</p>
                    <p className="text-emerald-800">
                      Manage Residents, Households, Certificates, Blotter cases, and Reports.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-emerald-300/70 text-xs text-emerald-900 leading-relaxed">
              <p className="font-semibold text-emerald-950 mb-1">Data Privacy Act (RA 10173)</p>
              <p className="text-emerald-800">
                Authorized personnel only. All actions are recorded. Demonstration environment uses
                fictional sample data only.{' '}
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className="underline font-medium text-emerald-800 hover:text-emerald-950"
                >
                  Read notice
                </button>
              </p>
            </div>
          </div>

          {/* Right Panel: Sign-in Form & Role Quick Access */}
          <div className="lg:col-span-7 p-8 flex flex-col justify-center">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter your barangay credentials or select a demonstration role below.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. sec.delacruz"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  autoComplete="username"
                />
              </div>

              <div>
                <label
                  htmlFor="login-passcode"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Passcode
                </label>
                <input
                  id="login-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4" />
                Sign In
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-emerald-100">
              <p className="text-xs font-medium text-slate-500 mb-3">
                Quick Role Access (Sample Accounts)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => quickLogin('admin')}
                  className="text-left p-3 border border-emerald-200 rounded-md hover:border-emerald-600 hover:bg-emerald-50/70 transition-colors"
                >
                  <div className="text-sm font-semibold text-slate-900">
                    Barangay Secretary
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono">
                    Admin · sec.delacruz / admin123
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => quickLogin('staff')}
                  className="text-left p-3 border border-emerald-200 rounded-md hover:border-emerald-600 hover:bg-emerald-50/70 transition-colors"
                >
                  <div className="text-sm font-semibold text-slate-900">
                    Barangay Staff Clerk
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono">
                    Staff · staff.mendoza / staff123
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 text-center text-xs text-slate-600 border-t border-emerald-200 bg-white">
        Barangay Lias, Marilao, Bulacan · Data Privacy Act of 2012 (RA 10173) Compliant Prototype ·
        Sample Fictional Data Only
      </footer>

      <PrivacyNoticeModal isOpen={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
    </div>
  );
};
