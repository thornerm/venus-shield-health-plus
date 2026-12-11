import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import NativeRuntime from '@/components/native/NativeRuntime';
import Layout from '@/components/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import Landing from '@/pages/Landing';
import Dashboard from '@/pages/Dashboard';
import DealIntake from '@/pages/DealIntake';
import AgentRegister from '@/pages/AgentRegister';
import PolicyLibrary from '@/pages/PolicyLibrary';
import EvidencePacks from '@/pages/EvidencePacks';
import EvidenceCoverage from '@/pages/EvidenceCoverage';
import EvidenceGuide from '@/pages/EvidenceGuide';
import PolicyGuide from '@/pages/PolicyGuide';
import ReadinessAdvisor from '@/pages/ReadinessAdvisor';
import TrustPages from '@/pages/TrustPages';
import TrustView from '@/pages/TrustView';
import Questionnaires from '@/pages/Questionnaires';
import QuestionnaireDetail from '@/pages/QuestionnaireDetail';
import AnswerLibrary from '@/pages/AnswerLibrary';
import Vendors from '@/pages/Vendors';
import Retainer from '@/pages/Retainer';
import RenewalAlerts from '@/pages/RenewalAlerts';
import Regulatory from '@/pages/Regulatory';
import RegulatoryCompliance from '@/pages/RegulatoryCompliance';
import Kpis from '@/pages/Kpis';
import Compliance from '@/pages/Compliance';
import Partners from '@/pages/Partners';
import Team from '@/pages/Team';
import Help from '@/pages/Help';
import VendorPortal from '@/pages/VendorPortal';
import AuditTrail from '@/pages/AuditTrail';
import RuntimeGovernance from '@/pages/RuntimeGovernance';
import ThreatMap from '@/pages/ThreatMap';
import RiskScorecard from '@/pages/RiskScorecard';
import SheetsSync from '@/pages/SheetsSync';
import Reports from '@/pages/Reports';
import CalendarSync from '@/pages/CalendarSync';
import Unsubscribe from '@/pages/Unsubscribe';
import Announcements from '@/pages/Announcements';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Login from '@/pages/Login';
import SignUp from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Mfa from '@/pages/Mfa';
import OAuthConsent from '@/pages/OAuthConsent';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/trust/:token" element={<TrustView />} />
      <Route path="/vendor-portal" element={<VendorPortal />} />
      <Route path="/unsubscribe" element={<Unsubscribe />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/intake" element={<DealIntake />} />
        <Route path="/register" element={<AgentRegister />} />
        <Route path="/policies" element={<PolicyLibrary />} />
        <Route path="/evidence" element={<EvidencePacks />} />
        <Route path="/evidence-coverage" element={<EvidenceCoverage />} />
        <Route path="/audit-trail" element={<AuditTrail />} />
        <Route path="/runtime-governance" element={<RuntimeGovernance />} />
        <Route path="/threat-map" element={<ThreatMap />} />
        <Route path="/risk-scorecard" element={<RiskScorecard />} />
        <Route path="/sheets-sync" element={<SheetsSync />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/announcements" element={<Announcements />} />
        <Route path="/calendar-sync" element={<CalendarSync />} />
        <Route path="/evidence-guide" element={<EvidenceGuide />} />
        <Route path="/policy-guide" element={<PolicyGuide />} />
        <Route path="/readiness-advisor" element={<ReadinessAdvisor />} />
        <Route path="/trust-pages" element={<TrustPages />} />
        <Route path="/questionnaires" element={<Questionnaires />} />
        <Route path="/questionnaires/:id" element={<QuestionnaireDetail />} />
        <Route path="/answer-library" element={<AnswerLibrary />} />
        <Route path="/vendors" element={<Vendors />} />
        <Route path="/alerts" element={<RenewalAlerts />} />
        <Route path="/retainer" element={<Retainer />} />
        <Route path="/regulatory" element={<Regulatory />} />
        <Route path="/regulatory-compliance" element={<RegulatoryCompliance />} />
        <Route path="/kpis" element={<Kpis />} />
        <Route path="/compliance" element={<Compliance />} />
        <Route path="/partners" element={<Partners />} />
        <Route path="/team" element={<Team />} />
        <Route path="/help" element={<Help />} />
        </Route>
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <NativeRuntime />
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App