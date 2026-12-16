import React, { useState } from 'react';
import { Mail, ArrowUpRight, ChevronDown, Instagram } from 'lucide-react';
import type { Service } from '../types/index.js';

interface FooterProps {
  onNavigate: (tab: string, meta?: any) => void;
  services: Service[];
}

type MobileSectionKey = 'specialties' | 'platform' | 'governance';

export const Footer: React.FC<FooterProps> = ({ onNavigate, services }) => {
  const [openMobileSection, setOpenMobileSection] = useState<MobileSectionKey | null>(null);

  const toggleMobileSection = (key: MobileSectionKey) => {
    setOpenMobileSection((prev) => (prev === key ? null : key));
  };

  const platformLinks = [
    { label: 'All Specialties', tab: 'services' },
    { label: 'How It Works', tab: 'how-it-works' },
    { label: 'Our Clinicians', tab: 'about' },
    { label: 'FAQ', tab: 'faq' },
    { label: 'Contact Support', tab: 'contact' },
  ];

  const governanceLinks = [
    { label: 'Privacy Policy', section: 'privacy' },
    { label: 'Terms & Conditions', section: 'terms' },
    { label: 'Cancellation & Rescheduling Policy', section: 'cancellation' },
    { label: 'Telehealth Disclaimer', section: 'disclaimer' },
    { label: 'Accessibility Statement', section: 'accessibility' },
  ];

  return (
    <footer className="bg-[#102A3A] text-[#CBD5E1] border-t border-[#1C3D52]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-12 sm:pb-10">
        {/* Compact Brand Identity Band */}
        <div className="pb-7 mb-7 sm:pb-8 sm:mb-8 border-b border-[#1C3D52] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-xl">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-left cursor-pointer focus-ring rounded-md"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="7" fill="#0D9488" />
                <path
                  d="M7 15.5H10.2L12.3 10.2L15.4 18.2L17.6 13.5H21"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-['Plus_Jakarta_Sans'] font-bold text-lg tracking-[-0.02em] text-white">
                PhysioAtlas <span className="text-[#0D9488]">2025</span>
              </span>
            </button>

            <p className="text-xs sm:text-[13px] text-[#94A3B8] leading-relaxed">
              Explore clinic-published services and clinician profiles, then send an appointment
              request for the clinic to review.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="w-full sm:w-auto self-start md:self-center px-5 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors duration-150 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Book Consultation</span>
            <ArrowUpRight className="w-4 h-4 text-[#CCFBF1]" strokeWidth={2} />
          </button>
        </div>

        {/* ================================================================= */}
        {/* MOBILE VIEW (< md): Sleek Quick Contact + Collapsible Accordions  */}
        {/* ================================================================= */}
        <div className="md:hidden space-y-5">
          {/* Direct Contact Card — Immediately Accessible on Mobile */}
          <div className="rounded-xl bg-[#0C212E] border border-[#1C3D52] p-4 space-y-3">
            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <a
                href="mailto:physioatlas2025@gmail.com"
                className="inline-flex items-center gap-2 text-[#CBD5E1] hover:text-white transition-colors break-all"
              >
                <Mail className="w-3.5 h-3.5 text-[#0D9488] shrink-0" strokeWidth={1.9} />
                <span>physioatlas2025@gmail.com</span>
              </a>
              <a
                href="https://www.instagram.com/physioatlas2025/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#CBD5E1] hover:text-white transition-colors"
                aria-label="PhysioAtlas on Instagram (opens in a new tab)"
              >
                <Instagram className="w-3.5 h-3.5 text-[#0D9488] shrink-0" strokeWidth={1.9} />
                <span>Instagram</span>
              </a>
            </div>
          </div>

          {/* Sleek Hairline Accordion Navigation */}
          <div className="divide-y divide-[#1C3D52] border-y border-[#1C3D52]">
            {/* Specialties Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleMobileSection('specialties')}
                aria-expanded={openMobileSection === 'specialties'}
                className="w-full py-3.5 flex items-center justify-between text-xs font-semibold text-white font-['Plus_Jakarta_Sans'] cursor-pointer"
              >
                <span>Clinical Specialties</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#94A3B8] transition-transform duration-200 ${
                    openMobileSection === 'specialties' ? 'rotate-180 text-[#0D9488]' : ''
                  }`}
                />
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  openMobileSection === 'specialties'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <ul className="overflow-hidden space-y-2 pb-3.5 text-xs text-[#94A3B8]">
                  {services.length ? services.map((service) => (
                    <li key={service.id}>
                      <button
                        type="button"
                        onClick={() => onNavigate('service-detail', service.slug)}
                        className="hover:text-white transition-colors text-left py-0.5 cursor-pointer"
                      >
                        {service.name}
                      </button>
                    </li>
                  )) : <li className="text-[#94A3B8]">Services will appear here when published.</li>}
                </ul>
              </div>
            </div>

            {/* Platform Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleMobileSection('platform')}
                aria-expanded={openMobileSection === 'platform'}
                className="w-full py-3.5 flex items-center justify-between text-xs font-semibold text-white font-['Plus_Jakarta_Sans'] cursor-pointer"
              >
                <span>Platform</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#94A3B8] transition-transform duration-200 ${
                    openMobileSection === 'platform' ? 'rotate-180 text-[#0D9488]' : ''
                  }`}
                />
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  openMobileSection === 'platform'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <ul className="overflow-hidden space-y-2 pb-3.5 text-xs text-[#94A3B8]">
                  {platformLinks.map((item) => (
                    <li key={item.tab}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.tab)}
                        className="hover:text-white transition-colors text-left py-0.5 cursor-pointer"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('book')}
                      className="inline-flex items-center gap-1 text-[#0D9488] font-semibold py-0.5 cursor-pointer"
                    >
                      <span>Book Consultation</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            {/* Governance Accordion */}
            <div>
              <button
                type="button"
                onClick={() => toggleMobileSection('governance')}
                aria-expanded={openMobileSection === 'governance'}
                className="w-full py-3.5 flex items-center justify-between text-xs font-semibold text-white font-['Plus_Jakarta_Sans'] cursor-pointer"
              >
                <span>Policies</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#94A3B8] transition-transform duration-200 ${
                    openMobileSection === 'governance' ? 'rotate-180 text-[#0D9488]' : ''
                  }`}
                />
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  openMobileSection === 'governance'
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <ul className="overflow-hidden space-y-2 pb-3.5 text-xs text-[#94A3B8]">
                  {governanceLinks.map((item) => (
                    <li key={item.section}>
                      <button
                        type="button"
                        onClick={() => onNavigate('legal', item.section)}
                        className="hover:text-white transition-colors text-left py-0.5 cursor-pointer"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* TABLET & DESKTOP VIEW (md+): Refined Four-Column Grid             */}
        {/* ================================================================= */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* 1. CLINICAL SPECIALTIES */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-tight mb-3.5 font-['Plus_Jakarta_Sans']">
              Clinical Specialties
            </h4>
            <ul className="space-y-2 text-[13px] text-[#94A3B8]">
              {services.length ? services.map((service) => (
                <li key={service.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', service.slug)}
                    className="hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {service.name}
                  </button>
                </li>
              )) : <li className="text-[#94A3B8]">No services published yet.</li>}
            </ul>
          </div>

          {/* 2. PLATFORM */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-tight mb-3.5 font-['Plus_Jakarta_Sans']">
              Platform
            </h4>
            <ul className="space-y-2 text-[13px] text-[#94A3B8]">
              {platformLinks.map((item) => (
                <li key={item.tab}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.tab)}
                    className="hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="inline-flex items-center gap-1 text-[#0D9488] hover:text-[#CCFBF1] font-semibold transition-colors cursor-pointer"
                >
                  <span>Book Consultation</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </li>
            </ul>
          </div>

          {/* 3. CONTACT INFORMATION */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-tight mb-3.5 font-['Plus_Jakarta_Sans']">
              Contact Information
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#94A3B8]">
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.8} />
                <a
                  href="mailto:physioatlas2025@gmail.com"
                  className="hover:text-white transition-colors break-all"
                >
                  physioatlas2025@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.8} />
                <a
                  href="https://www.instagram.com/physioatlas2025/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram
                </a>
              </li>
            </ul>
          </div>

          {/* 4. GOVERNANCE & COMPLIANCE */}
          <div>
            <h4 className="text-white font-semibold text-sm tracking-tight mb-3.5 font-['Plus_Jakarta_Sans']">
              Policies
            </h4>
            <ul className="space-y-2 text-[13px] text-[#94A3B8]">
              {governanceLinks.map((item) => (
                <li key={item.section}>
                  <button
                    type="button"
                    onClick={() => onNavigate('legal', item.section)}
                    className="hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Compact Clinical Advisory */}
        <div className="mt-7 pt-5 md:mt-9 md:pt-6 border-t border-[#1C3D52] text-[11px] sm:text-xs text-[#94A3B8] leading-relaxed">
          <strong className="text-white font-semibold">Clinical Advisory: </strong>
          PhysioAtlas 2025 provides physiotherapy consultations, guided movement evaluation and
          personalized exercise rehabilitation. Online consultations do not replace emergency
          medical care. For sudden limb weakness, loss of sensation or other emergency symptoms,
          seek immediate medical attention.
        </div>

        {/* Sleek Bottom Bar */}
        <div className="mt-5 pt-5 border-t border-[#1C3D52]/70 flex flex-col md:flex-row items-center justify-between text-[11px] sm:text-xs text-[#94A3B8] gap-2 text-center md:text-left">
          <p>© 2025–2026 PhysioAtlas 2025.</p>
          <p className="text-[#CBD5E1] font-medium">
            Digital Physiotherapy & Rehabilitation · India
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3">
            <span>Move Better. Live Stronger. Recover Smarter.</span>
            <span className="hidden sm:inline text-[#335B73]">·</span>
            <span className="text-[#94A3B8]">Developed by Vikash Kumar</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
