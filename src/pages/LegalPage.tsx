import React, { useState } from 'react';
import { Shield, FileText, RefreshCw, AlertTriangle, Eye } from 'lucide-react';

interface LegalPageProps {
  initialSection?: string;
  onNavigate: (tab: string, meta?: any) => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ initialSection = 'privacy' }) => {
  const [activeTab, setActiveTab] = useState<string>(initialSection);

  const tabs = [
    { id: 'privacy', label: 'Privacy Policy', icon: Shield },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'cancellation', label: 'Cancellation & Refunds', icon: RefreshCw },
    { id: 'disclaimer', label: 'Medical Disclaimer', icon: AlertTriangle },
    { id: 'accessibility', label: 'Accessibility (WCAG 2.2)', icon: Eye },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans']">
            Legal & Governance Policies
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Draft policy information for review by the clinic and qualified legal counsel before launch.
          </p>
        </div>

        <div role="note" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          These pages are draft templates, not approved legal advice or a compliance certification. They
          must be reviewed and adapted to the clinic’s jurisdiction, services, and vendors before use.
          Do not enter real patient health information until privacy and security requirements are assessed.
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#E2ECEA] mb-8 text-xs font-semibold">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#102A3A] text-white shadow-xs'
                    : 'bg-white text-[#64748B] border border-[#E2ECEA] hover:bg-[#F0FDFA]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#0D9488]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Box */}
        <div className="bg-white rounded-3xl border border-[#E2ECEA] p-6 sm:p-10 shadow-xs text-xs sm:text-sm text-[#172B3A] space-y-6 leading-relaxed">
          {/* 1. Privacy Policy */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                Health Data Privacy Policy
              </h2>
              <p className="text-[11px] text-[#64748B]">Draft — no effective date assigned</p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">1. Scope and Commitment</h3>
              <p>
                The application can store account, appointment, contact-submission, and clinician-note information. Its deployment has not been independently assessed for legal or regulatory compliance. Do not enter real patient health information until the clinic has reviewed access controls, retention, backups, incident response, consent, and vendor agreements.
              </p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">2. Information We Collect</h3>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>Patient contact details (full name, email address, phone number).</li>
                <li>Clinical intake details, musculoskeletal complaints, and rehabilitation notes created by treating physical therapists.</li>
                <li>Technical metadata required for scheduling, timezone management, and video session connectivity.</li>
              </ul>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">3. Access Controls & Clinical Segregation</h3>
              <p>
                The application uses role checks to limit appointment and note access. Administrators can access clinic records; physiotherapists are limited to assigned appointments by the API. These controls still require deployment testing and do not replace a privacy or security assessment.
              </p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">4. Your Data Rights</h3>
              <p>
                The application does not currently provide self-service data export or deletion. Patients should contact the clinic at physioatlas2025@gmail.com to ask about a request; applicable response requirements must be set by the clinic.
              </p>
            </div>
          )}

          {/* 2. Terms & Conditions */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                Terms and Conditions of Service
              </h2>
              <p className="text-[11px] text-[#64748B]">Draft — not yet approved</p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">1. Telehealth Consultation Scope</h3>
              <p>
                By scheduling a video session on PhysioAtlas2025, you agree to receive digital physical therapy assessments and rehabilitation guidance delivered via interactive audio-video technology. You acknowledge that telehealth has specific limitations compared to in-person hands-on palpation.
              </p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">2. Patient Safety & Environment</h3>
              <p>
                The patient is responsible for providing a secure, private, well-lit, and hazard-free physical environment for movement analysis and exercise demonstrations during video appointments.
              </p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">3. Clinician Discretion</h3>
              <p>
                The clinic is responsible for verifying practitioner qualifications and determining whether telehealth is appropriate. A practitioner may recommend in-person or urgent care when needed.
              </p>
            </div>
          )}

          {/* 3. Cancellation Policy */}
          {activeTab === 'cancellation' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                Cancellation & Rescheduling Policy
              </h2>
              <p className="text-[11px] text-[#64748B]">Draft — no fee or refund terms have been approved</p>

              <div className="p-4 bg-[#F0FDFA] border border-[#CCFBF1] rounded-xl text-xs space-y-1">
                <span className="font-bold text-[#102A3A]">Clinic policy must be confirmed</span>
                <p className="text-[#64748B]">
                  This application does not process payments. The clinic must publish and approve its cancellation, rescheduling, and refund terms before accepting bookings.
                </p>
              </div>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">Appointment changes</h3>
              <p>
                Patients can request changes through the application where available or contact the clinic. No payment, penalty, or refund promise is made by this draft page.
              </p>
            </div>
          )}

          {/* 4. Medical Disclaimer */}
          {activeTab === 'disclaimer' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                Medical & Clinical Disclaimer
              </h2>
              <p className="text-[11px] text-[#64748B]">Regulatory Guidance Note</p>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950 space-y-2">
                <span className="font-bold text-amber-900 block">NOT FOR MEDICAL EMERGENCIES</span>
                <p>
                  PhysioAtlas2025 does not provide emergency medical triage. If you may be experiencing a medical emergency, contact your local emergency services or seek urgent medical care.
                </p>
              </div>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">Evidence-Based Rehabilitation Only</h3>
              <p>
                Information on this site is general and does not replace an examination or advice from a qualified healthcare professional. A video consultation may not be suitable for every condition. Seek advice from an appropriate clinician about your individual needs.
              </p>
            </div>
          )}

          {/* 5. Accessibility Statement */}
          {activeTab === 'accessibility' && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                Accessibility Statement (Draft)
              </h2>
              <p className="text-[11px] text-[#64748B]">Accessibility has not been independently audited</p>

              <p>
                The application is being developed with accessibility in mind, but no WCAG conformance claim has been tested or verified. Please report accessibility barriers to physioatlas2025@gmail.com.
              </p>

              <h3 className="font-bold text-sm text-[#102A3A] pt-2">Ongoing review</h3>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>Keyboard and screen-reader behavior should be tested across all key user journeys.</li>
                <li>Color contrast, captions, form labels, and focus states require ongoing review.</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
