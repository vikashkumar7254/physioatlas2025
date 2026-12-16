/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext.js';
import { Navbar } from './components/Navbar.js';
import { Footer } from './components/Footer.js';
import { AuthModal } from './components/AuthModal.js';
import { HomePage } from './pages/HomePage.js';
import { Service, Physiotherapist, Appointment } from './types/index.js';
import { apiFetch } from './utils/apiClient.js';

// Route-level code splitting for secondary pages and heavy portals
const ServicesPage = lazy(() =>
  import('./pages/ServicesPage.js').then((m) => ({ default: m.ServicesPage }))
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage.js').then((m) => ({ default: m.ServiceDetailPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage.js').then((m) => ({ default: m.BookingPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.js').then((m) => ({ default: m.AboutPage }))
);
const FAQPage = lazy(() =>
  import('./pages/FAQPage.js').then((m) => ({ default: m.FAQPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage.js').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage.js').then((m) => ({ default: m.LegalPage }))
);
const PatientDashboard = lazy(() =>
  import('./pages/PatientDashboard.js').then((m) => ({ default: m.PatientDashboard }))
);
const PhysioDashboard = lazy(() =>
  import('./pages/PhysioDashboard.js').then((m) => ({ default: m.PhysioDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard.js').then((m) => ({ default: m.AdminDashboard }))
);
const TelehealthRoomModal = lazy(() =>
  import('./components/TelehealthRoomModal.js').then((m) => ({
    default: m.TelehealthRoomModal,
  }))
);

const VALID_TABS = new Set([
  'home',
  'services',
  'service-detail',
  'how-it-works',
  'about',
  'clinicians',
  'faq',
  'contact',
  'legal',
  'book',
  'dashboard-patient',
  'dashboard-physio',
  'dashboard-admin',
]);

function resolveRouteFromPath(pathname: string): { tab: string; slug?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { tab: 'home' };
  if (clean === '/services') return { tab: 'services' };
  if (clean.startsWith('/services/')) {
    const slug = clean.slice('/services/'.length);
    return slug ? { tab: 'service-detail', slug } : { tab: 'services' };
  }
  if (clean === '/about') return { tab: 'about' };
  if (clean === '/how-it-works') return { tab: 'how-it-works' };
  if (clean === '/clinicians') return { tab: 'clinicians' };
  if (clean === '/faq') return { tab: 'faq' };
  if (clean === '/contact') return { tab: 'contact' };
  if (clean === '/legal') return { tab: 'legal' };
  if (clean === '/book') return { tab: 'book' };
  if (clean === '/dashboard-patient' || clean === '/portal/patient')
    return { tab: 'dashboard-patient' };
  if (clean === '/dashboard-physio' || clean === '/portal/clinician')
    return { tab: 'dashboard-physio' };
  if (clean === '/dashboard-admin' || clean === '/portal/admin')
    return { tab: 'dashboard-admin' };
  return { tab: 'not-found' };
}

function pathForTab(tab: string, slug?: string): string {
  switch (tab) {
    case 'home':
      return '/';
    case 'services':
      return '/services';
    case 'service-detail':
      return `/services/${slug || 'musculoskeletal-physiotherapy'}`;
    case 'about':
      return '/about';
    case 'how-it-works':
      return '/how-it-works';
    case 'clinicians':
      return '/clinicians';
    case 'faq':
      return '/faq';
    case 'contact':
      return '/contact';
    case 'legal':
      return '/legal';
    case 'book':
      return '/book';
    case 'dashboard-patient':
      return '/dashboard-patient';
    case 'dashboard-physio':
      return '/dashboard-physio';
    case 'dashboard-admin':
      return '/dashboard-admin';
    default:
      return '/';
  }
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7FAF9] flex items-center justify-center p-6 text-center">
          <div className="bg-white rounded-2xl border border-[#E2ECEA] max-w-md w-full p-8 shadow-sm space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-red-600">
              500 · Unexpected Error
            </div>
            <h1 className="text-xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans']">
              Something went wrong
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              The interface encountered an unexpected error. Reloading restores your clinical
              workspace safely.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.assign('/');
              }}
              className="px-5 py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const PageLoader = () => (
  <div className="min-h-[55vh] flex flex-col items-center justify-center p-8 text-center">
    <div className="w-8 h-8 border-2 border-[#0D9488] border-t-transparent rounded-full animate-spin mb-3" />
    <p className="text-xs text-[#64748B]">Loading clinical view...</p>
  </div>
);

function MainApp() {
  const initialRoute = resolveRouteFromPath(window.location.pathname);

  const [currentTab, setCurrentTab] = useState<string>(initialRoute.tab);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    initialRoute.slug || 'musculoskeletal-physiotherapy'
  );
  const [legalSection, setLegalSection] = useState<string>('privacy');
  const [bookingMeta, setBookingMeta] = useState<{ serviceId?: string; physioId?: string }>({});

  const [services, setServices] = useState<Service[]>([]);
  const [physiotherapists, setPhysiotherapists] = useState<Physiotherapist[]>([]);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);
  const [initialDataError, setInitialDataError] = useState(false);
  const [dataRefreshToken, setDataRefreshToken] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [activeVideoAppt, setActiveVideoAppt] = useState<Appointment | null>(null);

  useEffect(() => {
    const onPopState = () => {
      const next = resolveRouteFromPath(window.location.pathname);
      setCurrentTab(next.tab);
      if (next.slug) setSelectedSlug(next.slug);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load services and physiotherapists from API
  useEffect(() => {
    async function loadData() {
      setLoadingInitial(true);
      try {
        const [servicesRes, physiosRes] = await Promise.all([
          apiFetch('/api/services'),
          apiFetch('/api/physiotherapists'),
        ]);

        if (!servicesRes.ok || !physiosRes.ok) {
          throw new Error('Clinic data could not be loaded from the API.');
        }

        const [servicesData, physiotherapistsData] = await Promise.all([
          servicesRes.json(),
          physiosRes.json(),
        ]);
        setServices(servicesData);
        setPhysiotherapists(physiotherapistsData);
        setInitialDataError(false);
      } catch (err) {
        console.error('Failed to load initial data:', err);
        setInitialDataError(true);
      } finally {
        setLoadingInitial(false);
      }
    }

    loadData();
  }, [dataRefreshToken]);

  const handleNavigate = (tab: string, meta?: any) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (tab === 'service-detail') {
      const nextSlug = typeof meta === 'string' ? meta : selectedSlug;
      setSelectedSlug(nextSlug);
      setCurrentTab('service-detail');
      window.history.pushState(null, '', pathForTab('service-detail', nextSlug));
      return;
    }

    if (tab === 'legal') {
      if (typeof meta === 'string') {
        setLegalSection(meta);
      }
      setCurrentTab('legal');
      window.history.pushState(null, '', pathForTab('legal'));
      return;
    }

    if (tab === 'book') {
      if (meta && typeof meta === 'object') {
        setBookingMeta(meta);
      } else {
        setBookingMeta({});
      }
      setCurrentTab('book');
      window.history.pushState(null, '', pathForTab('book'));
      return;
    }

    const nextTab = VALID_TABS.has(tab) ? tab : 'not-found';
    setCurrentTab(nextTab);
    if (nextTab !== 'not-found') {
      window.history.pushState(null, '', pathForTab(nextTab));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF9] text-[#172B3A]">
      <Navbar
        currentTab={currentTab}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-grow">
        {loadingInitial ? (
          <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
            <div className="w-9 h-9 border-2 border-[#0D9488] border-t-transparent rounded-full animate-spin mb-4" />
            <div className="font-bold text-[#102A3A] text-base font-['Plus_Jakarta_Sans'] tracking-tight">
              PhysioAtlas <span className="text-[#0D9488]">2025</span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Connecting to clinical service registry...
            </p>
          </div>
        ) : (
          <>
            {initialDataError && (
              <div
                role="alert"
                className="mx-auto mt-5 flex max-w-7xl flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8"
              >
                <p>
                  Clinic information could not be loaded. Booking and account features may be
                  unavailable. Please try again or contact the clinic.
                </p>
                <button
                  type="button"
                  onClick={() => setDataRefreshToken((value) => value + 1)}
                  className="shrink-0 rounded-lg border border-amber-400 px-3 py-2 text-sm font-semibold hover:bg-amber-100"
                >
                  Retry
                </button>
              </div>
            )}
            <Suspense fallback={<PageLoader />}>
            {currentTab === 'home' && (
              <HomePage
                services={services}
                physiotherapists={physiotherapists}
                onNavigate={handleNavigate}
                onJoinCall={(appt) => setActiveVideoAppt(appt)}
              />
            )}

            {currentTab === 'services' && (
              <ServicesPage services={services} onNavigate={handleNavigate} />
            )}

            {currentTab === 'service-detail' && (
              <ServiceDetailPage
                slug={selectedSlug}
                services={services}
                onNavigate={handleNavigate}
              />
            )}

            {(currentTab === 'how-it-works' ||
              currentTab === 'about' ||
              currentTab === 'clinicians') && (
              <AboutPage physiotherapists={physiotherapists} onNavigate={handleNavigate} />
            )}

            {currentTab === 'faq' && <FAQPage onNavigate={handleNavigate} />}

            {currentTab === 'contact' && <ContactPage onNavigate={handleNavigate} />}

            {currentTab === 'legal' && (
              <LegalPage initialSection={legalSection} onNavigate={handleNavigate} />
            )}

            {currentTab === 'book' && (
              <BookingPage
                services={services}
                physiotherapists={physiotherapists}
                initialServiceId={bookingMeta.serviceId}
                initialPhysioId={bookingMeta.physioId}
                onNavigate={handleNavigate}
                onJoinCall={(appt) => setActiveVideoAppt(appt)}
              />
            )}

            {currentTab === 'dashboard-patient' && (
              <PatientDashboard
                onNavigate={handleNavigate}
                onOpenAuth={() => setAuthModalOpen(true)}
                onJoinCall={(appt) => setActiveVideoAppt(appt)}
              />
            )}

            {currentTab === 'dashboard-physio' && (
              <PhysioDashboard
                onNavigate={handleNavigate}
                onOpenAuth={() => setAuthModalOpen(true)}
                onJoinCall={(appt) => setActiveVideoAppt(appt)}
              />
            )}

            {currentTab === 'dashboard-admin' && (
              <AdminDashboard
                onNavigate={handleNavigate}
                onOpenAuth={() => setAuthModalOpen(true)}
                onServicesUpdated={async () => {
                  try {
                    const res = await apiFetch('/api/services');
                    if (res.ok) {
                      const data = await res.json();
                      setServices(data);
                    }
                  } catch (err) {
                    console.error('Failed to refresh services:', err);
                  }
                }}
                onPhysiosUpdated={async () => {
                  try {
                    const res = await apiFetch('/api/physiotherapists');
                    if (res.ok) {
                      const data = await res.json();
                      setPhysiotherapists(data);
                    }
                  } catch (err) {
                    console.error('Failed to refresh physiotherapists:', err);
                  }
                }}
              />
            )}

            {currentTab === 'not-found' && (
              <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
                <div className="bg-white rounded-2xl border border-[#E2ECEA] max-w-md w-full p-8 shadow-xs space-y-4">
                  <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#0D9488]">
                    404 · Page Not Found
                  </div>
                  <h1 className="text-2xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                    We couldn&apos;t find that page
                  </h1>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    The requested clinical route does not exist or may have been moved.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleNavigate('home')}
                      className="px-5 py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      Back to Home
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('services')}
                      className="px-5 py-2.5 border border-[#CBDAD7] hover:border-[#0D9488] text-[#102A3A] rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      View Services
                    </button>
                  </div>
                </div>
              </div>
            )}
            </Suspense>
          </>
        )}
      </main>

      <Footer onNavigate={handleNavigate} services={services} />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {}}
      />

      {activeVideoAppt && (
        <Suspense fallback={null}>
          <TelehealthRoomModal
            appointment={activeVideoAppt}
            isOpen={!!activeVideoAppt}
            onClose={() => setActiveVideoAppt(null)}
            onSessionComplete={() => {}}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
