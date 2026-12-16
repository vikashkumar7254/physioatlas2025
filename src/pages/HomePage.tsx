import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  ArrowRight,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  Clock,
  ChevronDown,
  Star,
  Check,
  ChevronLeft,
  ChevronRight,
  Video,
  FileText,
  Award,
  Layers,
  Stethoscope,
} from 'lucide-react';
import { Service, Physiotherapist } from '../types/index.js';
import {
  CLINICAL_MEDIA,
  resolveClinicianPhoto,
  resolveServiceImage,
  getInitials,
} from '../utils/clinicalMedia.js';

interface HomePageProps {
  services: Service[];
  physiotherapists: Physiotherapist[];
  onNavigate: (tab: string, meta?: any) => void;
  onJoinCall?: (appt: any) => void;
}

interface HeroSlot {
  time: string;
  endTime: string;
  isAvailable: boolean;
}

function getNextWeekdayDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().split('T')[0];
}

function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, (m || 1) - 1, d || 1);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const HomePage: React.FC<HomePageProps> = ({
  services,
  physiotherapists,
  onNavigate,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedHeroDocId, setSelectedHeroDocId] = useState<string | null>(null);
  const [heroSlots, setHeroSlots] = useState<HeroSlot[]>([]);
  const [heroSlotsLoading, setHeroSlotsLoading] = useState<boolean>(false);
  const nextClinicDate = getNextWeekdayDate();

  // Horizontal carousel state & ref for Medical Specialties
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);

  const featuredDoctor =
    (selectedHeroDocId ? physiotherapists.find((p) => p.id === selectedHeroDocId) : null) ||
    (physiotherapists.length > 0 ? physiotherapists[0] : null);

  const doctorShortName = featuredDoctor
    ? featuredDoctor.name.split(',')[0].trim()
    : 'your clinician';

  // Fetch real clinician availability for the Hero Consultation Interface
  useEffect(() => {
    if (!featuredDoctor?.id) return;
    let mounted = true;
    setHeroSlotsLoading(true);

    fetch(`/api/physiotherapists/${featuredDoctor.id}/availability?date=${nextClinicDate}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted) return;
        setHeroSlotsLoading(false);
        if (data?.slots && Array.isArray(data.slots)) {
          setHeroSlots(data.slots.filter((s: HeroSlot) => s.isAvailable).slice(0, 4));
        } else {
          setHeroSlots([]);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setHeroSlotsLoading(false);
        setHeroSlots([]);
      });

    return () => {
      mounted = false;
    };
  }, [featuredDoctor?.id, nextClinicDate]);

  const checkCarouselScroll = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);

      const firstChild = carouselRef.current.children[0] as HTMLElement;
      const cardWidth = firstChild ? firstChild.offsetWidth + 20 : 340;
      const index = Math.round(scrollLeft / cardWidth);
      setActiveCardIndex(Math.min(Math.max(0, index), Math.max(0, services.length - 1)));
    }
  };

  useEffect(() => {
    checkCarouselScroll();
    window.addEventListener('resize', checkCarouselScroll);
    return () => window.removeEventListener('resize', checkCarouselScroll);
  }, [services]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollDistance = 376;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollDistance : scrollDistance,
        behavior: 'smooth',
      });
      setTimeout(checkCarouselScroll, 320);
    }
  };

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: 'How does an online physiotherapy consultation work without physical touch?',
      a: 'When video visits are enabled, your clinician may discuss your movement concerns and guide suitable visual movement checks. They can also explain whether an online consultation is appropriate for your needs.',
    },
    {
      q: 'What space or equipment do I need before my consultation?',
      a: 'For a video visit, use a supported device with a camera and a reliable internet connection. Your clinician can tell you if any additional space or preparation is needed for your appointment.',
    },
    {
      q: 'When is an in-person clinical visit or diagnostic imaging recommended?',
      a: 'Online appointments are not emergency care. If you need urgent help, contact local emergency or in-person medical services. Your clinician can discuss whether an online appointment is appropriate for your situation.',
    },
    {
      q: 'Can I reschedule or modify my appointment if my schedule changes?',
      a: 'You can review or cancel appointments from your Patient Dashboard. Contact the clinic if you need to change a time; any applicable cancellation terms should be confirmed with the clinic.',
    },
  ];

  const featuredDoctorPhoto = featuredDoctor ? resolveClinicianPhoto(featuredDoctor) : null;

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B3A]">
      {/* ================================================================= */}
      {/* 1. HERO SECTION — Bright Architectural Precision Healthcare       */}
      {/* ================================================================= */}
      <section className="relative overflow-hidden bg-[#F7FAF9] pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24 border-b border-[#E2ECEA]">
        {/* Restrained architectural ambient surface */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-32 right-0 w-[640px] h-[640px] bg-radial from-[#CCFBF1]/45 via-[#CCFBF1]/15 to-transparent rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[420px] h-[420px] bg-radial from-[#E2ECEA]/60 to-transparent rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* LEFT COLUMN: Editorial Headline, CTAs & Clinical Trust Metrics */}
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              {/* Restrained Healthcare Trust Eyebrow */}
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] tracking-wide">
                <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.85} />
                <span>Online physiotherapy</span>
                <span className="text-[#CBDAD7]">·</span>
                <span className="text-[#475569]">Care shaped around your goals</span>
              </div>

              {/* Display Headline */}
              <h1 className="text-[clamp(2.45rem,4.35vw,3.85rem)] font-extrabold text-[#102A3A] tracking-[-0.03em] leading-[1.06] font-['Plus_Jakarta_Sans'] text-balance">
                Move Better.
                <br />
                Live Stronger.
                <br />
                <span className="bg-gradient-to-r from-[#0D9488] via-[#0F766E] to-[#102A3A] bg-clip-text text-transparent">
                  Recover Smarter.
                </span>
              </h1>

              {/* Supporting Copy */}
              <p className="text-[15px] sm:text-base text-[#475569] leading-[1.7] max-w-xl">
                Explore the services and clinician profiles offered by your clinic, then request an
                appointment. The clinic confirms availability before your visit.
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('book', { physioId: featuredDoctor?.id })}
                  className="px-7 py-3.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl font-semibold text-sm shadow-[0_8px_24px_-8px_rgba(16,42,58,0.35)] transition-colors duration-200 flex items-center justify-center gap-2 group cursor-pointer whitespace-nowrap"
                >
                  <span>Book Your Consultation</span>
                  <ArrowRight
                    className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200"
                    strokeWidth={2}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="px-6 py-3.5 bg-white hover:bg-[#F0FDFA] text-[#102A3A] border border-[#CBDAD7] hover:border-[#0D9488] rounded-xl font-semibold text-sm transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Stethoscope className="w-4 h-4 text-[#0D9488]" strokeWidth={1.85} />
                  <span>Explore Specialties</span>
                </button>
              </div>

              {/* Three clear service expectations */}
              <div className="pt-6 border-t border-[#E2ECEA] grid grid-cols-3 gap-4 sm:gap-6 max-w-xl">
                <div>
                  <div className="text-sm sm:text-base font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-tight">
                    One-to-one
                  </div>
                  <div className="text-xs text-[#64748B] mt-1 leading-snug">
                    Time with your clinician
                  </div>
                </div>

                <div className="border-l border-[#E2ECEA] pl-4 sm:pl-6">
                  <div className="text-sm sm:text-base font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-tight">
                    Flexible
                  </div>
                  <div className="text-xs text-[#64748B] mt-1 leading-snug">
                    Join from your device
                  </div>
                </div>

                <div className="border-l border-[#E2ECEA] pl-4 sm:pl-6">
                  <div className="text-sm sm:text-base font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-tight">
                    Personal
                  </div>
                  <div className="text-xs text-[#64748B] mt-1 leading-snug">
                    Support for your goals
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Realistic Physiotherapy Consultation Product Interface */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-2xl border border-[#E2ECEA] shadow-[0_24px_64px_-24px_rgba(16,42,58,0.16)] overflow-hidden">
                {/* Top Clinical Session Visual Frame */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#102A3A]">
                  <img
                    src={CLINICAL_MEDIA.heroTelehealth}
                    alt="Physiotherapy consultation"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#102A3A]/90 via-[#102A3A]/20 to-transparent" />

                  {/* Restrained Top-Left Clinical Format Context */}
                  <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#102A3A]/75 backdrop-blur-md text-[11px] font-medium text-white/95 border border-white/10">
                      <Video className="w-3.5 h-3.5 text-[#CCFBF1]" strokeWidth={1.8} />
                      <span>Online physiotherapy</span>
                    </div>
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#102A3A]/75 backdrop-blur-md text-[11px] font-mono text-[#CCFBF1] border border-white/10">
                      <Calendar className="w-3 h-3" strokeWidth={1.8} />
                      <span>Video visit, if enabled</span>
                    </div>
                  </div>

                  {/* Active Physiotherapist Overlay Identity */}
                  {featuredDoctor && (
                    <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {featuredDoctorPhoto ? (
                          <img
                            src={featuredDoctorPhoto}
                            alt={featuredDoctor.name}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover object-top border border-white/30 shrink-0 shadow-sm"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#102A3A] border border-[#CCFBF1]/40 text-[#CCFBF1] font-bold text-sm font-['Plus_Jakarta_Sans'] flex items-center justify-center shrink-0">
                            {getInitials(featuredDoctor.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm sm:text-[15px] font-bold text-white font-['Plus_Jakarta_Sans'] truncate">
                            {featuredDoctor.name}
                          </div>
                          <div className="text-xs text-[#CCFBF1] truncate">
                            {featuredDoctor.title}
                          </div>
                        </div>
                      </div>

                      {featuredDoctor.rating > 0 && (
                        <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{featuredDoctor.rating}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Interactive Specialist Selector */}
                {physiotherapists.length > 1 && (
                  <div className="px-5 py-3.5 border-b border-[#E2ECEA] bg-[#F7FAF9]/70">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                        Select Specialist
                      </span>
                      <span className="text-[11px] text-[#0F766E] font-medium tabular-nums">
                        {physiotherapists.length} clinician profiles
                      </span>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                      {physiotherapists.map((doc) => {
                        const isSelected = featuredDoctor?.id === doc.id;
                        const docPhoto = resolveClinicianPhoto(doc);
                        const label = doc.name.split(',')[0].trim();
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => setSelectedHeroDocId(doc.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 shrink-0 flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#102A3A] text-white border-[#102A3A]'
                                : 'bg-white hover:bg-[#F0FDFA] text-[#172B3A] border-[#E2ECEA] hover:border-[#0D9488]/50'
                            }`}
                          >
                            {docPhoto ? (
                              <img
                                src={docPhoto}
                                alt={doc.name}
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 rounded-full object-cover object-top shrink-0"
                              />
                            ) : (
                              <span
                                className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-[#0D9488] text-white'
                                    : 'bg-[#102A3A] text-[#CCFBF1]'
                                }`}
                              >
                                {getInitials(doc.name)}
                              </span>
                            )}
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Consultation Availability & Rehabilitation Assessment Protocol */}
                <div className="p-5 space-y-4">
                  {/* Real-Time Availability Slots Preview */}
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#102A3A]">
                        <Clock className="w-3.5 h-3.5 text-[#0D9488]" strokeWidth={2} />
                        <span>Next Open Consultations</span>
                      </div>
                      <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
                        {formatReadableDate(nextClinicDate)}
                      </span>
                    </div>

                    {heroSlotsLoading ? (
                      <div className="grid grid-cols-4 gap-2">
                        {[0, 1, 2, 3].map((idx) => (
                          <div
                            key={idx}
                            className="h-9 rounded-lg bg-[#F7FAF9] border border-[#E2ECEA] animate-pulse"
                          />
                        ))}
                      </div>
                    ) : heroSlots.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {heroSlots.map((slot) => (
                          <button
                            key={slot.time}
                            type="button"
                            onClick={() => onNavigate('book', { physioId: featuredDoctor?.id })}
                            className="py-2 px-2.5 rounded-lg border border-[#E2ECEA] bg-[#F7FAF9] hover:bg-[#F0FDFA] hover:border-[#0D9488] text-xs font-semibold text-[#102A3A] hover:text-[#0F766E] transition-colors duration-150 tabular-nums text-center cursor-pointer"
                          >
                            {slot.time}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-[#64748B] py-2 px-3 rounded-lg bg-[#F7FAF9] border border-[#E2ECEA]">
                        {featuredDoctor
                          ? 'No appointment times are available to display. Contact the clinic to check availability.'
                          : 'Appointment availability will appear after the clinic publishes clinician profiles and schedules.'}
                      </div>
                    )}
                  </div>

                  {/* Appointment overview */}
                  <div className="pt-3 border-t border-[#E2ECEA] divide-y divide-[#F1F5F4]">
                    <div className="py-2 flex items-start gap-3">
                      <Activity
                        className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5"
                        strokeWidth={1.85}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#102A3A]">
                          Choose a clinic service
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                          Review the services and appointment details published by the clinic.
                        </p>
                      </div>
                    </div>

                    <div className="py-2 flex items-start gap-3">
                      <ShieldCheck
                        className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5"
                        strokeWidth={1.85}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#102A3A]">
                          Send an appointment request
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                          The clinic reviews your preferred time and confirms the appointment.
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 flex items-start gap-3">
                      <FileText
                        className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5"
                        strokeWidth={1.85}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#102A3A]">
                          Video visits, when enabled
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                          Ask the clinic whether video appointments are available for your visit.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Direct Specialist Booking CTA */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        services.length
                          ? onNavigate('book', { physioId: featuredDoctor?.id })
                          : onNavigate('services')
                      }
                      className="w-full py-3 px-4 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                    >
                      <Calendar className="w-4 h-4 text-[#CCFBF1]" strokeWidth={1.9} />
                      <span>{services.length ? `Book Consultation with ${doctorShortName}` : 'Explore services'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. MEDICAL SPECIALTIES — Smooth Horizontal Carousel               */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
              Clinic Services
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
              Services currently offered
            </h2>
            <p className="text-sm sm:text-[15px] text-[#64748B] mt-2.5 leading-relaxed">
              Review the service details published by the clinic, including appointment length and
              suitability information.
            </p>
          </div>

          {/* Desktop-Only Left / Right Navigation Arrows (Strictly Hidden on Mobile) */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll specialties left"
              className="w-10 h-10 rounded-xl border border-[#CBDAD7] bg-white hover:bg-[#F0FDFA] hover:border-[#0D9488] text-[#102A3A] disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              disabled={!canScrollRight}
              aria-label="Scroll specialties right"
              className="w-10 h-10 rounded-xl border border-[#CBDAD7] bg-white hover:bg-[#F0FDFA] hover:border-[#0D9488] text-[#102A3A] disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Horizontal Left-to-Right Scroll Track */}
        <div
          ref={carouselRef}
          onScroll={checkCarouselScroll}
          className="flex gap-5 overflow-x-auto touch-pan-x overscroll-x-contain scroll-smooth pb-3 pt-1 scrollbar-none snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {services.length === 0 ? (
            <div className="w-full rounded-2xl border border-[#E2ECEA] bg-white p-8 text-center">
              <h3 className="text-base font-bold text-[#102A3A]">Services are being prepared</h3>
              <p className="mt-2 text-sm text-[#64748B]">
                The clinic has not published bookable services yet. Email{' '}
                <a className="font-semibold text-[#0F766E] underline" href="mailto:physioatlas2025@gmail.com">
                  physioatlas2025@gmail.com
                </a>{' '}
                for information.
              </p>
            </div>
          ) : services.map((service) => {
            const cardImg = resolveServiceImage(service);

            return (
              <article
                key={service.id}
                className="w-[82vw] max-w-[348px] sm:w-[356px] shrink-0 snap-start bg-white rounded-2xl border border-[#E2ECEA] hover:border-[#0D9488]/60 hover:shadow-[0_14px_36px_-18px_rgba(16,42,58,0.18)] transition-all duration-200 flex flex-col justify-between overflow-hidden group"
              >
                <div>
                  {/* Clean Editorial Clinical Photography */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#102A3A]">
                    <img
                      src={cardImg}
                      alt={service.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>

                  <div className="p-5 sm:p-6">
                    {/* Unboxed Metadata Line (Zero Pill Clutter) */}
                    <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-[#0F766E] mb-2">
                      <span className="uppercase">{service.category}</span>
                      <span className="text-[#64748B] font-medium tabular-nums flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#0D9488]" strokeWidth={2} />
                        {service.durationMinutes} min
                      </span>
                    </div>

                    <h3 className="text-[17px] font-bold text-[#102A3A] group-hover:text-[#0D9488] transition-colors font-['Plus_Jakarta_Sans'] leading-snug mb-2">
                      {service.name}
                    </h3>

                    <p className="text-[13px] text-[#64748B] leading-relaxed mb-4 line-clamp-2">
                      {service.shortDescription}
                    </p>

                    <ul className="space-y-1.5 text-xs text-[#475569]">
                      {service.whoMayBenefit.slice(0, 2).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check
                            className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5"
                            strokeWidth={2.2}
                          />
                          <span className="line-clamp-1">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Hairline Card Footer (No Price/Amount) */}
                <div className="px-5 sm:px-6 py-4 border-t border-[#E2ECEA] flex items-center justify-between bg-[#F7FAF9]/50">
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', service.slug)}
                    className="text-xs font-semibold text-[#475569] hover:text-[#102A3A] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>Clinical Details</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('book', { serviceId: service.id })}
                    className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white text-xs font-semibold rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Book Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Mobile Swipe Dot Indicators (Strictly Mobile Only) */}
        <div className="flex md:hidden items-center justify-center gap-1.5 mt-4">
          {services.map((service, idx) => (
            <button
              key={service.id}
              type="button"
              onClick={() => {
                if (carouselRef.current) {
                  const card = carouselRef.current.children[idx] as HTMLElement;
                  card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                }
              }}
              aria-label={`View specialty ${idx + 1}`}
              className={`h-1.5 transition-all rounded-full ${
                activeCardIndex === idx ? 'w-6 bg-[#0D9488]' : 'w-1.5 bg-[#CBDAD7]'
              }`}
            />
          ))}
        </div>

        {/* Carousel Directory Footer */}
        <div className="mt-7 pt-5 border-t border-[#E2ECEA] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#64748B]">
            <span className="md:hidden">
              Browse{' '}
              <strong className="text-[#102A3A] font-semibold">{services.length}</strong> clinical
              service listings
            </span>
            <span className="hidden md:inline">
              View{' '}
              <strong className="text-[#102A3A] font-semibold">{services.length}</strong>{' '}
              service listings
            </span>
          </p>

          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#102A3A] transition-colors cursor-pointer"
          >
            <span>View Full Specialties Directory</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. MEET OUR PHYSIOTHERAPISTS — Pure White Editorial Band          */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 bg-white border-y border-[#E2ECEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
                Care Team
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
                Meet Our Physiotherapists
              </h2>
              <p className="text-sm sm:text-[15px] text-[#64748B] mt-2.5 leading-relaxed">
                Review the available profiles and choose a clinician whose experience aligns with
                the care you are seeking.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A3A] hover:text-[#0D9488] transition-colors cursor-pointer shrink-0"
            >
              <span>About the care process</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>

          {physiotherapists.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBDAD7] bg-white p-8 text-center">
              <h3 className="text-base font-bold text-[#102A3A]">Care team profiles are being set up</h3>
              <p className="mt-2 text-sm text-[#64748B]">Please contact the clinic for current availability.</p>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="mt-4 rounded-xl bg-[#102A3A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D9488] cursor-pointer"
              >
                Contact the clinic
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {physiotherapists.map((physio) => {
              const photo = resolveClinicianPhoto(physio);
              const shortName = physio.name.split(',')[0].trim();

              return (
                <div
                  key={physio.id}
                  className="bg-[#F7FAF9] rounded-2xl border border-[#E2ECEA] hover:border-[#0D9488]/60 transition-colors duration-200 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Editorial Portrait or Intentional Architectural Monogram Surface */}
                    <div className="relative h-64 w-full overflow-hidden bg-[#102A3A]">
                      {photo ? (
                        <img
                          src={photo}
                          alt={physio.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#102A3A] via-[#153548] to-[#0D3C44] flex flex-col items-center justify-center p-6 text-center relative">
                          <div className="w-20 h-20 rounded-2xl bg-white/10 border border-[#CCFBF1]/30 flex items-center justify-center text-2xl font-extrabold text-[#CCFBF1] font-['Plus_Jakarta_Sans'] tracking-tight">
                            {getInitials(physio.name)}
                          </div>
                          <div className="mt-3 text-xs font-medium text-white/90">
                            {physio.title}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-6 bg-white">
                      <div className="text-xs font-semibold text-[#0D9488] mb-1">
                        {physio.title}
                      </div>
                      <h3 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] leading-snug">
                        {physio.name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#64748B] mt-1.5 mb-3.5 tabular-nums">
                        {physio.experienceYears > 0 && (
                          <span>{physio.experienceYears}+ years of experience</span>
                        )}
                        {physio.experienceYears > 0 && physio.rating > 0 && <span>·</span>}
                        {physio.rating > 0 && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#102A3A]">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {physio.rating}
                          </span>
                        )}
                      </div>

                      <p className="text-[13px] text-[#475569] leading-relaxed mb-4 line-clamp-3">
                        {physio.bio}
                      </p>

                      {/* Unboxed Clinical Focus Line (Zero Pill Clutter) */}
                      <div className="pt-3.5 border-t border-[#E2ECEA]">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B] mb-1">
                          Clinical Focus
                        </div>
                        <p className="text-xs text-[#172B3A] leading-relaxed">
                          {physio.specialties.join(' · ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-[#F7FAF9] border-t border-[#E2ECEA]">
                    <button
                      type="button"
                      onClick={() => onNavigate('book', { physioId: physio.id })}
                      className="w-full py-2.5 px-4 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#CCFBF1]" strokeWidth={1.9} />
                      <span>Book with {shortName}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. HOW IT WORKS — Clean Architectural 3-Step Pathway              */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 bg-[#F7FAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
              How It Works
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
              Structured Care in Three Clear Steps
            </h2>
            <p className="text-sm sm:text-[15px] text-[#64748B] mt-2.5 leading-relaxed">
              Designed to get you from discomfort to an actionable, clinician-guided recovery plan
              without delays or clinic commuting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            <div className="pt-6 border-t-2 border-[#102A3A]">
              <div className="text-xs font-mono font-semibold text-[#0D9488] mb-3 tabular-nums">
                STEP 01
              </div>
              <h3 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2.5">
                Select Specialist & Open Time
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Choose the physiotherapist aligned with your symptoms, pick an open weekday time
                slot, and submit your booking details in under a minute—no advance card required.
              </p>
            </div>

            <div className="pt-6 border-t-2 border-[#0D9488]">
              <div className="text-xs font-mono font-semibold text-[#0D9488] mb-3 tabular-nums">
                STEP 02
              </div>
              <h3 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2.5">
                1-on-1 Guided Movement Exam
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Join your video room directly from your browser when the clinic has configured the
                video service. Your clinician conducts
                active range-of-motion tests, joint screening, and real-environment posture review.
              </p>
            </div>

            <div className="pt-6 border-t-2 border-[#CBDAD7]">
              <div className="text-xs font-mono font-semibold text-[#0D9488] mb-3 tabular-nums">
                STEP 03
              </div>
              <h3 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2.5">
                Prescribed Home Recovery Plan
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Receive your tailored Home Exercise Program (HEP) with clear sets, load guidance,
                symptom pacing milestones, and scheduled follow-ups inside your Patient Dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. WHY CHOOSE PHYSIOATLAS — Asymmetric Editorial Split            */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 bg-white border-y border-[#E2ECEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Left: Editorial Clinical Photography Pair */}
            <div className="lg:col-span-5 space-y-4">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2ECEA] bg-[#102A3A]">
                <img
                  src={CLINICAL_MEDIA.spineOrtho}
                  alt="Guided spine and shoulder resistance rehabilitation session"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E2ECEA] bg-[#102A3A]">
                  <img
                    src={CLINICAL_MEDIA.sportsMobility}
                    alt="Lower extremity knee stability and balance screening"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="rounded-xl border border-[#E2ECEA] bg-[#F7FAF9] p-4 flex flex-col justify-between">
                  <Award className="w-5 h-5 text-[#0D9488]" strokeWidth={1.85} />
                  <div>
                    <div className="text-xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tabular-nums">
                      Care, clearly
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-1 leading-snug">
                      Review service and clinician details before requesting an appointment.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Clinical Differentiators */}
            <div className="lg:col-span-7">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
                Why Choose PhysioAtlas
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15] mb-4">
                A simpler way to connect with physiotherapy care
              </h2>
              <p className="text-sm sm:text-[15px] text-[#64748B] leading-relaxed mb-8 max-w-2xl">
                Review the services and clinician profiles your clinic provides, then request an
                appointment online. The clinic confirms the appointment details with you.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                <div className="pt-4 border-t border-[#E2ECEA]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={2} />
                    <span>Clear service details</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                    Read the clinic's service information before deciding whether to send an
                    appointment request.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2ECEA]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-1.5">
                    <Layers className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={2} />
                    <span>Online appointments</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                    When video is enabled, join your confirmed visit through the appointment page.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2ECEA]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-1.5">
                    <Activity className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={2} />
                    <span>Clinician-led conversation</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                    Use your appointment to discuss your movement concerns and ask about possible
                    next steps with your clinician.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2ECEA]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={2} />
                    <span>Appointment details in one place</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                    Review the clinician and service details associated with your appointment in
                    your account.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. PREPARING FOR A SESSION — Practical, patient-first guidance */}
      <section className="py-18 sm:py-22 bg-[#F7FAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
                Your First Visit
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
                Know what to expect, before you book
              </h2>
              <p className="text-sm sm:text-[15px] text-[#64748B] mt-3 leading-relaxed">
                A simple, supported start helps you feel prepared and keeps the conversation focused on your goals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#102A3A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0D9488] cursor-pointer"
            >
              Book a consultation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { step: '01', title: 'Tell us what you need', text: 'Choose a service, share your availability, and add any context you want your clinician to know.' },
              { step: '02', title: 'Get comfortable', text: 'Join from a quiet space with a stable internet connection and enough room to move safely.' },
              { step: '03', title: 'Agree on next steps', text: 'Discuss your concerns with the clinician and decide together whether online care is appropriate.' },
            ].map((item) => (
              <article key={item.step} className="rounded-2xl border border-[#E2ECEA] bg-white p-6 sm:p-7">
                <span className="text-xs font-mono font-semibold tracking-wider text-[#0D9488]">{item.step}</span>
                <h3 className="mt-4 text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      {/* ================================================================= */}
      {/* 7. ONLINE CONSULTATION PROCESS — Strategic Midnight Navy Band     */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 bg-[#102A3A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#CCFBF1] mb-2.5">
                  Online Consultation Process
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-white font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
                  Inside a PhysioAtlas Telehealth Session
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-300 mt-3 leading-relaxed">
                  Every detail of our virtual consultation room is engineered for clinical clarity,
                  patient privacy, and effortless browser access—no software installs required.
                </p>
              </div>

              <div className="divide-y divide-white/10 border-t border-white/10">
                <div className="py-4 flex items-start gap-4">
                  <span className="text-xs font-mono font-semibold text-[#CCFBF1] pt-0.5 tabular-nums">
                    01
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-['Plus_Jakarta_Sans']">
                      Join Your Video Appointment
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-300 mt-1 leading-relaxed">
                      When video meetings are configured, patients and their assigned clinician
                      can join from the appointment dashboard using their authenticated accounts.
                    </p>
                  </div>
                </div>

                <div className="py-4 flex items-start gap-4">
                  <span className="text-xs font-mono font-semibold text-[#CCFBF1] pt-0.5 tabular-nums">
                    02
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-['Plus_Jakarta_Sans']">
                      Guided Camera Framing & Functional Screen
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-300 mt-1 leading-relaxed">
                      Your physiotherapist directs camera positioning to assess posture, joint range
                      of motion, gait mechanics, and symptom-reproducing patterns.
                    </p>
                  </div>
                </div>

                <div className="py-4 flex items-start gap-4">
                  <span className="text-xs font-mono font-semibold text-[#CCFBF1] pt-0.5 tabular-nums">
                    03
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-['Plus_Jakarta_Sans']">
                      Live Corrective Technique Coaching
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-300 mt-1 leading-relaxed">
                      Practice each therapeutic drill live with immediate visual feedback on tempo,
                      alignment, and safe loading thresholds.
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-start gap-4">
                  <span className="text-xs font-mono font-semibold text-[#CCFBF1] pt-0.5 tabular-nums">
                    04
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white font-['Plus_Jakarta_Sans']">
                      Instant Digital Recovery Plan & Notes
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-300 mt-1 leading-relaxed">
                      Access your structured Home Exercise Program, session clinical summary, and
                      next milestone recommendations right after your visit.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-white/12 bg-[#0B1F2C] shadow-[0_24px_64px_-20px_rgba(0,0,0,0.45)]">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={CLINICAL_MEDIA.heroTelehealth}
                    alt="Physiotherapist demonstrating guided rehabilitation posture during an online session"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 grid grid-cols-3 gap-4 border-t border-white/10">
                  <div>
                    <div className="text-base sm:text-lg font-bold text-white font-['Plus_Jakarta_Sans'] tabular-nums">
                      30–45 min
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Dedicated 1-on-1 time</div>
                  </div>
                  <div className="border-l border-white/10 pl-4">
                    <div className="text-base sm:text-lg font-bold text-white font-['Plus_Jakarta_Sans']">
                      Browser Native
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">No app install needed</div>
                  </div>
                  <div className="border-l border-white/10 pl-4">
                    <div className="text-base sm:text-lg font-bold text-[#CCFBF1] font-['Plus_Jakarta_Sans']">
                      Authenticated Access
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Appointment participants only</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 8. FREQUENTLY ASKED QUESTIONS — Minimalist Editorial Accordion    */}
      {/* ================================================================= */}
      <section className="py-18 sm:py-22 bg-white border-b border-[#E2ECEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            <div className="lg:col-span-4">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
                Patient Guidance
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-[#64748B] mt-3 leading-relaxed">
                Straightforward answers about telehealth examinations, session preparation, and
                clinical safety triage.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="text-xs font-semibold text-[#0F766E] hover:text-[#102A3A] transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Browse Full Help Center</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="text-xs font-semibold text-[#475569] hover:text-[#102A3A] transition-colors cursor-pointer"
                >
                  Contact Clinic
                </button>
              </div>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#E2ECEA] border-t border-b border-[#E2ECEA]">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      aria-expanded={isOpen}
                      className="w-full text-left py-5 flex items-center justify-between gap-4 text-[15px] font-bold text-[#102A3A] hover:text-[#0D9488] transition-colors cursor-pointer font-['Plus_Jakarta_Sans']"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#0D9488]' : 'text-[#64748B]'
                        }`}
                        strokeWidth={2}
                      />
                    </button>

                    {isOpen && (
                      <div className="pb-5 pr-8 text-sm text-[#475569] leading-[1.7]">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 9. PREMIUM CALL-TO-ACTION BANNER                                  */}
      {/* ================================================================= */}
      <section className="py-16 sm:py-20 bg-[#F7FAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-[#102A3A] px-6 py-12 sm:px-12 sm:py-16 text-center">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[260px] bg-radial from-[#0D9488]/25 to-transparent rounded-full blur-3xl" />
            </div>

            <div className="relative z-10 max-w-2xl mx-auto space-y-5">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#CCFBF1]">
                Start Your Recovery
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.12] text-balance">
                Ready to Move Without Limitation?
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                Schedule an online physiotherapy consultation and discuss a practical care plan
                with a clinician.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="w-full sm:w-auto px-7 py-3.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl font-semibold text-sm transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#CCFBF1]" strokeWidth={1.9} />
                  <span>Book Your Consultation</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="w-full sm:w-auto px-6 py-3.5 bg-white/8 hover:bg-white/14 text-white border border-white/15 rounded-xl font-semibold text-sm transition-colors duration-200 cursor-pointer"
                >
                  Explore Specialties
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
