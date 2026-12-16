import React, { useState, useMemo } from 'react';
import {
  Search,
  X,
  Plus,
  Calendar,
  MessageSquare,
  ArrowRight,
  HelpCircle,
  Video,
  CreditCard,
  Activity,
  Laptop,
  CalendarClock,
} from 'lucide-react';

interface FAQPageProps {
  onNavigate: (tab: string, meta?: any) => void;
}

type FAQCategory =
  | 'General'
  | 'Consultation'
  | 'Appointments'
  | 'Payments'
  | 'Treatment'
  | 'Technical Support';

interface FAQItem {
  id: string;
  category: FAQCategory;
  question: string;
  answer: string;
}

const CATEGORIES: { id: 'All' | FAQCategory; label: string; icon: React.ComponentType<any> }[] = [
  { id: 'All', label: 'All Topics', icon: HelpCircle },
  { id: 'General', label: 'General', icon: HelpCircle },
  { id: 'Consultation', label: 'Consultation', icon: Video },
  { id: 'Appointments', label: 'Appointments', icon: CalendarClock },
  { id: 'Payments', label: 'Payments', icon: CreditCard },
  { id: 'Treatment', label: 'Treatment', icon: Activity },
  { id: 'Technical Support', label: 'Technical Support', icon: Laptop },
];

const FAQ_ITEMS: FAQItem[] = [
  // General
  {
    id: 'gen-1',
    category: 'General',
    question: 'Who are the physiotherapists on PhysioAtlas 2025?',
    answer:
      'Clinician profiles are managed by the clinic. Confirm each practitioner’s current registration and qualifications with the relevant licensing authority before care.',
  },
  {
    id: 'gen-2',
    category: 'General',
    question: 'How is my personal and medical information protected?',
    answer:
      'Review the clinic’s privacy policy before sharing health information. The policies on this site are drafts and require review for the clinic and its location; do not use the site for sensitive health information until the clinic has completed that review.',
  },
  {
    id: 'gen-3',
    category: 'General',
    question: 'Do I need a physician referral before starting physiotherapy?',
    answer:
      'Referral requirements vary by location and individual circumstances. Please check local requirements and confirm with the clinic before requesting an appointment.',
  },

  // Consultation
  {
    id: 'con-1',
    category: 'Consultation',
    question: 'How does an online consultation work without hands-on manual therapy?',
    answer:
      'If video appointments are enabled, you can speak with your clinician remotely. A video visit may not be suitable for every concern; the clinician can discuss what can be assessed online and whether another type of care is appropriate.',
  },
  {
    id: 'con-2',
    category: 'Consultation',
    question: 'How should I prepare my space and clothing for a video visit?',
    answer:
      'Use a supported device with a camera and a reliable internet connection. Your clinician can let you know if any additional preparation is needed for your appointment.',
  },
  {
    id: 'con-3',
    category: 'Consultation',
    question: 'When is an in-person clinical visit or emergency care required instead?',
    answer:
      'This service is not emergency care. If you need urgent help, contact local emergency or in-person medical services.',
  },

  // Appointments
  {
    id: 'app-1',
    category: 'Appointments',
    question: 'How do I book an appointment with a specific specialist?',
    answer:
      'Choose a service and clinician that the clinic has published, select an available time, and send your request. The clinic must confirm the appointment details. If no services or clinicians are listed, contact the clinic for availability.',
  },
  {
    id: 'app-2',
    category: 'Appointments',
    question: 'What is your cancellation and rescheduling policy?',
    answer:
      'You can review or cancel appointments from your Patient Dashboard. Contact the clinic if you need to change a time; confirm any cancellation terms directly with the clinic.',
  },
  {
    id: 'app-3',
    category: 'Appointments',
    question: 'Can I schedule a consultation for a family member or dependent?',
    answer:
      'Please contact the clinic before booking for another person or a minor so it can confirm the appropriate consent and account process.',
  },

  // Payments
  {
    id: 'pay-1',
    category: 'Payments',
    question: 'Do I need to enter a credit card or pay in advance to reserve a slot?',
    answer:
      'Payments are not configured on this website. Confirm any fees and payment arrangements directly with the clinic before booking.',
  },
  {
    id: 'pay-2',
    category: 'Payments',
    question: 'Will I receive an itemized clinical receipt for reimbursement or records?',
    answer:
      'Receipt and reimbursement services are not configured here. Please ask the clinic directly about receipts and any documentation it can provide.',
  },
  {
    id: 'pay-3',
    category: 'Payments',
    question: 'Are there any hidden platform fees or recurring subscriptions?',
    answer:
      'Ask the clinic to confirm any service fees before requesting an appointment. This website does not currently process payments.',
  },

  // Treatment
  {
    id: 'trt-1',
    category: 'Treatment',
    question: 'What is included in my prescribed Home Exercise Program (HEP)?',
    answer:
      'The features and follow-up information available after a visit depend on the clinic and clinician. Please confirm with your clinician how any agreed next steps will be shared.',
  },
  {
    id: 'trt-2',
    category: 'Treatment',
    question: 'How many sessions will I need to recover?',
    answer:
      'The number and timing of appointments vary by person and concern. Your clinician can discuss possible follow-up after learning more about your situation.',
  },
  {
    id: 'trt-3',
    category: 'Treatment',
    question: 'Will I work with the same physiotherapist during follow-ups?',
    answer:
      'Availability can vary. You can request the same clinician when booking, and the clinic will confirm whether they are available.',
  },

  // Technical Support
  {
    id: 'tec-1',
    category: 'Technical Support',
    question: 'Do I need to download any software or mobile app to join my video room?',
    answer:
      'No downloads or browser extensions are required. The video room opens in supported modern browsers from your Patient Dashboard when the clinic has configured its video provider.',
  },
  {
    id: 'tec-2',
    category: 'Technical Support',
    question: 'What should I do if my camera or microphone is not detected?',
    answer:
      'Check your browser address bar permissions and confirm that camera and microphone access are enabled for PhysioAtlas 2025. Ensure no other video application is actively locking your webcam, then refresh the telehealth room.',
  },
  {
    id: 'tec-3',
    category: 'Technical Support',
    question: 'What internet speed is recommended for clear movement assessment?',
    answer:
      'Use a reliable internet connection if your appointment includes video. Video quality depends on your device, network, and the video provider.',
  },
];

