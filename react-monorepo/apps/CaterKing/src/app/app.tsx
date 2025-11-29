import { AppRoutes } from '../routes';
import { AppLayout } from '../components/AppLayout';
import { CompanyProvider } from '../contexts/CompanyContext';
import { OfflineProvider } from '../contexts/OfflineContext';
import { PrepListManagerProvider } from '../contexts/PrepListManagerContext';
import { ToastProvider, useToast } from '../hooks/useToast';
import { ToastContainer } from '@react-monorepo/ui';

// Wrapper to access toast context for ToastContainer
function ToastContainerWrapper() {
  const { toasts, removeToast } = useToast();
  return <ToastContainer toasts={toasts} onRemoveToast={removeToast} />;
}

export function App() {
  return (
    <ToastProvider>
      <CompanyProvider>
        <OfflineProvider>
          <PrepListManagerProvider>
            <AppLayout>
              <AppRoutes />
              <ToastContainerWrapper />
            </AppLayout>
          </PrepListManagerProvider>
        </OfflineProvider>
      </CompanyProvider>
    </ToastProvider>
  );
}

export default App;
