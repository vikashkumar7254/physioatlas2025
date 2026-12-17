import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Award,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { apiFetch } from '../utils/apiClient.js';
import { isValidPhone, limitMobileNumberInput } from '../utils/inputValidation.js';

interface ContactPageProps {
  onNavigate?: (tab: string, meta?: any) => void;
}

interface ClinicContactSettings {
  name: string;
  email: string;
  phone: string;
  address: string;
  supportHours: string;
  timezone: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

const DEFAULT_CLINIC_INFO: ClinicContactSettings = {
  name: 'PhysioAtlas 2025 Telehealth & Rehabilitation',
  email: 'physioatlas2025@gmail.com',
  phone: '',
  address: '',
  supportHours: '',
  timezone: 'Asia/Kolkata',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate }) => {
  const [clinicInfo, setClinicInfo] = useState<ClinicContactSettings>(DEFAULT_CLINIC_INFO);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [serverError, setServerError] = useState('');

  // Load live clinic contact details from backend settings registry
  useEffect(() => {
    let active = true;
    apiFetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setClinicInfo({
          name: data.name || DEFAULT_CLINIC_INFO.name,
          email: data.email || DEFAULT_CLINIC_INFO.email,
          phone: data.phone || DEFAULT_CLINIC_INFO.phone,
          address: data.address || DEFAULT_CLINIC_INFO.address,
          supportHours: data.supportHours || DEFAULT_CLINIC_INFO.supportHours,
          timezone: data.timezone || DEFAULT_CLINIC_INFO.timezone,
        });
      })
      .catch(() => {
        // Keep clinic registry defaults if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!name.trim() || name.trim().length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!isValidPhone(phone)) {
      errors.phone = 'Please enter a valid 10-digit mobile number or leave this field blank.';
    }
    if (!subject.trim()) {
      errors.subject = 'Please select an inquiry subject.';
    }
    if (!message.trim() || message.trim().length < 10) {
      errors.message = 'Please provide at least 10 characters describing how we can assist.';
    }
    return errors;
  };

  const clearFieldError = (field: keyof FieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await apiFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        if (typeof data.ticketId === 'string' && data.ticketId) {
          setTicketId(data.ticketId);
        } else {
          setServerError('The inquiry was accepted but no reference number was returned. Please contact the clinic directly.');
        }
      } else {
        setServerError(data.error || 'Unable to submit your inquiry right now. Please try again.');
      }
    } catch (err: any) {
      setLoading(false);
      setServerError(
        err?.message || 'Network error while connecting to clinical support. Please try again.'
      );
    }
  };

  const handleReset = () => {
    setTicketId(null);
    setName('');
    setEmail('');
    setPhone('');
    setSubject('General Inquiry');
    setMessage('');
    setFieldErrors({});
    setServerError('');
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#172B3A] py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Intro Header */}
        <div className="max-w-2xl mb-10 sm:mb-12">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0D9488] mb-2.5">
            Clinical Coordination & Support
          </div>
          <h1 className="text-[clamp(2rem,3.6vw,3rem)] font-extrabold text-[#102A3A] tracking-[-0.03em] leading-[1.1] font-['Plus_Jakarta_Sans'] text-balance">
            Contact Our Care Team
          </h1>
          <p className="text-sm sm:text-[15px] text-[#475569] mt-3 leading-relaxed">
            Contact the clinic with questions about its services, appointment requests, or video
            visit availability.
          </p>
        </div>

        {/* ================================================================= */}
        {/* TWO-COLUMN CONTACT ARCHITECTURE                                   */}
        {/* ================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: Contact Details, Working Hours & Support Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#102A3A] text-white rounded-2xl p-7 sm:p-8 space-y-7">
              <div>
                <h2 className="text-lg font-bold text-white font-['Plus_Jakarta_Sans']">
                  Direct Clinic Information
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-300 mt-1.5 leading-relaxed">
                  Use the clinic contact details below for questions about services and appointment
                  requests. Response times depend on the clinic.
                </p>
              </div>

              <div className="space-y-5 divide-y divide-white/10">
                {/* Email */}
                <div className="flex items-start gap-3.5 pt-0">
                  <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 text-[#CCFBF1] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Clinical Email
                    </div>
                    <a
                      href={`mailto:${clinicInfo.email}`}
                      className="text-sm font-semibold text-white hover:text-[#CCFBF1] transition-colors break-all block mt-0.5"
                    >
                      {clinicInfo.email}
                    </a>
                  </div>
                </div>

                {/* Phone */}
                {clinicInfo.phone && <div className="flex items-start gap-3.5 pt-5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 text-[#CCFBF1] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Telephone Support
                    </div>
                    <a
                      href={`tel:${clinicInfo.phone.replace(/[^+\d]/g, '')}`}
                      className="text-sm font-semibold text-white hover:text-[#CCFBF1] transition-colors tabular-nums block mt-0.5"
                    >
                      {clinicInfo.phone}
                    </a>
                  </div>
                </div>}

                {/* Working Hours */}
                {clinicInfo.supportHours && <div className="flex items-start gap-3.5 pt-5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 text-[#CCFBF1] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Working Hours
                    </div>
                    <div className="text-sm font-medium text-white mt-0.5 tabular-nums">
                      {clinicInfo.supportHours}
                    </div>
                  </div>
                </div>}

                {/* Location */}
                {clinicInfo.address && <div className="flex items-start gap-3.5 pt-5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/10 text-[#CCFBF1] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                      Location
                    </div>
                    <div className="text-sm font-medium text-white mt-0.5">
                      {clinicInfo.address}
                    </div>
                  </div>
                </div>}
              </div>

              {onNavigate && (
                <div className="pt-5 border-t border-white/10 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-300">Ready to schedule directly?</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('book')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CCFBF1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Book Consultation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Restrained Emergency Safety Advisory */}
            <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={2} />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#102A3A] mb-1">
                    Medical Emergency Notice
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    This form is monitored for non-urgent clinical inquiries. For sudden limb
                    weakness, loss of sensation, chest pain, or other acute emergency symptoms,
                    seek immediate medical attention or contact emergency services (112).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Elevated Contact Form & Trust Strip */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-[#E2ECEA] p-7 sm:p-9 shadow-[0_18px_48px_-28px_rgba(16,42,58,0.14)]">
              <div className="pb-6 mb-6 border-b border-[#E2ECEA]">
                <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                  Send a Message
                </h2>
                <p className="text-xs sm:text-[13px] text-[#64748B] mt-1">
                  Send a question to the clinic. For a reply, use the email address shown after submission.
                </p>
              </div>

              {ticketId ? (
                <div
                  role="status"
                  className="py-10 px-6 bg-[#F7FAF9] border border-[#E2ECEA] rounded-xl text-center space-y-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" strokeWidth={2} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      Inquiry Received
                    </h3>
                    <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
                      Thank you, <strong className="text-[#102A3A]">{name}</strong>. Your message
                      has been logged with our care coordination desk.
                    </p>
                  </div>

                  <div className="inline-flex flex-col items-center gap-1 px-5 py-3 bg-white rounded-xl border border-[#E2ECEA]">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                      Reference Ticket
                    </span>
                    <span className="font-mono font-bold text-sm text-[#0F766E] tabular-nums">
                      {ticketId}
                    </span>
                  </div>

                  <p className="text-xs text-[#64748B]">
                    This form records your inquiry but does not send email yet. For a reply, email{' '}
                    <a className="font-medium text-[#0F766E] underline" href="mailto:physioatlas2025@gmail.com">
                      physioatlas2025@gmail.com
                    </a>.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-5 py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Send Another Message
                    </button>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('faq')}
                        className="px-5 py-2.5 bg-white border border-[#CBDAD7] hover:border-[#0D9488] text-[#102A3A] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Browse FAQ Center
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {serverError && (
                    <div
                      role="alert"
                      className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs sm:text-[13px] flex items-start gap-2.5"
                    >
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{serverError}</span>
                    </div>
                  )}

                  {/* Row 1: Name + Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#102A3A] mb-1.5"
                      >
                        Full Name <span className="text-[#0D9488]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          clearFieldError('name');
                        }}
                        aria-invalid={!!fieldErrors.name}
                        placeholder="Your full name"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none bg-white text-[#172B3A] placeholder-[#94A3B8] transition-colors ${
                          fieldErrors.name
                            ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                            : 'border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20'
                        }`}
                      />
                      {fieldErrors.name && (
                        <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.name}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#102A3A] mb-1.5"
                      >
                        Email Address <span className="text-[#0D9488]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError('email');
                        }}
                        aria-invalid={!!fieldErrors.email}
                        placeholder="you@domain.com"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none bg-white text-[#172B3A] placeholder-[#94A3B8] transition-colors ${
                          fieldErrors.email
                            ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                            : 'border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20'
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Phone + Subject */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-xs font-semibold text-[#102A3A] mb-1.5"
                      >
                        Phone Number <span className="text-[#94A3B8] font-normal">(Optional)</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="numeric"
                        maxLength={15}
                        value={phone}
                        onChange={(e) => {
                          setPhone(limitMobileNumberInput(e.target.value));
                          clearFieldError('phone');
                        }}
                        aria-invalid={!!fieldErrors.phone}
                        placeholder="9876543210"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border outline-none bg-white text-[#172B3A] placeholder-[#94A3B8] transition-colors ${
                          fieldErrors.phone
                            ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                            : 'border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20'
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{fieldErrors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-xs font-semibold text-[#102A3A] mb-1.5"
                      >
                        Subject <span className="text-[#0D9488]">*</span>
                      </label>
                      <select
                        id="contact-subject"
                        value={subject}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          clearFieldError('subject');
                        }}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 outline-none bg-white text-[#172B3A] transition-colors"
                      >
                        <option value="General Inquiry">General Inquiry</option>
                        <option value="Clinical Specialty Question">
                          Clinical Specialty Question
                        </option>
                        <option value="Appointment Rescheduling">Appointment Rescheduling</option>
                        <option value="Payments & Receipts">Payments & Receipts</option>
                        <option value="Technical Video Support">Technical Video Support</option>
                      </select>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-[#102A3A]"
                      >
                        Message <span className="text-[#0D9488]">*</span>
                      </label>
                      <span className="text-[11px] text-[#94A3B8] tabular-nums">
                        {message.trim().length} characters
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        clearFieldError('message');
                      }}
                      aria-invalid={!!fieldErrors.message}
                      placeholder="Share your question, scheduling preference, or specialty inquiry..."
                      className={`w-full px-3.5 py-3 text-sm rounded-xl border outline-none bg-white text-[#172B3A] placeholder-[#94A3B8] transition-colors resize-y ${
                        fieldErrors.message
                          ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-200'
                          : 'border-[#CBDAD7] focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20'
                      }`}
                    />
                    {fieldErrors.message && (
                      <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{fieldErrors.message}</span>
                      </p>
                    )}
                  </div>

                  {/* Submit Action */}
                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full sm:w-auto px-7 py-3 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-sm font-semibold transition-colors duration-200 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Sending Message...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-[#CCFBF1]" strokeWidth={1.9} />
                          <span>Send Inquiry</span>
                        </>
                      )}
                    </button>

                    <span className="text-[11px] text-[#64748B]">
                      Fields marked <span className="text-[#0D9488] font-semibold">*</span> are
                      required
                    </span>
                  </div>
                </form>
              )}

              {/* Subtle Trust Indicators Below Form */}
              <div className="mt-8 pt-6 border-t border-[#E2ECEA] grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-center gap-2.5 text-xs text-[#475569]">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.9} />
                  <span>Encrypted Submission</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#475569]">
                  <Clock className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.9} />
                  <span>1-Business-Day Reply</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-[#475569]">
                  <Award className="w-4 h-4 text-[#0D9488] shrink-0" strokeWidth={1.9} />
                  <span>Licensed Care Desk</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
