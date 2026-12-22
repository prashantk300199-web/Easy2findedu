import { CashbackPage } from './pages/CashbackPage';
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HomePage } from './pages/HomePage';

import { WishlistPage } from './components/WishlistButton';
import { AIPet } from './components/ai-pet/AIPet';
const MotionConfig = lazy(() => import('framer-motion').then((m) => ({ default: m.MotionConfig })));

// Student career pages

const InstitutesPage = lazy(() =>
  import('./pages/InstitutesPage').then((m) => ({ default: m.InstitutesPage })),
);
const InstituteDetailPage = lazy(() =>
  import('./pages/InstituteDetailPage').then((m) => ({ default: m.InstituteDetailPage })),
);
const CollegesPage = lazy(() => import('./pages/CollegesPage').then((m) => ({ default: m.CollegesPage })));
const CollegeDetailPage = lazy(() =>
  import('./pages/CollegeDetailPage').then((m) => ({ default: m.CollegeDetailPage })),
);
const HostelsPage = lazy(() => import('./pages/HostelsPage').then((m) => ({ default: m.HostelsPage })));
const HostelDetailPage = lazy(() =>
  import('./pages/HostelDetailPage').then((m) => ({ default: m.HostelDetailPage })),
);
const AddHostelPage = lazy(() => import('./pages/AddHostelPage').then((m) => ({ default: m.AddHostelPage })));
const CareerGuidancePage = lazy(() =>
  import('./pages/CareerGuidancePage').then((m) => ({ default: m.CareerGuidancePage })),
);
const ProspectPage = lazy(() => import('./pages/ProspectPage').then((m) => ({ default: m.ProspectPage })));
const JournalPage = lazy(() => import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const OwnerDashboard = lazy(() =>
  import('./pages/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard })),
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const InstituteOwnerDashboard = lazy(() => import('./pages/InstituteOwnerDashboard'));
const DashboardRouter = lazy(() => import('./pages/DashboardRouter'));
const InstituteRegistration = lazy(() => import('./pages/InstituteRegistration'));
const CollegeOwnerDashboard = lazy(() => import('./pages/CollegeOwnerDashboard'));
const CollegeOwnerRegistrationNew = lazy(() => import('./pages/CollegeOwnerRegistrationNew'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const OwnerProfilePage = lazy(() =>
  import('./pages/OwnerProfilePage').then((m) => ({ default: m.OwnerProfilePage })),
);
const CareerExplorerPage = lazy(() => import('./pages/student/CareerExplorerPage'));
const CareerExplorerDetailPage = lazy(() => import('./pages/student/CareerExplorerDetailPage'));
const CareerRecommendationsPage = lazy(() => import('./pages/student/CareerRecommendationsPage'));
const CareerComparePage = lazy(() => import('./pages/student/CareerComparePage'));
const CareerRoadmapPage = lazy(() => import('./pages/student/CareerRoadmapPage'));
const CareerAreaPage = lazy(() => import('./pages/student/CareerAreaPage'));
const CareerIDontKnowPage = lazy(() => import('./pages/student/CareerIDontKnowPage'));
const CareerChatPage = lazy(() => import('./pages/student/CareerChatPage'));
const ScholarshipFinderPage = lazy(() => import('./pages/student/ScholarshipFinderPage'));
const ScholarshipDetailPage = lazy(() => import('./pages/student/ScholarshipDetailPage'));
const Article = lazy(() => import('./pages/Article'));
const StudentHome = lazy(() => import('./pages/StudentHome'));
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (pathname === '/'
        ? 'Colleges, institutes & hostels'
        : pathname
            .split('/')
            .slice(1, 3)
            .filter((x) => x && !/[a-f0-9]{16}/i.test(x))
            .join(' · ')
            .replaceAll('-', ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())) + ' | EasyToFindEdu';
  }, [pathname]);
  return null;
}

const STANDALONE_ROUTES = ['/login'];
const DASHBOARD_ROUTES_PREFIX = [
  '/dashboard',
  '/hostel-dashboard',
  '/institute-dashboard',
  '/institute-registration',
  '/institute-owner',
  '/college-dashboard',
  '/college-registration',
  '/college-owner',
  '/admin',
];

function AnimatedRoutes() {
  const location = useLocation();
  const isStandalone = STANDALONE_ROUTES.includes(location.pathname);
  const isDashboard = DASHBOARD_ROUTES_PREFIX.some((p) => location.pathname.startsWith(p));
  // Dashboard — full-screen layout, no navbar/footer
  if (isDashboard) {
    return (
      <Routes location={location}>
      <Route path="/cashback" element={<CashbackPage />} />
        <Route path="/dashboard" element={<DashboardRouter />} />
        <Route path="/hostel-dashboard/*" element={<OwnerDashboard />} />
        <Route path="/institute-dashboard" element={<InstituteOwnerDashboard />} />
        <Route path="/institute-registration" element={<InstituteRegistration />} />
        <Route path="/institute-owner/register" element={<InstituteRegistration />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/college-dashboard" element={<CollegeOwnerDashboard />} />
        <Route path="/college-registration" element={<CollegeOwnerRegistrationNew />} />
        <Route path="/college-owner/register" element={<CollegeOwnerRegistrationNew />} />
      </Routes>
    );
  }

  if (isStandalone) {
    return (
      <Routes location={location}>
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <Routes location={location}>
      <Route path="/student" element={<StudentHome />} />
      <Route path="/explore" element={<HomePage compact />} />
      <Route path="/journal/:slug" element={<Article />} />
      <Route path="/" element={<HomePage />} />
      <Route path="/institutes" element={<InstitutesPage />} />
      <Route path="/institutes/:id" element={<InstituteDetailPage />} />
      <Route path="/colleges" element={<CollegesPage />} />
      <Route path="/colleges/:id" element={<CollegeDetailPage />} />
      <Route path="/hostels" element={<HostelsPage />} />
      <Route path="/hostels/:slug" element={<HostelDetailPage />} />
      <Route path="/hostels/add" element={<AddHostelPage />} />
      <Route path="/wishlist" element={<WishlistPage />} />
      <Route path="/profile" element={<OwnerProfilePage />} />
      <Route path="/career-guidance" element={<CareerGuidancePage />} />
      <Route path="/career-explorer" element={<CareerExplorerPage />} />
      <Route path="/career-explorer/:nodeId" element={<CareerExplorerDetailPage />} />
      <Route path="/career/recommendations" element={<CareerRecommendationsPage />} />
      <Route path="/career/compare" element={<CareerComparePage />} />
      <Route path="/career/roadmap/:nodeId" element={<CareerRoadmapPage />} />
      <Route path="/career/explore-area/:area" element={<CareerAreaPage />} />
      <Route path="/career/i-dont-know" element={<CareerIDontKnowPage />} />
      <Route path="/career/chat" element={<CareerChatPage />} />
      <Route path="/career/scholarships" element={<ScholarshipFinderPage />} />
      <Route path="/career/scholarships/:id" element={<ScholarshipDetailPage />} />
      <Route path="/abroad" element={<ProspectPage kind="abroad" />} />
      <Route path="/online-courses" element={<ProspectPage kind="online" />} />
      <Route path="/journal" element={<JournalPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const isStandalone = STANDALONE_ROUTES.includes(pathname);
  const isDashboard = DASHBOARD_ROUTES_PREFIX.some((p) => pathname.startsWith(p));

  return (
    <div className="flex min-h-screen flex-col">
      {!isStandalone && !isDashboard && (
        <>
          <Navbar />
        </>
      )}
      <main
        id="main"
        className={isDashboard ? 'workspace' : isStandalone ? 'auth' : 'public-page'}
        data-section={pathname.split('/')[1]}
        data-detail={/^\/(hostels|institutes|colleges)\/.+/.test(pathname)}
      >
        <Suspense
          fallback={
            <div role="status" className="wrap block-pad">
              Loading…
            </div>
          }
        >
          {pathname === '/' || pathname === '/explore' ? (
            <AnimatedRoutes />
          ) : (
            <MotionConfig reducedMotion="user">
              <AnimatedRoutes />
            </MotionConfig>
          )}
        </Suspense>
      </main>
      {!isStandalone && !isDashboard && <Footer />}
      {!isStandalone && !isDashboard && <MobileBottomNav />}
      {/* Floating AI companion — database-grounded, hidden on dashboards. */}
      <AIPet />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  );
}