export const FAQPage: React.FC<FAQPageProps> = ({ onNavigate }) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | FAQCategory>('All');
  const [openIds, setOpenIds] = useState<string[]>(['gen-1']);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: FAQ_ITEMS.length };
    FAQ_ITEMS.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredFaqs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      const matchesSearch =
        query === '' ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [search, activeCategory]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleOpen =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openIds.includes(item.id));

  const handleToggleAll = () => {
    if (allVisibleOpen) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredFaqs.map((item) => item.id));
    }
  };

  const handleCategoryChange = (cat: 'All' | FAQCategory) => {
    setActiveCategory(cat);
    const firstMatch = FAQ_ITEMS.find((item) => cat === 'All' || item.category === cat);
    if (firstMatch) {
      setOpenIds([firstMatch.id]);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B3A]">
      {/* ================================================================= */}
      {/* 1. MINIMAL CENTERED SEARCH HERO                                   */}
      {/* ================================================================= */}
      <section className="bg-white border-b border-[#E2ECEA] pt-14 pb-12 sm:pt-20 sm:pb-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488] mb-3">
            Patient Support Center
          </div>

          <h1 className="text-[clamp(2rem,3.8vw,3.15rem)] font-extrabold text-[#102A3A] tracking-[-0.03em] leading-[1.1] font-['Plus_Jakarta_Sans'] text-balance">
            Your Questions, Answered Clearly.
          </h1>

          <p className="text-sm sm:text-[15px] text-[#64748B] mt-3.5 max-w-xl mx-auto leading-relaxed">
            Browse guidance on telehealth consultations, appointment scheduling, treatment plans,
            and technical setup.
          </p>

          {/* Functional Search Bar */}
          <div className="mt-8 max-w-2xl mx-auto relative">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={2}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search answers (e.g. reschedule, camera, referral, home exercise)..."
              aria-label="Search frequently asked questions"
              className="w-full pl-11 pr-11 py-3.5 rounded-xl border border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 outline-none bg-[#F7FAF9] focus:bg-white text-sm text-[#102A3A] placeholder-[#94A3B8] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search query"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#102A3A] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile & Tablet Horizontal Category Navigation */}
          <div className="mt-7 flex lg:hidden items-center gap-2 overflow-x-auto pb-1 justify-start sm:justify-center scrollbar-none">
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#102A3A] text-white'
                      : 'bg-[#F7FAF9] text-[#475569] border border-[#E2ECEA] hover:border-[#0D9488]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. CATEGORY SIDEBAR + SMOOTH ACCORDION CONTENT                    */}
      {/* ================================================================= */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Sticky Category Index (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] px-3 mb-3">
              Categories
            </div>
            <nav aria-label="FAQ categories" className="space-y-1">
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#102A3A] border border-[#E2ECEA] shadow-[0_2px_10px_-4px_rgba(16,42,58,0.08)]'
                        : 'text-[#475569] hover:text-[#102A3A] hover:bg-white/60 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-[#0D9488]' : 'text-[#94A3B8]'
                        }`}
                        strokeWidth={1.9}
                      />
                      <span className="truncate">{cat.label}</span>
                    </span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? 'text-[#0D9488]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {categoryCounts[cat.id] || 0}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Main Accordion Surface */}
          <div className="lg:col-span-9">
            {/* Utility Bar */}
            <div className="flex items-center justify-between gap-4 mb-4 px-1">
              <div className="text-xs text-[#64748B] tabular-nums">
                Showing <strong className="text-[#102A3A]">{filteredFaqs.length}</strong>{' '}
                {filteredFaqs.length === 1 ? 'answer' : 'answers'}
                {activeCategory !== 'All' && (
                  <>
                    {' '}
                    in <strong className="text-[#102A3A]">{activeCategory}</strong>
                  </>
                )}
              </div>

              {filteredFaqs.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  className="text-xs font-semibold text-[#0F766E] hover:text-[#102A3A] transition-colors cursor-pointer"
                >
                  {allVisibleOpen ? 'Collapse All' : 'Expand All'}
                </button>
              )}
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2ECEA] p-12 text-center">
                <h2 className="text-base font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                  No matching answers found
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-1.5 mb-5 max-w-md mx-auto">
                  We could not find an article matching “{search}”. Try clearing your search or
                  contacting our clinical coordinator directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setActiveCategory('All');
                      setOpenIds(['gen-1']);
                    }}
                    className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Reset Search
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="px-4 py-2 bg-white border border-[#CBDAD7] hover:border-[#0D9488] text-[#102A3A] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Ask Support
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredFaqs.map((faq) => {
                  const isOpen = openIds.includes(faq.id);
                  return (
                    <div
                      key={faq.id}
                      className={`bg-white rounded-xl border transition-colors duration-200 ${
                        isOpen ? 'border-[#CBDAD7]' : 'border-[#E2ECEA] hover:border-[#CBDAD7]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(faq.id)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${faq.id}`}
                        className="w-full text-left px-5 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 cursor-pointer group"
                      >
                        <div className="min-w-0 pr-2">
                          {activeCategory === 'All' && (
                            <div className="text-[11px] font-semibold text-[#0D9488] mb-1">
                              {faq.category}
                            </div>
                          )}
                          <span className="text-sm sm:text-[15px] font-bold text-[#102A3A] group-hover:text-[#0D9488] transition-colors font-['Plus_Jakarta_Sans'] leading-snug block">
                            {faq.question}
                          </span>
                        </div>

                        {/* Clean Minimal Square Expand/Collapse Control */}
                        <span
                          aria-hidden="true"
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                            isOpen
                              ? 'bg-[#102A3A] border-[#102A3A] text-white'
                              : 'bg-[#F7FAF9] border-[#CBDAD7] text-[#102A3A] group-hover:border-[#0D9488] group-hover:text-[#0D9488]'
                          }`}
                        >
                          <Plus
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isOpen ? 'rotate-45' : 'rotate-0'
                            }`}
                            strokeWidth={2.2}
                          />
                        </span>
                      </button>

                      {/* Smooth Grid-Row Expand / Collapse Animation */}
                      <div
                        id={`faq-panel-${faq.id}`}
                        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-0 text-sm text-[#475569] leading-[1.7] border-t border-[#F1F5F4] mt-0 pt-4">
                            {faq.answer}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ============================================================= */}
            {/* 3. HELPFUL CONTACT SUPPORT CTA                                */}
            {/* ============================================================= */}
            <div className="mt-12 bg-white rounded-2xl border border-[#E2ECEA] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="max-w-lg">
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-1.5">
                  Need Personal Guidance?
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                  Still have questions about your care or appointment?
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-1.5 leading-relaxed">
                  The contact form records your inquiry but does not send email yet. For a reply,
                  email physioatlas2025@gmail.com.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="px-5 py-2.5 bg-white hover:bg-[#F0FDFA] text-[#102A3A] border border-[#CBDAD7] hover:border-[#0D9488] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#0D9488]" strokeWidth={2} />
                  <span>Contact Support</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="px-5 py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#CCFBF1]" strokeWidth={2} />
                  <span>Book Consultation</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
