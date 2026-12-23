import React from 'react';
import { MotionConfig } from 'framer-motion';
import { MihuosProvider, useMihuos } from './store/useMihuosStore';
import { AppShell } from './components/layout/AppShell';
import { CelebrationBurst } from './components/ui/Celebration';
import { DashboardPage } from './pages/DashboardPage';
import { VisionBoardPage } from './pages/VisionBoardPage';
import { HabitsPage } from './pages/HabitsPage';
import { StudyPage } from './pages/StudyPage';
import { CareerPage } from './pages/CareerPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { FitnessPage } from './pages/FitnessPage';
import { FinancePage } from './pages/FinancePage';
import { TravelPage } from './pages/TravelPage';
import { JournalPage } from './pages/JournalPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { SettingsPage } from './pages/SettingsPage';

const ActiveModuleView: React.FC = () => {
  const { activeModule, celebrationKey, state } = useMihuos();

  const renderPage = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardPage />;
      case 'vision':
        return <VisionBoardPage />;
      case 'habits':
        return <HabitsPage />;
      case 'study':
        return <StudyPage />;
      case 'career':
        return <CareerPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'fitness':
        return <FitnessPage />;
      case 'finance':
        return <FinancePage />;
      case 'travel':
        return <TravelPage />;
      case 'journal':
        return <JournalPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <MotionConfig
      reducedMotion={state.settings.notifications.reducedMotion ? 'always' : 'user'}
    >
      <CelebrationBurst triggerKey={celebrationKey} />
      <AppShell>{renderPage()}</AppShell>
    </MotionConfig>
  );
};

export const App: React.FC = () => (
  <MihuosProvider>
    <ActiveModuleView />
  </MihuosProvider>
);

export default App;
