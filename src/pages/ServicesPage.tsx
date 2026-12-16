import React, { useState, useMemo } from 'react';
import {
  Search,
  Clock,
  ArrowRight,
  X,
  Calendar,
  ShieldCheck,
  Activity,
  FileText,
  TrendingUp,
  Stethoscope,
  SlidersHorizontal,
} from 'lucide-react';
import { Service } from '../types/index.js';
import { CLINICAL_MEDIA, resolveServiceImage } from '../utils/clinicalMedia.js';

interface ServicesPageProps {
  services: Service[];
  onNavigate: (tab: string, meta?: any) => void;
}

const TREATMENT_JOURNEY = [
  {
    step: '01',
    title: 'Share your goals',
    description:
      'Provide context about your movement concerns and what you would like to discuss.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Meet remotely',
    description:
      'If a video appointment is available, discuss your concerns with the clinician you selected.',
    icon: Stethoscope,
  },
  {
    step: '03',
    title: 'Discuss next steps',
    description:
      'The clinician can discuss options appropriate to your needs and whether another service is required.',
    icon: Activity,
  },
  {
    step: '04',
    title: 'Follow up as needed',
    description:
      'Contact the clinic if you need help with follow-up appointments or account questions.',
    icon: TrendingUp,
  },
];

export const ServicesPage: React.FC<ServicesPageProps> = ({ services, onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const filterCategories = useMemo(() => {
    return ['All', ...Array.from(new Set(services.map((service) => service.category).filter(Boolean)))];
  }, [services]);
  const durationRange = services.length
    ? `${Math.min(...services.map((service) => service.durationMinutes))}–${Math.max(...services.map((service) => service.durationMinutes))} min`
    : 'Set by clinic';

  const filteredServices = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    return services.filter((service) => {
      const matchesCategory = selectedCategory === 'All' || service.category === selectedCategory;
      const matchesSearch =
        term === '' ||
        service.name.toLowerCase().includes(term) ||
        service.category.toLowerCase().includes(term) ||
        service.shortDescription.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [services, searchTerm, selectedCategory]);

  const scrollToSpecialties = () => {
    const el = document.getElementById('treatment-specialties');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B3A]">
      {/* ================================================================= */}
      {/* 1. EDITORIAL HERO SECTION — Asymmetric Clinical Photography       */}
      {/* ================================================================= */}
      <section className="bg-white border-b border-[#E2ECEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left: Editorial Copy & Action */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8 animate-fade-up">
              <div className="space-y-5">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488]">
                  Clinic Services
                </div>

                <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold text-[#102A3A] tracking-[-0.03em] leading-[1.08] font-['Plus_Jakarta_Sans'] text-balance">
                  Explore the services currently offered by the clinic.
                </h1>

                <p className="text-[15px] sm:text-base text-[#475569] leading-[1.7] max-w-xl">
                  Service details, appointment length, and availability are managed by the clinic.
                  Confirm clinician credentials and suitability before booking.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('book')}
                    className="px-6 py-3 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-sm font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Calendar className="w-4 h-4 text-[#CCFBF1]" strokeWidth={1.9} />
                    <span>Book Your Consultation</span>
                  </button>

                  <button
                    type="button"
                    onClick={scrollToSpecialties}
                    className="px-5 py-3 bg-[#F7FAF9] hover:bg-[#F0FDFA] text-[#102A3A] border border-[#CBDAD7] hover:border-[#0D9488] rounded-xl text-sm font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>Browse Specialties</span>
                    <ArrowRight className="w-4 h-4 text-[#0D9488]" strokeWidth={1.9} />
                  </button>
                </div>
              </div>

              {/* Clean Editorial Metadata Strip (Zero Pills) */}
              <div className="pt-6 border-t border-[#E2ECEA] grid grid-cols-3 gap-4">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tabular-nums">
                    {services.length}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">Published services</div>
                </div>
                <div className="border-l border-[#E2ECEA] pl-4">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tabular-nums">
                    {durationRange}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">Appointment length</div>
                </div>
                <div className="border-l border-[#E2ECEA] pl-4">
                  <div className="text-xl sm:text-2xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                    Clinic
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">Sets service details</div>
                </div>
              </div>
            </div>

            {/* Right: Editorial Physiotherapy Photograph */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#E2ECEA] bg-[#102A3A]">
                <img
                  src={CLINICAL_MEDIA.servicesHero}
                  alt="                  Physiotherapy consultation"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#102A3A]/75 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/95">
                  <span className="font-medium">
                    Physiotherapy care
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. Clinic-published services                                      */}
      {/* ================================================================= */}
      <section
        id="treatment-specialties"
        className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        {/* Header + Compact Functional Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2">
              Clinic Catalog
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
              Services and appointments
            </h2>
            <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
              Review the service information provided by the clinic. Contact the clinic if you need
              help deciding whether to request an appointment.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by specialty or symptom..."
              aria-label="Filter specialties"
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 outline-none bg-white text-[#172B3A] placeholder-[#94A3B8] transition"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear filter"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#102A3A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clean Interactive Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 scrollbar-none border-b border-[#E2ECEA]">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#64748B] shrink-0 mr-1" />
          {filterCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#102A3A] text-white'
                    : 'text-[#475569] hover:text-[#102A3A] hover:bg-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredServices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-12 text-center max-w-md mx-auto">
            <h3 className="text-base font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
              {services.length === 0 ? 'Services are being prepared' : 'No matching services'}
            </h3>
            <p className="text-xs text-[#64748B] mt-1.5 mb-5">
              {services.length === 0
                ? 'The clinic has not published bookable services yet. Please contact the clinic for information.'
                : `No services match “${searchTerm}”.`}
            </p>
            {services.length === 0 ? (
              <a href="mailto:physioatlas2025@gmail.com" className="text-xs font-semibold text-[#0F766E] underline">
                Email the clinic
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="bg-white rounded-2xl border border-[#E2ECEA] hover:border-[#0D9488]/60 hover:shadow-[0_14px_34px_-18px_rgba(16,42,58,0.16)] transition-all duration-200 overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* 4:3 Clean Clinical Photograph */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#102A3A]">
                    <img
                      src={resolveServiceImage(service)}
                      alt={service.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>

                  {/* Compact Refined Card Content */}
                  <div className="p-6">
                    <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide mb-2">
                      <span className="text-[#0D9488] uppercase">{service.category}</span>
                      <span className="text-[#64748B] font-medium tabular-nums inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#0D9488]" strokeWidth={2} />
                        {service.durationMinutes} min
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#102A3A] group-hover:text-[#0D9488] transition-colors duration-150 font-['Plus_Jakarta_Sans'] leading-snug mb-2">
                      {service.name}
                    </h3>

                    <p className="text-[13px] text-[#475569] leading-[1.65] line-clamp-3">
                      {service.shortDescription}
                    </p>
                  </div>
                </div>

                {/* Minimal Hairline Action Footer */}
                <div className="px-6 py-4 border-t border-[#E2ECEA] flex items-center justify-between bg-[#F7FAF9]/50">
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', service.slug)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102A3A] hover:text-[#0D9488] transition-colors duration-150 group/link cursor-pointer"
                  >
                    <span>Learn More</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#0D9488] group-hover/link:translate-x-0.5 transition-transform duration-150"
                      strokeWidth={2}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('book', { serviceId: service.id })}
                    className="text-xs font-semibold text-[#0F766E] hover:text-[#102A3A] transition-colors cursor-pointer"
                  >
                    Book Session
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

      </section>

      {/* ================================================================= */}
      {/* 3. FOUR-STEP TREATMENT JOURNEY — Clean Architectural Timeline     */}
      {/* ================================================================= */}
      <section className="py-16 sm:py-20 bg-white border-y border-[#E2ECEA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2">
              Before and during a visit
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.15]">
              What to expect
            </h2>
            <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
              Appointment content and next steps depend on your needs and the clinician’s assessment.
            </p>
          </div>

          <div className="relative">
            {/* Subtle connecting horizontal rule on large screens */}
            <div
              className="hidden lg:block absolute top-5 left-0 right-0 h-px bg-[#E2ECEA]"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {TREATMENT_JOURNEY.map((item) => {
                const StepIcon = item.icon;
                return (
                  <div key={item.step} className="relative">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="relative z-10 w-10 h-10 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center shrink-0">
                        <StepIcon className="w-4 h-4" strokeWidth={1.9} />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#64748B] tabular-nums bg-white pr-2 relative z-10">
                        STEP {item.step}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-[#475569] leading-[1.65]">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. PREMIUM CONSULTATION CTA                                       */}
      {/* ================================================================= */}
      <section className="py-16 sm:py-20 bg-[#F7FAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#102A3A] rounded-2xl p-8 sm:p-12 lg:p-14 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#CCFBF1]">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.9} />
                <span>Direct Clinical Access</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-['Plus_Jakarta_Sans'] tracking-[-0.02em] leading-[1.15] text-balance">
                Unsure Which Specialty Fits Your Symptoms?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Review the clinician profile and confirm credentials with the clinic before booking.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="w-full px-6 py-3.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-sm font-semibold transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#CCFBF1]" strokeWidth={1.9} />
                <span>Book Consultation</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="w-full px-6 py-3 bg-white/8 hover:bg-white/14 text-white border border-white/15 rounded-xl text-sm font-semibold transition-colors duration-200 cursor-pointer"
              >
                Ask a Care Coordinator
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
