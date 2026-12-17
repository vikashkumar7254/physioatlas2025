import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  Phone,
  Mail,
  FileText,
  Video,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { Service, Physiotherapist } from '../types/index.js';
import { useAuth } from '../context/AuthContext.js';
import { resolveClinicianPhoto, getInitials } from '../utils/clinicalMedia.js';
import { apiFetch } from '../utils/apiClient.js';
import { isValidMobileNumber, limitMobileNumberInput } from '../utils/inputValidation.js';

interface BookingPageProps {
  services: Service[];
  physiotherapists: Physiotherapist[];
  initialServiceId?: string;
  initialPhysioId?: string;
  onNavigate: (tab: string, meta?: any) => void;
  onJoinCall?: (appt: any) => void;
}

export const BookingPage: React.FC<BookingPageProps> = ({
  services,
  physiotherapists,
  initialServiceId,
  initialPhysioId,
  onNavigate,
  onJoinCall,
}) => {
  const { user } = useAuth();

  // Selected doctor: chosen doctor from props or default to first doctor
  const [selectedPhysioId, setSelectedPhysioId] = useState<string>(() => {
    if (initialPhysioId && initialPhysioId !== 'any') return initialPhysioId;
    return physiotherapists[0]?.id || '';
  });

  // Default date: next clinic weekday formatted YYYY-MM-DD
  const tomorrowStr = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 0 || d.getDay() === 6) {
      d.setDate(d.getDate() + 1);
    }
    return d.toISOString().split('T')[0];
  };

  const [selectedDate, setSelectedDate] = useState<string>(tomorrowStr());
  const [selectedTime, setSelectedTime] = useState<string>('');

  // Patient data inputs
  const [patientName, setPatientName] = useState<string>(user?.name || '');
  const [patientEmail, setPatientEmail] = useState<string>(user?.email || '');
  const [patientPhone, setPatientPhone] = useState<string>(
    user?.phone ? limitMobileNumberInput(user.phone) : ''
  );
  const [patientReason, setPatientReason] = useState<string>('');

  // Dropdown toggle for switching doctor if desired
  const [showDoctorPicker, setShowDoctorPicker] = useState<boolean>(false);

  // Availability query state
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [availableSlots, setAvailableSlots] = useState<
    { time: string; endTime: string; isAvailable: boolean; reason?: string }[]
  >([]);
  const [slotMessage, setSlotMessage] = useState<string>('');

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [confirmationData, setConfirmationData] = useState<any>(null);

  useEffect(() => {
    if (initialPhysioId && initialPhysioId !== 'any') {
      setSelectedPhysioId(initialPhysioId);
    } else if (!selectedPhysioId && physiotherapists.length > 0) {
      setSelectedPhysioId(physiotherapists[0].id);
    }
  }, [initialPhysioId, physiotherapists]);

  useEffect(() => {
    if (user) {
      if (!patientName) setPatientName(user.name);
      if (!patientEmail) setPatientEmail(user.email);
      if (!patientPhone && user.phone) setPatientPhone(limitMobileNumberInput(user.phone));
    }
  }, [user]);

  const activePhysio =
    physiotherapists.find((p) => p.id === selectedPhysioId) || physiotherapists[0];

  const activeService =
    services.find((s) => s.id === initialServiceId) ||
    services[0];

  // Fetch real-time availability slots for the chosen doctor & date
  useEffect(() => {
    if (!activePhysio || !selectedDate) return;

    let isMounted = true;
    setSlotsLoading(true);
    setSlotMessage('');

    apiFetch(`/api/physiotherapists/${activePhysio.id}/availability?date=${selectedDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        setSlotsLoading(false);
        if (data.slots && data.slots.length > 0) {
          setAvailableSlots(data.slots);
          const firstOpen = data.slots.find((s: any) => s.isAvailable);
          if (
            firstOpen &&
            (!selectedTime ||
              !data.slots.some((s: any) => s.time === selectedTime && s.isAvailable))
          ) {
            setSelectedTime(firstOpen.time);
          }
        } else {
          setAvailableSlots([]);
          setSelectedTime('');
          setSlotMessage(
            data?.message || 'No available slots for this date. Please select another weekday.'
          );
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setSlotsLoading(false);
        console.error('Failed to fetch availability:', err);
        setSlotMessage('Unable to load availability slots. Please choose another date.');
      });

    return () => {
      isMounted = false;
    };
  }, [activePhysio?.id, selectedDate]);

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!activePhysio) {
      setErrorMessage('Please select a physiotherapist to continue.');
      return;
    }
    if (!activeService) {
      setErrorMessage('The clinic has not published any bookable services yet.');
      return;
    }
    if (!selectedDate) {
      setErrorMessage('Please select an appointment date.');
      return;
    }
    if (!selectedTime) {
      setErrorMessage('Please select an available time slot.');
      return;
    }
    if (!patientName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!isValidMobileNumber(patientPhone)) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!patientEmail.trim() || !patientEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await apiFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: activeService.id,
          physiotherapistId: activePhysio.id,
          date: selectedDate,
          time: selectedTime,
          consultationType: 'video',
          patientName: patientName.trim(),
          patientEmail: patientEmail.trim(),
          patientPhone: patientPhone.trim(),
          patientNotes: patientReason.trim(),
          consentPrivacy: true,
          consentNotifications: true,
        }),
      });

      const data = await res.json();
      setIsSubmitting(false);

      if (!res.ok) {
        setErrorMessage(data.error || 'Failed to complete appointment booking.');
        return;
      }

      setConfirmationData(data.appointment);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Server error. Please try again.');
    }
  };

  const handleDownloadCalendar = () => {
    if (!confirmationData) return;
    const [year, month, day] = confirmationData.date.split('-');
    const [hours, mins] = confirmationData.time.split(':');
    const startIso = `${year}${month}${day}T${hours}${mins}00`;
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//PhysioAtlas2025//Booking//EN',
      'BEGIN:VEVENT',
      `SUMMARY:Physiotherapy Consultation: ${confirmationData.physiotherapistName}`,
      `DESCRIPTION:Appointment request awaiting clinic confirmation. Reference: ${confirmationData.referenceNumber}`,
      `DTSTART:${startIso}`,
      `DTEND:${startIso}`,
      `LOCATION:Online Consultation (${confirmationData.videoLink || 'PhysioAtlas 2025'})`,
      'STATUS:TENTATIVE',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `Appointment-${confirmationData.referenceNumber}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // -------------------------------------------------------------
  // SUCCESS CONFIRMATION VIEW
  // -------------------------------------------------------------
  if (confirmationData) {
    return (
      <div className="min-h-screen bg-[#F7FAF9] py-12 sm:py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-8 sm:p-10 text-center shadow-[0_20px_50px_-24px_rgba(16,42,58,0.14)]">
            <div className="w-14 h-14 rounded-2xl bg-[#F0FDFA] border border-[#CCFBF1] text-[#0D9488] flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" strokeWidth={1.9} />
            </div>

            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2">
              Request Received
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.02em] mb-2">
              Your appointment request is pending
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mb-7">
              The clinic has received your request. It is not confirmed until the clinic approves it.
              This app does not send an email confirmation yet. Save your reference below.
            </p>

            {/* Summary */}
            <div className="bg-[#F7FAF9] p-6 rounded-xl border border-[#E2ECEA] text-left divide-y divide-[#E2ECEA] mb-7 text-xs sm:text-sm">
              <div className="flex justify-between items-center pb-3">
                <span className="text-[#64748B]">Reference Number</span>
                <span className="font-mono font-bold text-sm text-[#0F766E]">
                  {confirmationData.referenceNumber}
                </span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#64748B]">Physiotherapist</span>
                <span className="font-bold text-[#102A3A]">
                  {confirmationData.physiotherapistName}
                </span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#64748B]">Date & Time</span>
                <span className="font-bold text-[#102A3A] tabular-nums">
                  {confirmationData.date} · {confirmationData.time}
                </span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-[#64748B]">Patient Name</span>
                <span className="font-semibold text-[#102A3A]">{confirmationData.patientName}</span>
              </div>
              <div className="flex justify-between items-center pt-3">
                <span className="text-[#64748B]">Contact Phone</span>
                <span className="text-[#102A3A] font-medium tabular-nums">
                  {confirmationData.patientPhone}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {onJoinCall && (
                <button
                  type="button"
                  onClick={() => onJoinCall(confirmationData)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4 text-[#CCFBF1]" />
                  <span>Enter Telehealth Room</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadCalendar}
                className="w-full sm:w-auto px-5 py-2.5 bg-white border border-[#CBDAD7] hover:bg-[#F7FAF9] text-[#102A3A] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#0D9488]" />
                <span>Calendar (.ICS)</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('dashboard-patient')}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Patient Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activePhysioPhoto = activePhysio ? resolveClinicianPhoto(activePhysio) : null;

  // -------------------------------------------------------------
  // DIRECT STREAMLINED BOOKING FORM VIEW
  // -------------------------------------------------------------
  if (!services.length || !physiotherapists.length) {
    return (
      <div className="min-h-screen bg-[#F7FAF9] px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E2ECEA] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#102A3A]">Online booking is being set up</h1>
          <p className="mt-3 text-sm leading-6 text-[#64748B]">
            The clinic must publish at least one service and configure a clinician’s availability
            before appointments can be requested.
          </p>
          <a className="mt-5 inline-block font-semibold text-[#0F766E] underline" href="mailto:physioatlas2025@gmail.com">
            Contact the clinic
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-10 sm:py-14">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488] mb-2">
            Direct Clinical Scheduling
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A3A] font-['Plus_Jakarta_Sans'] tracking-[-0.02em]">
            Book Your Consultation
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1.5">
            Your specialist is pre-selected—choose an open time slot and enter your contact details
            to confirm.
          </p>
        </div>

        {/* Error notification */}
        {errorMessage && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs sm:text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleBookAppointment} className="space-y-6">
          {/* 1. CHOSEN CLINICIAN CARD */}
          {activePhysio && (
            <div className="bg-white rounded-2xl border border-[#E2ECEA] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {activePhysioPhoto ? (
                    <img
                      src={activePhysioPhoto}
                      alt={activePhysio.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-xl object-cover object-top border border-[#E2ECEA] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#102A3A] text-[#CCFBF1] font-bold text-lg font-['Plus_Jakarta_Sans'] flex items-center justify-center shrink-0">
                      {getInitials(activePhysio.name)}
                    </div>
                  )}
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0D9488] mb-0.5">
                      Selected Physiotherapist
                    </div>
                    <h2 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      {activePhysio.name}
                    </h2>
                    <p className="text-xs text-[#475569] font-medium">{activePhysio.title}</p>
                    <p className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                      {activePhysio.experienceYears}+ Years Experience ·{' '}
                      <span className="font-mono">{activePhysio.licenseNumber}</span>
                    </p>
                  </div>
                </div>

                {physiotherapists.length > 1 && (
                  <div className="sm:self-center">
                    <button
                      type="button"
                      onClick={() => setShowDoctorPicker(!showDoctorPicker)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#CBDAD7] hover:border-[#0D9488] hover:bg-[#F0FDFA] text-[#102A3A] rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>Change Specialist</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${
                          showDoctorPicker ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>

              {showDoctorPicker && (
                <div className="mt-5 pt-5 border-t border-[#E2ECEA]">
                  <p className="text-xs font-semibold text-[#102A3A] mb-3">
                    Select Another Physiotherapist:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {physiotherapists.map((physio) => {
                      const photo = resolveClinicianPhoto(physio);
                      const isSelected = selectedPhysioId === physio.id;
                      return (
                        <button
                          key={physio.id}
                          type="button"
                          onClick={() => {
                            setSelectedPhysioId(physio.id);
                            setShowDoctorPicker(false);
                            setSelectedTime('');
                          }}
                          className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                            isSelected
                              ? 'border-[#0D9488] bg-[#F0FDFA]'
                              : 'border-[#E2ECEA] bg-white hover:bg-[#F7FAF9]'
                          }`}
                        >
                          {photo ? (
                            <img
                              src={photo}
                              alt={physio.name}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-lg object-cover object-top border border-[#E2ECEA] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#102A3A] text-[#CCFBF1] font-bold text-xs flex items-center justify-center shrink-0">
                              {getInitials(physio.name)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#102A3A] truncate">
                              {physio.name}
                            </div>
                            <div className="text-[11px] text-[#64748B] truncate">{physio.title}</div>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. DATE & AVAILABLE TIME SLOT */}
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-5 sm:p-6">
            <h3 className="text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] flex items-center gap-2 mb-5">
              <CalendarIcon className="w-4 h-4 text-[#0D9488]" />
              <span>Select Date & Time Slot</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                  Appointment Date *
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedTime('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBDAD7] text-sm text-[#102A3A] bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 tabular-nums"
                />
                <p className="text-[11px] text-[#64748B] mt-2">
                  Clinician hours: Monday to Saturday (09:00 AM – 06:00 PM IST)
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5 tabular-nums">
                  Open Time Slots ({selectedDate}) *
                </label>

                {slotsLoading ? (
                  <div className="p-6 text-center text-xs text-[#64748B]">
                    <div className="w-5 h-5 border-2 border-[#0D9488] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Checking specialist availability...
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-center text-xs text-amber-900">
                    <AlertCircle className="w-4 h-4 mx-auto text-amber-600 mb-1" />
                    {slotMessage || 'No available slots on this date. Please select another weekday.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto p-0.5">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`p-2.5 rounded-xl text-xs font-semibold border transition-colors text-center tabular-nums cursor-pointer ${
                          !slot.isAvailable
                            ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                            : selectedTime === slot.time
                            ? 'bg-[#102A3A] text-white border-[#102A3A]'
                            : 'bg-white text-[#102A3A] border-[#E2ECEA] hover:border-[#0D9488] hover:bg-[#F0FDFA]'
                        }`}
                      >
                        <Clock className="w-3 h-3 inline-block mr-1 opacity-75" />
                        {slot.time}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. PATIENT DETAILS */}
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-5 sm:p-6">
            <h3 className="text-sm font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] flex items-center gap-2 mb-5">
              <User className="w-4 h-4 text-[#0D9488]" />
              <span>Patient Information</span>
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBDAD7] text-sm text-[#172B3A] bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="tel"
                      required
                      inputMode="numeric"
                      maxLength={15}
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(limitMobileNumberInput(e.target.value))}
                      placeholder="9876543210"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBDAD7] text-sm text-[#172B3A] bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="email"
                    required
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="e.g. alex@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBDAD7] text-sm text-[#172B3A] bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#102A3A] mb-1.5">
                  Primary Symptoms or Goals (Optional)
                </label>
                <div className="relative">
                  <FileText className="w-4 h-4 absolute left-3.5 top-3 text-[#64748B]" />
                  <textarea
                    rows={3}
                    value={patientReason}
                    onChange={(e) => setPatientReason(e.target.value)}
                    placeholder="Briefly describe discomfort, affected joint, or recovery goal..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#CBDAD7] text-sm text-[#172B3A] bg-white focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. SUBMIT */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting || !selectedTime}
              className="w-full py-3.5 px-6 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-sm sm:text-[15px] font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Confirming Consultation...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#CCFBF1]" />
                  <span>Confirm Appointment</span>
                </>
              )}
            </button>
            <p className="text-center text-[11px] text-[#64748B] mt-3 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>Private clinical booking · No advance fee or card required</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
