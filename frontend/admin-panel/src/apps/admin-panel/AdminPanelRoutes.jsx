import { lazy, Suspense } from "react";
import { Route, Routes, Navigate } from "react-router";

import { useAuth } from "../../store/AuthContext";
import AdminPanelLayout from "./AdminPanelLayout";
import NotFound from "./shared/components/NotFound";
import Loader from "./shared/components/Loader";

const Dashboard = lazy(() => import("./pages/Dashboard/Dashboard"));
const Customers = lazy(() => import("./pages/Customers/Customers"));
const AppSettings = lazy(() => import("../../pwa/AppSettings"));
const Login = lazy(() => import("./pages/Auth/Login"));
const LeadsList = lazy(() => import("./pages/Leads/LeadsList"));
const SupportInbox = lazy(() => import("./pages/Support/SupportInbox"));
const LeadDetail = lazy(() => import("./pages/Leads/LeadDetail"));
const QuotesList = lazy(() => import("./pages/Quotes/QuotesList"));
const QuoteBuilder = lazy(() => import("./pages/Quotes/QuoteBuilder"));
const QuoteDetail = lazy(() => import("./pages/Quotes/QuoteDetail"));
const JobsList = lazy(() => import("./pages/Jobs/JobsList"));
const JobDetail = lazy(() => import("./pages/Jobs/JobDetail"));
const FleetManagement = lazy(() => import("./pages/Fleet/FleetManagement"));
const VehicleDetail = lazy(() => import("./pages/Fleet/VehicleDetail"));
const TeamManagement = lazy(() => import("./pages/Team/TeamManagement"));
const StaffDetail = lazy(() => import("./pages/Team/StaffDetail"));
const InvoicesList = lazy(() => import("./pages/Invoices/InvoicesList"));
const InvoiceBuilder = lazy(() => import("./pages/Invoices/InvoiceBuilder"));
const InvoiceView = lazy(() => import("./pages/Invoices/InvoiceView"));
const BiltiesList = lazy(() => import("./pages/Bilties/BiltiesList"));
const BiltyBuilder = lazy(() => import("./pages/Bilties/BiltyBuilder"));
const BiltyView = lazy(() => import("./pages/Bilties/BiltyView"));
const FinanceDashboard = lazy(() => import("./pages/Finance/FinanceDashboard"));
const Settings = lazy(() => import("./pages/Settings/Settings"));

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <Loader
        variant="fullscreen"
        message="Authenticating session..."
        subtext="Verifying administrative access and company configuration"
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AdminPanelRoutes = () => {
  return (
    <Routes>
      {/* Public Login Route */}
      <Route path="/login" element={<Suspense fallback={<Loader message="Opening sign in…" />}><Login /></Suspense>} />

      {/* Protected Operations Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminPanelLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />

        {/* Leads */}
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<Customers />} />
        <Route path="leads" element={<LeadsList />} />
        <Route path="support" element={<SupportInbox />} />
        <Route path="leads/:id" element={<LeadDetail />} />

        {/* Quotes */}
        <Route path="quotes" element={<QuotesList />} />
        <Route path="quotes/new" element={<QuoteBuilder />} />
        <Route path="quotes/:id" element={<QuoteDetail />} />
        <Route path="quotes/:id/edit" element={<QuoteBuilder />} />

        {/* Jobs & Operations */}
        <Route path="jobs" element={<JobsList />} />
        <Route path="jobs/:id" element={<JobDetail />} />
        <Route path="fleet" element={<FleetManagement />} />
        <Route path="fleet/:id" element={<VehicleDetail />} />
        <Route path="team" element={<TeamManagement />} />
        <Route path="team/:id" element={<StaffDetail />} />

        {/* Invoices */}
        <Route path="invoices" element={<InvoicesList />} />
        <Route path="invoices/new" element={<InvoiceBuilder />} />
        <Route path="invoices/:id" element={<InvoiceView />} />

        {/* Bilties */}
        <Route path="bilties" element={<BiltiesList />} />
        <Route path="bilties/new" element={<BiltyBuilder />} />
        <Route path="bilties/:id/edit" element={<BiltyBuilder />} />
        <Route path="bilties/:id" element={<BiltyView />} />

        {/* Finance */}
        <Route path="finance" element={<FinanceDashboard />} />

        {/* Settings */}
        <Route path="settings" element={<Settings />} />
        <Route path="app" element={<AppSettings />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
};

export default AdminPanelRoutes;
