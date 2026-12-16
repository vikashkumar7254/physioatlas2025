import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Video,
  Bell,
  User as UserIcon,
  Shield,
  FileText,
  CheckCircle2,
  AlertCircle,
  Download,
  KeyRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { Appointment } from '../types/index.js';
import { apiFetch, validatePasswordStrengthClient } from '../utils/apiClient.js';

interface PatientDashboardProps {
  onNavigate: (tab: string, meta?: any) => void;
  onOpenAuth: () => void;
  onJoinCall?: (appt: Appointment) => void;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({
  onNavigate,
  onOpenAuth,
  onJoinCall,
}) => {
  const { user, changePassword, notifications, markNotificationRead, refreshNotifications } =
    useAuth();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'appointments' | 'notifications' | 'profile'>(
    'appointments'
  );

  // Reschedule, Cancel, Details & Change Password Modal state
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [modalType, setModalType] = useState<
    'reschedule' | 'cancel' | 'details' | 'password' | null
  >(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Profile preferences & inline notice
  const [profileNotice, setProfileNotice] = useState('');

  const fetchAppointments = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const res = await apiFetch('/api/appointments/my');
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      }
    } catch (err) {
      console.error('Failed to fetch patient appointments:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchAppointments();
    } else {
      setLoading(false);
    }
  }, [user, fetchAppointments]);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7FAF9] py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#E2ECEA] p-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center mx-auto mb-4">
            <UserIcon className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
            Patient Portal Sign In
          </h2>
          <p className="text-xs text-[#64748B] mb-6">
            Please sign in with your patient account to access scheduled appointments, video rooms,
            and exercise summaries.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Sign In to Patient Portal
          </button>
        </div>
      </div>
    );
  }

  const upcomingAppointments = appointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'pending'
  );
  const pastAppointments = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'no-show'
  );

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppt || !rescheduleDate || !rescheduleTime) {
      setActionError('Please select a new date and time.');
      return;
    }

    setSubmitting(true);
    setActionError('');
    try {
      const res = await apiFetch(`/api/appointments/${selectedAppt.id}/reschedule`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newDate: rescheduleDate,
          newTime: rescheduleTime,
        }),
      });

      const data = await res.json();
      setSubmitting(false);

      if (res.ok) {
        setActionSuccess('Appointment successfully rescheduled.');
        setTimeout(() => {
          setModalType(null);
          setActionSuccess('');
          fetchAppointments();
          refreshNotifications();
        }, 1200);
      } else {
        setActionError(data.error || 'Failed to reschedule.');
      }
    } catch (err: any) {
      setSubmitting(false);
      setActionError(err.message || 'Server error.');
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppt) return;

    setSubmitting(true);
    setActionError('');
    try {
      const res = await apiFetch(`/api/appointments/${selectedAppt.id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: cancelReason || 'Cancelled by patient' }),
      });

      const data = await res.json();
      setSubmitting(false);

      if (res.ok) {
        setActionSuccess('Appointment cancelled.');
        setTimeout(() => {
          setModalType(null);
          setActionSuccess('');
          fetchAppointments();
          refreshNotifications();
        }, 1200);
      } else {
        setActionError(data.error || 'Failed to cancel appointment.');
      }
    } catch (err: any) {
      setSubmitting(false);
      setActionError(err.message || 'Server error.');
    }
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    const strengthError = validatePasswordStrengthClient(newPassword);
    if (strengthError) {
      setActionError(strengthError);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setActionError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await changePassword(currentPassword, newPassword);
    setSubmitting(false);

    if (res.success) {
      setActionSuccess('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => {
        setModalType(null);
        setActionSuccess('');
      }, 1200);
    } else {
      setActionError(res.error || 'Failed to update password.');
    }
  };

  const handleDownloadHealthRecord = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      patient: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
      appointments,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `physioatlas-health-record-${user.id}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    setProfileNotice('Personal Health Record JSON exported and downloaded.');
    setTimeout(() => setProfileNotice(''), 4000);
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Welcome Banner */}
        <div className="bg-[#102A3A] rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D9488]/20 text-[#F0FDFA] text-xs font-semibold mb-2">
              <Shield className="w-3.5 h-3.5 text-[#0D9488]" /> Secure Patient Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Plus_Jakarta_Sans']">
              Welcome back, {user.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              Manage your active rehabilitation plans, video rooms, and telehealth appointments.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="px-5 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-2 shadow-xs shrink-0 cursor-pointer"
          >
            <Calendar className="w-4 h-4" /> Book New Session
          </button>
        </div>

        {/* Dashboard Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E2ECEA] pb-2 mb-8 text-xs sm:text-sm font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer ${
              activeTab === 'appointments'
                ? 'bg-[#102A3A] text-white'
                : 'text-[#64748B] hover:bg-white'
            }`}
          >
            My Appointments ({appointments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'notifications'
                ? 'bg-[#102A3A] text-white'
                : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Care Notifications ({notifications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'profile' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Account & Privacy</span>
          </button>
        </div>

        {/* Tab 1: Appointments */}
        {activeTab === 'appointments' && (
          <div className="space-y-8">
            {/* Upcoming Appointments */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#0D9488]" />
                  Upcoming Consultations
                </h2>
                <span className="text-xs text-[#64748B]">
                  {upcomingAppointments.length} scheduled
                </span>
              </div>

              {loading ? (
                <div className="p-8 text-center text-xs text-[#64748B]">
                  Loading your appointments...
                </div>
              ) : upcomingAppointments.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E2ECEA] p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center mx-auto mb-3">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-sm text-[#102A3A]">No upcoming appointments</h3>
                  <p className="text-xs text-[#64748B] mt-1 mb-4">
                    You have no active consultations scheduled. Book a session to get your tailored
                    recovery plan.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('book')}
                    className="px-4 py-2 bg-[#0D9488] text-white rounded-xl text-xs font-semibold hover:bg-[#0F766E] cursor-pointer"
                  >
                    Schedule Consultation
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {upcomingAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="bg-white rounded-2xl border border-[#E2ECEA] p-5 shadow-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-mono text-[11px] font-bold text-[#0D9488] bg-[#F0FDFA] px-2 py-0.5 rounded">
                            {appt.referenceNumber}
                          </span>
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                              appt.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {appt.status}
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-[#102A3A] mb-1">
                          {appt.serviceName}
                        </h3>
                        <div className="text-xs text-[#0D9488] font-semibold mb-3">
                          Practitioner: {appt.physiotherapistName}
                        </div>

                        <div className="space-y-1.5 text-xs text-[#64748B] bg-[#F7FAF9] p-3 rounded-xl border border-[#E2ECEA] mb-4">
                          <div className="flex items-center gap-2 text-[#102A3A] font-medium">
                            <Clock className="w-3.5 h-3.5 text-[#0D9488]" />
                            <span>
                              {appt.date} at {appt.time} ({appt.durationMinutes} min)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Video className="w-3.5 h-3.5 text-[#0D9488]" />
                            <span>
                              Format:{' '}
                              {appt.consultationType === 'video' ? 'Video Telehealth' : 'In-Person'}
                            </span>
                          </div>
                          {appt.patientNotes && (
                            <div className="text-[11px] text-slate-500 pt-1 line-clamp-2">
                              Reason: {appt.patientNotes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        {appt.consultationType === 'video' && onJoinCall && (
                          <button
                            type="button"
                            onClick={() => onJoinCall(appt)}
                            className="px-3.5 py-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition shadow-xs cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Join Video Call</span>
                          </button>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAppt(appt);
                              setRescheduleDate(appt.date);
                              setRescheduleTime(appt.time);
                              setActionError('');
                              setActionSuccess('');
                              setModalType('reschedule');
                            }}
                            className="px-2.5 py-1.5 border border-[#E2ECEA] hover:bg-[#F0FDFA] text-xs font-medium text-[#102A3A] rounded-lg transition cursor-pointer"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAppt(appt);
                              setCancelReason('');
                              setActionError('');
                              setActionSuccess('');
                              setModalType('cancel');
                            }}
                            className="px-2.5 py-1.5 border border-red-200 hover:bg-red-50 text-xs font-medium text-red-600 rounded-lg transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Past Appointments */}
            <div>
              <h2 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-slate-400" />
                Consultation History
              </h2>

              {pastAppointments.length === 0 ? (
                <div className="p-4 bg-white rounded-xl border border-[#E2ECEA] text-xs text-[#64748B]">
                  No past consultation history recorded yet.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#E2ECEA] overflow-hidden shadow-xs">
                  <div className="divide-y divide-slate-100 text-xs">
                    {pastAppointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="p-4 sm:flex items-center justify-between hover:bg-[#F7FAF9] transition"
                      >
                        <div className="space-y-1 mb-2 sm:mb-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#102A3A]">{appt.serviceName}</span>
                            <span className="text-[10px] font-mono text-[#64748B]">
                              ({appt.referenceNumber})
                            </span>
                            <span
                              className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                                appt.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {appt.status}
                            </span>
                          </div>
                          <div className="text-[#64748B]">
                            {appt.date} with {appt.physiotherapistName}
                          </div>
                          {appt.clinicalNotes && (
                            <div className="p-2 bg-[#F0FDFA]/60 rounded text-[11px] text-[#102A3A] max-w-xl">
                              <strong className="text-[#0D9488]">Rehab Notes:</strong>{' '}
                              {appt.clinicalNotes}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAppt(appt);
                            setModalType('details');
                          }}
                          className="px-3 py-1.5 border border-[#E2ECEA] text-xs font-semibold rounded-lg text-[#102A3A] hover:bg-white cursor-pointer"
                        >
                          View Summary
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Notifications */}
        {activeTab === 'notifications' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h2 className="font-bold text-base text-[#102A3A]">Care & System Notifications</h2>
              <span className="text-xs text-[#64748B]">
                {notifications.filter((n) => !n.read).length} unread
              </span>
            </div>

            {notifications.length === 0 ? (
              <div className="text-center py-8 text-xs text-[#64748B]">
                No notifications to display.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3 px-2 rounded-lg flex items-start justify-between gap-4 transition ${
                      !n.read ? 'bg-[#F0FDFA]' : ''
                    }`}
                  >
                    <div>
                      <div className="font-bold text-[#102A3A] flex items-center gap-2">
                        <span>{n.title}</span>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-[#0D9488]" />}
                      </div>
                      <p className="text-[#64748B] mt-0.5">{n.message}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[11px] text-[#0D9488] hover:underline shrink-0 font-medium cursor-pointer"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Profile & Settings */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 sm:p-8 shadow-xs space-y-6">
            <h2 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] pb-3 border-b border-slate-100">
              Patient Account & Communication Preferences
            </h2>

            {profileNotice && (
              <div className="p-3 bg-[#F0FDFA] border border-[#CCFBF1] text-[#0F766E] rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0D9488]" />
                <span>{profileNotice}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-[#F7FAF9] rounded-xl border border-[#E2ECEA]">
                <span className="text-[#64748B] block">Full Name:</span>
                <span className="font-bold text-[#102A3A] text-sm">{user.name}</span>
              </div>
              <div className="p-3 bg-[#F7FAF9] rounded-xl border border-[#E2ECEA]">
                <span className="text-[#64748B] block">Registered Email:</span>
                <span className="font-bold text-[#102A3A] text-sm">{user.email}</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-[#102A3A] uppercase tracking-wider">
                Appointment Updates
              </h3>
              <p className="text-xs leading-relaxed text-[#64748B]">
                Email and SMS reminders are not configured yet. Contact the clinic if you need an
                appointment update.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActionError('');
                  setActionSuccess('');
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                  setModalType('password');
                }}
                className="inline-flex items-center gap-1.5 text-[#0D9488] font-semibold hover:underline cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change Account Password</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadHealthRecord}
                className="inline-flex items-center gap-1.5 text-[#102A3A] font-semibold hover:text-[#0D9488] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Health Record (JSON)</span>
              </button>
            </div>
          </div>
        )}

        {/* Modal: Reschedule Appointment */}
        {modalType === 'reschedule' && selectedAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6">
              <h3 className="font-bold text-base text-[#102A3A] mb-1">
                Reschedule Appointment ({selectedAppt.referenceNumber})
              </h3>
              <p className="text-xs text-[#64748B] mb-4">
                Current slot: {selectedAppt.date} at {selectedAppt.time}
              </p>

              {actionError && (
                <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-xs rounded border border-red-200 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}
              {actionSuccess && (
                <div className="mb-3 p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200">
                  {actionSuccess}
                </div>
              )}

              <form onSubmit={handleRescheduleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">New Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    required
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">New Time Slot</label>
                  <select
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring bg-white"
                  >
                    <option value="">Select a time</option>
                    <option value="09:00">09:00 AM</option>
                    <option value="09:45">09:45 AM</option>
                    <option value="10:30">10:30 AM</option>
                    <option value="11:15">11:15 AM</option>
                    <option value="14:00">02:00 PM</option>
                    <option value="14:45">02:45 PM</option>
                    <option value="15:30">03:30 PM</option>
                    <option value="16:15">04:15 PM</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 border border-[#E2ECEA] rounded-lg text-[#64748B] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#0D9488] text-white rounded-lg font-semibold hover:bg-[#0F766E] cursor-pointer"
                  >
                    {submitting ? 'Updating...' : 'Save New Slot'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Cancel Appointment */}
        {modalType === 'cancel' && selectedAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6">
              <h3 className="font-bold text-base text-red-600 mb-1">
                Cancel Consultation ({selectedAppt.referenceNumber})
              </h3>
              <p className="text-xs text-[#64748B] mb-4">
                Are you sure you want to cancel your session with{' '}
                {selectedAppt.physiotherapistName} on {selectedAppt.date} at {selectedAppt.time}?
              </p>

              {actionError && (
                <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-xs rounded border border-red-200">
                  {actionError}
                </div>
              )}
              {actionSuccess && (
                <div className="mb-3 p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200">
                  {actionSuccess}
                </div>
              )}

              <form onSubmit={handleCancelSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Reason for Cancellation (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="e.g. Work schedule conflict, symptoms resolved..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 text-[11px]">
                  <strong>Before cancelling:</strong> Contact the clinic to confirm any applicable
                  cancellation terms.
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 border border-[#E2ECEA] rounded-lg text-[#64748B] hover:bg-slate-50 cursor-pointer"
                  >
                    Keep Appointment
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 cursor-pointer"
                  >
                    {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Change Password */}
        {modalType === 'password' && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6">
              <h3 className="font-bold text-base text-[#102A3A] mb-1">Change Account Password</h3>
              <p className="text-xs text-[#64748B] mb-4">
                Updating your password signs out older active sessions automatically.
              </p>

              {actionError && (
                <div className="mb-3 p-2.5 bg-red-50 text-red-700 text-xs rounded border border-red-200">
                  {actionError}
                </div>
              )}
              {actionSuccess && (
                <div className="mb-3 p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded border border-emerald-200">
                  {actionSuccess}
                </div>
              )}

              <form onSubmit={handlePasswordChangeSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 8 chars (upper, lower, digit, symbol)"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 border border-[#E2ECEA] rounded-lg text-[#64748B] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-lg font-semibold cursor-pointer"
                  >
                    {submitting ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: View Summary */}
        {modalType === 'details' && selectedAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E2ECEA] shadow-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-base text-[#102A3A]">
                  Appointment Record: {selectedAppt.referenceNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="text-slate-400 hover:text-black cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#F7FAF9] rounded-xl border border-[#E2ECEA] space-y-1">
                  <div>
                    <strong>Service:</strong> {selectedAppt.serviceName}
                  </div>
                  <div>
                    <strong>Clinician:</strong> {selectedAppt.physiotherapistName}
                  </div>
                  <div>
                    <strong>Date & Time:</strong> {selectedAppt.date} at {selectedAppt.time}
                  </div>
                  <div>
                    <strong>Status:</strong> {selectedAppt.status}
                  </div>
                </div>

                {selectedAppt.clinicalNotes ? (
                  <div className="p-4 bg-[#F0FDFA] rounded-xl border border-[#CCFBF1] space-y-1">
                    <div className="font-bold text-[#0D9488] flex items-center gap-1.5">
                      <FileText className="w-4 h-4" /> Clinician Rehabilitation Summary
                    </div>
                    <p className="text-slate-800 leading-relaxed">{selectedAppt.clinicalNotes}</p>
                  </div>
                ) : (
                  <div className="text-[#64748B] italic">
                    No clinical summary notes filed yet for this session.
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 text-right">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 bg-[#102A3A] text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
