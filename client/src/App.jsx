import { TroveProvider, useTrove } from './context/TroveContext.jsx';
import { Layout } from './components/Layout.jsx';
import { CommandSearch } from './components/CommandSearch.jsx';
import { QuickCaptureModal } from './components/QuickCaptureModal.jsx';
import { Homescreen } from './pages/Homescreen.jsx';
import { FinancePage } from './pages/FinancePage.jsx';
import { LifestylePage } from './pages/LifestylePage.jsx';
import { BudgetEnginePage } from './pages/BudgetEnginePage.jsx';
import { CareerPage } from './pages/CareerPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { SalesCalendarPage } from './pages/SalesCalendarPage.jsx';
import { VaultBoxPage } from './pages/VaultBoxPage.jsx';

function TroveSections() {
  const { activeSection } = useTrove();

  switch (activeSection) {
    case 'finance':
      return <FinancePage />;
    case 'lifestyle':
      return <LifestylePage />;
    case 'budget':
      return <BudgetEnginePage />;
    case 'career':
      return <CareerPage />;
    case 'calendar':
      return <CalendarPage />;
    case 'sales':
      return <SalesCalendarPage />;
    case 'vault':
      return <VaultBoxPage />;
    case 'today':
    default:
      return <Homescreen />;
  }
}

export default function App() {
  return (
    <TroveProvider>
      <Layout>
        <TroveSections />
      </Layout>
      <CommandSearch />
      <QuickCaptureModal />
    </TroveProvider>
  );
}
