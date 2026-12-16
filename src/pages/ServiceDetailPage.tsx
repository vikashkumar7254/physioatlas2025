import React from 'react';
import {
  ArrowLeft,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ShieldAlert,
  Calendar,
  Video,
  FileText,
} from 'lucide-react';
import { Service } from '../types/index.js';
import { resolveServiceImage } from '../utils/clinicalMedia.js';

interface ServiceDetailPageProps {
  slug: string;
  services: Service[];
  onNavigate: (tab: string, meta?: any) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  slug,
  services,
  onNavigate,
}) => {
  const service = services.find((s) => s.slug === slug) || services[0];

  if (!service) {
    return (
      <div className="min-h-screen bg-[#F7FAF9] flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-base text-[#64748B]">Specialty not found.</p>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="mt-4 px-5 py-2.5 bg-[#102A3A] text-white rounded-xl text-sm font-semibold cursor-pointer"
          >
            Back to Specialties
          </button>
        </div>
      </div>
    );
  }

  const heroImg = resolveServiceImage(service);

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => onNavigate('services')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E] hover:text-[#102A3A] transition-colors mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Specialties
        </button>

        {/* Hero Card */}
        <div className="bg-white rounded-2xl border border-[#E2ECEA] overflow-hidden mb-8">
          <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-[#102A3A]">
            <img
              src={heroImg}
              alt={service.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#102A3A] via-[#102A3A]/55 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-8 sm:right-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#CCFBF1] mb-2">
                <span className="uppercase tracking-[0.1em] font-semibold">{service.category}</span>
                <span className="text-white/40">·</span>
                <span className="inline-flex items-center gap-1 text-white/90 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#CCFBF1]" />
                  {service.durationMinutes} min session
                </span>
                <span className="text-white/40">·</span>
                <span className="inline-flex items-center gap-1 text-white/90">
                  <Video className="w-3.5 h-3.5 text-[#CCFBF1]" />
                  Video visit when enabled
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white font-['Plus_Jakarta_Sans'] tracking-[-0.02em]">
                {service.name}
              </h1>
            </div>
          </div>

          <div className="p-6 sm:p-9">
            <p className="text-[15px] text-[#475569] leading-[1.7] max-w-3xl mb-8">
              {service.fullDescription}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#E2ECEA]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] flex items-center justify-center text-[#0D9488] shrink-0">
                  <ShieldCheck className="w-5 h-5" strokeWidth={1.9} />
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B] font-semibold uppercase tracking-[0.06em]">
                    Clinical Access
                  </div>
                  <div className="text-sm font-bold text-[#102A3A]">
                    Appointment request · Clinic confirmation required
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('book', { serviceId: service.id })}
                className="px-7 py-3 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#CCFBF1]" />
                <span>Book This Consultation</span>
              </button>
            </div>
          </div>
        </div>

        {/* Two-column Clinical Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 mb-8">
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-5 text-[#102A3A] font-bold text-base font-['Plus_Jakarta_Sans']">
              <CheckCircle2 className="w-5 h-5 text-[#0D9488]" strokeWidth={1.9} />
              <h3>Who May Benefit</h3>
            </div>
            <ul className="space-y-3 text-sm text-[#475569]">
              {service.whoMayBenefit.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#0D9488] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-5 text-[#102A3A] font-bold text-base font-['Plus_Jakarta_Sans']">
              <FileText className="w-5 h-5 text-[#0D9488]" strokeWidth={1.9} />
              <h3>What the Consultation Involves</h3>
            </div>
            <ul className="space-y-3 text-sm text-[#475569]">
              {service.consultationInvolves.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#102A3A] mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Safety & Clinical Triage Notice */}
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200/80 p-6 flex items-start gap-4 mb-8">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.9} />
          <div className="text-xs sm:text-sm text-amber-950 space-y-1">
            <h4 className="font-bold text-amber-900 font-['Plus_Jakarta_Sans']">
              Clinical Safety Advisory
            </h4>
            <p className="leading-relaxed">{service.safetyNotice}</p>
            <p className="text-xs text-amber-900/80 pt-1">
              If your physical therapist determines online rehabilitation is contraindicated for
              your presentation, you will receive an immediate referral for local in-person
              evaluation or imaging.
            </p>
          </div>
        </div>

        {/* Session Preparation */}
        <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 sm:p-8">
          <h3 className="text-base font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-5 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0D9488]" strokeWidth={1.9} />
            <span>How to Prepare for Your Video Session</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs sm:text-[13px] text-[#475569]">
            <div className="pt-3 border-t border-[#E2ECEA]">
              <div className="font-bold text-[#102A3A] mb-1.5 font-['Plus_Jakarta_Sans']">
                01. Device & Camera
              </div>
              <p className="leading-relaxed">
                Position your laptop, tablet, or phone 6–8 feet away so your clinician can evaluate
                full-body mechanics and joint angles.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E2ECEA]">
              <div className="font-bold text-[#102A3A] mb-1.5 font-['Plus_Jakarta_Sans']">
                02. Attire
              </div>
              <p className="leading-relaxed">
                Wear comfortable athletic clothing allowing clear visibility of the target joint
                (shorts for lower limbs, tank or fitted top for shoulder/neck).
              </p>
            </div>
            <div className="pt-3 border-t border-[#E2ECEA]">
              <div className="font-bold text-[#102A3A] mb-1.5 font-['Plus_Jakarta_Sans']">
                03. Clear Space
              </div>
              <p className="leading-relaxed">
                Ensure roughly 6x6 feet of unobstructed floor space for active range-of-motion,
                squat, or balance screenings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
