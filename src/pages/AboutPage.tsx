import React from 'react';
import {
  ShieldCheck,
  Award,
  Heart,
  CheckCircle2,
  Activity,
  Calendar,
} from 'lucide-react';
import { Physiotherapist } from '../types/index.js';
import {
  CLINICAL_MEDIA,
  resolveClinicianPhoto,
  getInitials,
} from '../utils/clinicalMedia.js';

interface AboutPageProps {
  physiotherapists: Physiotherapist[];
  onNavigate: (tab: string, meta?: any) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ physiotherapists, onNavigate }) => {
  return (
    <div className="min-h-screen bg-[#F7FAF9] py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Mission Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-3">
            About PhysioAtlas
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.025em] leading-[1.12] text-balance">
            A clearer way to connect with physiotherapy care
          </h1>
          <p className="text-sm sm:text-base text-[#475569] mt-4 leading-[1.7]">
            PhysioAtlas helps people find and schedule online physiotherapy consultations through
            one clear, accessible experience.
          </p>
        </div>

        {/* 3 Core Clinical Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 mb-16">
          <div className="bg-white p-8 rounded-2xl border border-[#E2ECEA]">
            <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mb-5">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
              Thoughtful Care
            </h3>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              Share your goals and concerns directly with a clinician, who can help determine
              whether an online consultation is appropriate for you.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-[#E2ECEA]">
            <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mb-5">
              <Award className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
              Clinician Profiles
            </h3>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              Browse the profiles configured by the clinic, including experience, areas of focus,
              and education where provided.
            </p>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-[#E2ECEA]">
            <div className="w-11 h-11 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mb-5">
              <Heart className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
              Support for Your Goals
            </h3>
            <p className="text-[13px] text-[#475569] leading-relaxed">
              Your clinician can discuss practical next steps and self-management options that fit
              your appointment and goals.
            </p>
          </div>
        </div>

        {/* Telehealth Methodology Split */}
        <div className="bg-white rounded-2xl border border-[#E2ECEA] p-8 sm:p-12 mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2.5">
                Our Telehealth Methodology
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.02em] mb-4">
                When Online Physiotherapy May Help
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed mb-5">
                Video consultations can support movement discussions and exercise guidance, but
                they are not right for every condition. Your clinician may recommend an in-person
                assessment or urgent local care when needed.
              </p>
              <div className="space-y-2.5 text-sm text-[#102A3A]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" strokeWidth={2} />
                  <span>Visual discussion of movement, when appropriate for the appointment.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" strokeWidth={2} />
                  <span>Discussion of your day-to-day movement or work setup, if relevant.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" strokeWidth={2} />
                  <span>Exercise demonstrations may be discussed when suitable for your needs.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-1" strokeWidth={2} />
                  <span>Your clinician may recommend an in-person assessment or other care.</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[#E2ECEA] bg-[#102A3A]">
                <img
                  src={CLINICAL_MEDIA.spineOrtho}
                  alt="Evidence-based physiotherapy exercise instruction"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="bg-[#F7FAF9] rounded-xl p-5 border border-[#E2ECEA]">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#102A3A] text-[#CCFBF1] flex items-center justify-center shrink-0">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      Quality Assurance Governance
                    </h4>
                    <p className="text-[11px] text-[#64748B]">
                      Access controlled by account role
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  The application limits patient and clinical-note views by role. Clinics must still
                  configure and review their own privacy, security, and regulatory practices before
                  using real health information.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Clinician Profiles */}
        <div className="mb-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2">
              Meet the Care Team
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.02em]">
              Clinician Profiles
            </h2>
            <p className="text-sm text-[#64748B] mt-2">
              Profile information is provided by the clinic. Contact the clinic if you need to
              confirm a clinician's credentials before booking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {physiotherapists.map((physio) => {
              const photo = resolveClinicianPhoto(physio);
              const shortName = physio.name.split(',')[0].trim();

              return (
                <div
                  key={physio.id}
                  className="bg-white rounded-2xl border border-[#E2ECEA] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-4 mb-4">
                      {photo ? (
                        <img
                          src={photo}
                          alt={physio.name}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 rounded-xl object-cover object-top border border-[#E2ECEA] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-[#102A3A] text-[#CCFBF1] font-bold text-lg font-['Plus_Jakarta_Sans'] flex items-center justify-center shrink-0">
                          {getInitials(physio.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-base text-[#102A3A] font-['Plus_Jakarta_Sans'] leading-snug">
                          {physio.name}
                        </h3>
                        <div className="text-xs font-semibold text-[#0D9488] mt-0.5">
                          {physio.title}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed mb-4">
                      {physio.bio}
                    </p>

                    {physio.education && (
                      <div className="text-[11px] text-[#475569] bg-[#F7FAF9] border border-[#E2ECEA] p-3 rounded-xl mb-5">
                      <span className="font-semibold text-[#102A3A]">Education: </span>
                      {physio.education}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('book', { physioId: physio.id })}
                    className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Schedule with {shortName}
                  </button>
                </div>
              );
            })}
            {physiotherapists.length === 0 && (
              <div className="md:col-span-3 rounded-2xl border border-dashed border-[#CBDAD7] bg-white p-8 text-center">
                <h3 className="text-base font-bold text-[#102A3A]">Care team profiles are being set up</h3>
                <p className="mt-2 text-sm text-[#64748B]">Please contact the clinic for current availability.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#102A3A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D9488] cursor-pointer"
                >
                  Contact the clinic
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="bg-[#102A3A] text-white rounded-2xl p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-['Plus_Jakarta_Sans'] tracking-[-0.02em] mb-3">
            Have Questions About Your Symptoms?
          </h2>
          <p className="text-sm text-slate-300 max-w-xl mx-auto mb-6">
            Review the services and clinician profiles available from your clinic, or send an
            appointment request when they are set up.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('book')}
              className="px-6 py-3 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#CCFBF1]" />
              <span>Book Consultation</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 bg-white/8 hover:bg-white/14 text-white border border-white/15 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Contact Clinic
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
