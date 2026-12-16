import React from 'react';
import {
  Activity,
  Accessibility,
  Bone,
  HeartPulse,
  PersonStanding,
} from 'lucide-react';

const DEMO_PROFILES = [
  { label: 'Sample profile 01', focus: 'Musculoskeletal care', Icon: Activity, color: 'from-teal-700 to-cyan-950' },
  { label: 'Sample profile 02', focus: 'Sports rehabilitation', Icon: PersonStanding, color: 'from-blue-700 to-indigo-950' },
  { label: 'Sample profile 03', focus: 'Spine and mobility', Icon: Bone, color: 'from-violet-700 to-slate-950' },
  { label: 'Sample profile 04', focus: 'Balance and movement', Icon: Accessibility, color: 'from-amber-700 to-rose-950' },
  { label: 'Sample profile 05', focus: 'Rehabilitation support', Icon: HeartPulse, color: 'from-emerald-700 to-slate-950' },
];

export const DemoClinicianShowcase: React.FC = () => (
  <div>
    <div
      role="note"
      className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <strong>Design preview only:</strong> These sample cards are not real clinicians, do not show
      real credentials or photos, and cannot be booked. They disappear when the clinic publishes
      verified clinician profiles.
    </div>
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {DEMO_PROFILES.map(({ label, focus, Icon, color }) => (
        <article
          key={label}
          className="overflow-hidden rounded-2xl border border-[#E2ECEA] bg-white"
        >
          <div
            className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${color}`}
            aria-label="Abstract demo illustration, not a clinician photo"
          >
            <div className="absolute left-5 top-5 rounded-full border border-white/40 bg-black/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
              Demo
            </div>
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-white/30 bg-white/10 text-white shadow-lg">
              <Icon className="h-10 w-10" strokeWidth={1.4} aria-hidden="true" />
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-black/25 to-transparent" />
          </div>
          <div className="p-5">
            <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
              Example layout
            </div>
            <h3 className="mt-1 text-lg font-bold text-[#102A3A]">{label}</h3>
            <p className="mt-1 text-sm text-[#475569]">{focus}</p>
            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
              Replace this sample card with a clinic-verified profile and an authorized clinician
              photo before publishing real staff details.
            </p>
            <button
              type="button"
              disabled
              className="mt-4 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500"
            >
              Preview only · Not bookable
            </button>
          </div>
        </article>
      ))}
    </div>
  </div>
);
