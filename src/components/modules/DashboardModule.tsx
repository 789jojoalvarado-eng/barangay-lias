import React, { useMemo } from 'react';
import { ArrowRight, FileCheck2, Home, Scale, UserPlus, Users } from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { PUROK_LIST, RESIDENT_TAGS } from '../../types/schema';
import { calculateAge, formatDateTimePH } from '../../utils/formatters';
import type { NavModuleId } from '../layout/AppLayout';

interface DashboardModuleProps {
  onNavigate: (module: NavModuleId) => void;
}

export const DashboardModule: React.FC<DashboardModuleProps> = ({ onNavigate }) => {
  const { db } = useDatabase();

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const totalResidents = db.residents.length;
    const totalHouseholds = db.households.length;
    const certsThisMonth = db.certificates.filter((c) =>
      c.issued_date.startsWith(currentMonthPrefix)
    ).length;
    const openBlotters = db.blotters.filter(
      (b) => b.status === 'Open' || b.status === 'Mediation'
    ).length;

    const votersCount = db.residents.filter((r) => r.is_voter).length;

    const maleCount = db.residents.filter((r) => r.sex === 'Male').length;
    const femaleCount = db.residents.filter((r) => r.sex === 'Female').length;

    const ageBuckets = [
      { label: 'Children (0–12)', min: 0, max: 12, count: 0 },
      { label: 'Youth (13–17)', min: 13, max: 17, count: 0 },
      { label: 'Young Adult (18–35)', min: 18, max: 35, count: 0 },
      { label: 'Adult (36–59)', min: 36, max: 59, count: 0 },
      { label: 'Senior (60+)', min: 60, max: 150, count: 0 },
    ];

    for (const resident of db.residents) {
      const age = calculateAge(resident.birthdate, now);
      const bucket = ageBuckets.find((b) => age >= b.min && age <= b.max);
      if (bucket) bucket.count += 1;
    }

    const purokCounts = PUROK_LIST.map((purok) => ({
      purok,
      shortName: purok.split(' - ')[0],
      subName: purok.split(' - ')[1] ?? '',
      count: db.residents.filter((r) => r.purok === purok).length,
    }));

    const tagCounts = RESIDENT_TAGS.map((tag) => ({
      tag,
      count: db.residents.filter((r) => r.tags.includes(tag)).length,
    }));

    const blotterBreakdown = {
      Open: db.blotters.filter((b) => b.status === 'Open').length,
      Mediation: db.blotters.filter((b) => b.status === 'Mediation').length,
      Settled: db.blotters.filter((b) => b.status === 'Settled').length,
      Escalated: db.blotters.filter((b) => b.status === 'Escalated').length,
    };

    const avgHouseholdSize =
      totalHouseholds > 0 ? (db.household_members.length / totalHouseholds).toFixed(1) : '0.0';

    return {
      totalResidents,
      totalHouseholds,
      certsThisMonth,
      openBlotters,
      votersCount,
      maleCount,
      femaleCount,
      ageBuckets,
      purokCounts,
      tagCounts,
      blotterBreakdown,
      avgHouseholdSize,
    };
  }, [db]);

  const maxAgeCount = Math.max(1, ...stats.ageBuckets.map((b) => b.count));
  const maxPurokCount = Math.max(1, ...stats.purokCounts.map((p) => p.count));
  const malePercent =
    stats.totalResidents > 0 ? Math.round((stats.maleCount / stats.totalResidents) * 100) : 0;
  const femalePercent = stats.totalResidents > 0 ? 100 - malePercent : 0;

  return (
    <div className="space-y-6">
      {/* Page Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Barangay Operations Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Barangay Lias, Marilao, Bulacan · Registry &amp; Katarungang Pambarangay Summary
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('residents')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-900 bg-white border border-emerald-200 rounded-md hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Residents</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('certificates')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Issue Certificate</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-emerald-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Total Residents</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalResidents}
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {stats.votersCount} registered voters
          </p>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Households</span>
            <Home className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {stats.totalHouseholds}
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Avg {stats.avgHouseholdSize} members / household
          </p>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Certificates This Month</span>
            <FileCheck2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {stats.certsThisMonth}
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {db.certificates.length} total recorded clearances
          </p>
        </div>

        <div className="bg-white border border-emerald-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Active Blotter Cases</span>
            <Scale className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {stats.openBlotters}
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {stats.blotterBreakdown.Open} Open · {stats.blotterBreakdown.Mediation} Mediation
          </p>
        </div>
      </div>

      {/* Charts Row: Age Groups & Gender + Purok Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Age Group Breakdown */}
        <div className="lg:col-span-5 bg-white border border-emerald-200/80 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Age Group Distribution</h2>
              <p className="text-xs text-slate-500">Computed from resident birthdates</p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              n = {stats.totalResidents}
            </span>
          </div>

          <div className="space-y-3.5">
            {stats.ageBuckets.map((bucket) => {
              const widthPct = Math.round((bucket.count / maxAgeCount) * 100);
              const sharePct =
                stats.totalResidents > 0
                  ? Math.round((bucket.count / stats.totalResidents) * 100)
                  : 0;
              return (
                <div key={bucket.label}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{bucket.label}</span>
                    <span className="text-slate-600 tabular-nums">
                      {bucket.count} ({sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-emerald-50 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sex Distribution Bar */}
          <div className="mt-6 pt-5 border-t border-emerald-100">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900">Sex Distribution</h3>
              <span className="text-xs text-slate-500 tabular-nums">
                Male {malePercent}% · Female {femalePercent}%
              </span>
            </div>
            <div className="w-full h-3 bg-emerald-50 rounded overflow-hidden flex">
              <div
                className="h-full bg-emerald-700 transition-all duration-300"
                style={{ width: `${malePercent}%` }}
                title={`Male: ${stats.maleCount}`}
              />
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${femalePercent}%` }}
                title={`Female: ${stats.femaleCount}`}
              />
            </div>
            <div className="flex items-center justify-between mt-2 text-xs text-slate-600 tabular-nums">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-emerald-700 rounded-xs" />
                Male: {stats.maleCount}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-2.5 bg-emerald-400 rounded-xs" />
                Female: {stats.femaleCount}
              </span>
            </div>
          </div>
        </div>

        {/* Population by Purok */}
        <div className="lg:col-span-7 bg-white border border-emerald-200/80 rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Residents by Purok</h2>
                <p className="text-xs text-slate-500">Barangay Lias geographical zones</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('households')}
                className="text-xs font-medium text-emerald-700 hover:underline flex items-center gap-1"
              >
                <span>View Households</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end h-48 pt-4 pb-2 border-b border-emerald-100">
              {stats.purokCounts.map((item) => {
                const heightPct = Math.max(8, Math.round((item.count / maxPurokCount) * 100));
                return (
                  <div key={item.purok} className="flex flex-col items-center h-full justify-end">
                    <span className="text-xs font-semibold text-slate-800 tabular-nums mb-1">
                      {item.count}
                    </span>
                    <div className="w-full max-w-[42px] bg-emerald-50 rounded-t flex items-end h-32 overflow-hidden">
                      <div
                        className="w-full bg-emerald-600 rounded-t transition-all duration-300"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
              {stats.purokCounts.map((item) => (
                <div key={item.purok} className="text-center">
                  <div className="text-xs font-semibold text-slate-800">{item.shortName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{item.subName}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Sectoral Classifications Summary */}
          <div className="mt-6 pt-4 border-t border-emerald-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
              Priority Sectoral Classifications
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {stats.tagCounts.map((item) => (
                <div
                  key={item.tag}
                  className="border border-emerald-200/80 rounded-md px-3 py-2 bg-emerald-50/60"
                >
                  <div className="text-xs text-emerald-900/80">{item.tag}</div>
                  <div className="text-lg font-bold text-emerald-950 tabular-nums mt-0.5">
                    {item.count}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent System Activity */}
      <div className="bg-white border border-emerald-200/80 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Barangay Activity</h2>
            <p className="text-xs text-slate-500">Latest recorded registry and issuance actions</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('blotter')}
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Go to Blotter / KP
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {db.audit_logs.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
            >
              <div className="min-w-0">
                <span className="font-medium text-slate-900">{log.details}</span>
                <div className="text-xs text-slate-500 mt-0.5">
                  {log.module} · {log.action} · By {log.user_name}
                </div>
              </div>
              <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                {formatDateTimePH(log.timestamp)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
