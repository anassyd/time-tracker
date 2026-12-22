import { BrowserRouter, Route, Routes } from 'react-router';
import { Toaster } from '@/components/shadcn/sonner';
import { useI18n } from './i18n/I18nProvider';
import { useTheme } from './theme/ThemeProvider';
import { RequireAdmin } from './auth/RequireAdmin';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/login/LoginPage';
import { ResetPasswordPage } from './pages/reset-password/ResetPasswordPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { TimeEntriesPage } from './pages/time-entries/TimeEntriesPage';
import { ShiftsReportsPage } from './pages/shifts-reports/ShiftsReportsPage';
import { EmployeesPage } from './pages/employees/EmployeesPage';
import { NotFoundPage } from './pages/not-found/NotFoundPage';

export function App(): React.JSX.Element {
  const { dir } = useI18n();
  const { theme } = useTheme();
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          element={
            <RequireAdmin>
              <AppLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="time-entries" element={<TimeEntriesPage />} />
          <Route path="shifts" element={<ShiftsReportsPage />} />
          <Route path="employees" element={<EmployeesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster richColors closeButton position={dir === 'rtl' ? 'top-left' : 'top-right'} dir={dir} theme={theme} />
    </BrowserRouter>
  );
}
