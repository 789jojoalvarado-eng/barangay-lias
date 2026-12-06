import React, { useState } from 'react';
import { LoginPage } from './components/auth/LoginPage';
import { AppLayout, type NavModuleId } from './components/layout/AppLayout';
import { AuditLogModule } from './components/modules/AuditLogModule';
import { BlotterModule } from './components/modules/BlotterModule';
import { CertificatesModule } from './components/modules/CertificatesModule';
import { DashboardModule } from './components/modules/DashboardModule';
import { HouseholdsModule } from './components/modules/HouseholdsModule';
import { OfficialsModule } from './components/modules/OfficialsModule';
import { ReportsModule } from './components/modules/ReportsModule';
import { ResidentsModule } from './components/modules/ResidentsModule';
import { SchemaBlueprintModule } from './components/modules/SchemaBlueprintModule';
import { DatabaseProvider, useDatabase } from './context/DatabaseContext';

const BarangayPortalShell: React.FC = () => {
  const { currentUser } = useDatabase();
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');

  if (!currentUser) {
    return <LoginPage />;
  }

  // Ensure staff cannot stay on admin-only routes if role changes
  const effectiveModule: NavModuleId =
    currentUser.role !== 'admin' && (activeModule === 'audit' || activeModule === 'schema')
      ? 'dashboard'
      : activeModule;

  return (
    <AppLayout activeModule={effectiveModule} onSelectModule={setActiveModule}>
      {effectiveModule === 'dashboard' && <DashboardModule onNavigate={setActiveModule} />}
      {effectiveModule === 'residents' && <ResidentsModule />}
      {effectiveModule === 'households' && <HouseholdsModule />}
      {effectiveModule === 'certificates' && <CertificatesModule />}
      {effectiveModule === 'blotter' && <BlotterModule />}
      {effectiveModule === 'officials' && <OfficialsModule />}
      {effectiveModule === 'reports' && <ReportsModule />}
      {effectiveModule === 'audit' && <AuditLogModule />}
      {effectiveModule === 'schema' && <SchemaBlueprintModule />}
    </AppLayout>
  );
};

export default function App() {
  return (
    <DatabaseProvider>
      <BarangayPortalShell />
    </DatabaseProvider>
  );
}
