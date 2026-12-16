import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  Video,
  FileText,
  CheckCircle,
  Shield,
  Stethoscope,
  Edit,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { Appointment } from '../types/index.js';
import { apiFetch } from '../utils/apiClient.js';

interface PhysioDashboardProps {
  onNavigate: (tab: string, meta?: any) => void;
  onOpenAuth: () => void;
  onJoinCall?: (appt: Appointment) => void;
}

export const PhysioDashboard: React.FC<PhysioDashboardProps> = ({
  onOpenAuth,
  onJoinCall,
}) => {
  const { user } = useAuth();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [submittingNotes, setSubmittingNotes] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<string>('');

  const fetchAppointments = useCallback(async () => {
    if (!user || user.role !== 'physiotherapist') return;
    try {
      setLoading(true);
      const res = await apiFetch('/api/appointments/my');
      if (res.ok) {
        const data = await res.json();
        setAppointments(data);
      }
    } catch (err) {
      console.error('Failed to fetch physio appointments:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user && user.role === 'physiotherapist') {
      fetchAppointments();
    } else {
      setLoading(false);
    }
  }, [user, fetchAppointments]);

  if (!user || user.role !== 'physiotherapist') {
    return (
      <div className="min-h-screen bg-[#F7FAF9] py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#E2ECEA] p-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <Stethoscope className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
            Physiotherapist Clinical Portal
          </h2>
          <p className="text-xs text-[#64748B] mb-6">
            Authorized clinician credentials required. Sign in with your staff physiotherapist
            account provisioned by your clinic administrator.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Sign In to Clinician Portal
          </button>
        </div>
      </div>
    );
  }

  const handleUpdateStatus = async (apptId: string, status: string) => {
    try {
      const res = await apiFetch(`/api/appointments/${apptId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setStatusMessage(`Appointment updated to ${status}.`);
        setTimeout(() => setStatusMessage(''), 3000);
        fetchAppointments();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppt) return;

    setSubmittingNotes(true);
    try {
      const res = await apiFetch(`/api/appointments/${selectedAppt.id}/notes`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ clinicalNotes }),
      });

      setSubmittingNotes(false);
      if (res.ok) {
        setNotesModalOpen(false);
        fetchAppointments();
      }
    } catch (err) {
      setSubmittingNotes(false);
      console.error('Failed to save notes:', err);
    }
  };

  const filtered = appointments.filter((a) => {
    return statusFilter === 'all' || a.status === statusFilter;
  });

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Clinician Header */}
        <div className="bg-[#102A3A] rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#0D9488] text-white flex items-center justify-center font-bold text-2xl shadow-inner shrink-0">
                Dr
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0D9488]/30 text-[#F0FDFA] text-[10px] font-semibold uppercase mb-1">
                  <Shield className="w-3 h-3 text-[#0D9488]" /> Licensed Telehealth Practitioner
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold font-['Plus_Jakarta_Sans']">
                  {user.name}
                </h1>
                <p className="text-xs text-[#CBD5E1]">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#0A1E2D] p-3 rounded-2xl border border-white/10 text-xs">
              <div className="text-center px-3 border-r border-white/10">
                <span className="text-[10px] text-slate-400 block uppercase">Patients</span>
                <span className="font-bold text-base text-white">{appointments.length}</span>
              </div>
              <div className="text-center px-3">
                <span className="text-[10px] text-slate-400 block uppercase">Status</span>
                <span className="font-bold text-base text-[#0D9488]">Active</span>
              </div>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="mb-6 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Toolbar: Filters */}
        <div className="bg-white p-4 rounded-2xl border border-[#E2ECEA] shadow-xs mb-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-[#102A3A]">Filter Schedule:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E2ECEA] bg-white focus-ring font-medium"
            >
              <option value="all">All Statuses ({appointments.length})</option>
              <option value="pending">Pending Requests</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed Sessions</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="text-[#64748B]">
            Showing <strong>{filtered.length}</strong> clinical consultations
          </div>
        </div>

        {/* Appointments Roster */}
        <div className="space-y-4">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#64748B]">
              Loading clinical roster...
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2ECEA] p-12 text-center text-xs text-[#64748B]">
              No appointments found matching current filters.
            </div>
          ) : (
            filtered.map((appt) => (
              <div
                key={appt.id}
                className="bg-white rounded-2xl border border-[#E2ECEA] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#0D9488] bg-[#F0FDFA] px-2 py-0.5 rounded">
                      {appt.referenceNumber}
                    </span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${
                        appt.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : appt.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : appt.status === 'completed'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {appt.status}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {appt.consultationType === 'video' ? 'Video Telehealth' : 'In-Person'}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-[#102A3A]">{appt.serviceName}</h3>

                  <div className="text-xs text-[#172B3A] flex flex-wrap items-center gap-4">
                    <span>
                      <strong>Patient:</strong> {appt.patientName} ({appt.patientEmail})
                    </span>
                    <span>
                      <strong>Phone:</strong> {appt.patientPhone}
                    </span>
                    <span className="flex items-center gap-1 text-[#0D9488] font-semibold">
                      <Clock className="w-3.5 h-3.5" /> {appt.date} at {appt.time} (
                      {appt.durationMinutes} min)
                    </span>
                  </div>

                  {appt.patientNotes && (
                    <div className="p-2.5 bg-[#F7FAF9] rounded-lg border border-[#E2ECEA] text-[11px] text-[#64748B] max-w-2xl">
                      <strong className="text-[#102A3A]">Patient Chief Complaint:</strong>{' '}
                      {appt.patientNotes}
                    </div>
                  )}

                  {appt.clinicalNotes && (
                    <div className="p-2.5 bg-[#F0FDFA] rounded-lg border border-[#CCFBF1] text-[11px] text-[#102A3A] max-w-2xl">
                      <strong className="text-[#0D9488]">Private Clinical Rehab Notes:</strong>{' '}
                      {appt.clinicalNotes}
                    </div>
                  )}
                </div>

                {/* Clinician Action Buttons */}
                <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  {appt.consultationType === 'video' && onJoinCall && (
                    <button
                      type="button"
                      onClick={() => onJoinCall(appt)}
                      className="px-3.5 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Launch Room</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAppt(appt);
                      setClinicalNotes(appt.clinicalNotes || '');
                      setNotesModalOpen(true);
                    }}
                    className="px-3 py-2 border border-[#E2ECEA] hover:bg-[#F7FAF9] text-xs font-medium text-[#102A3A] rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>Clinical Notes</span>
                  </button>

                  {appt.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(appt.id, 'confirmed')}
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Confirm
                    </button>
                  )}

                  {appt.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(appt.id, 'completed')}
                      className="px-3 py-2 bg-[#102A3A] hover:bg-[#16384D] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal: Private Clinical Notes Editor */}
        {notesModalOpen && selectedAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E2ECEA] shadow-2xl p-6">
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0D9488]" />
                  <h3 className="font-bold text-base text-[#102A3A]">
                    Rehabilitation Clinical Notes
                  </h3>
                </div>
                <span className="font-mono text-xs font-bold text-[#0D9488]">
                  {selectedAppt.referenceNumber}
                </span>
              </div>

              <p className="text-xs text-[#64748B] mb-4">
                Patient: <strong>{selectedAppt.patientName}</strong> • {selectedAppt.serviceName}
              </p>

              <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 text-[11px] mb-3">
                <Shield className="w-3.5 h-3.5 inline mr-1 text-blue-600" />
                These notes are access-controlled and visible in the patient&apos;s care summary.
              </div>

              <form onSubmit={handleSaveNotes} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Therapeutic Findings & Exercise Prescriptions
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Enter range of motion findings, pain scale (0-10), load tolerance, prescribed exercises with sets/reps, and scheduled follow-up..."
                    className="w-full p-3 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setNotesModalOpen(false)}
                    className="px-4 py-2 border border-[#E2ECEA] rounded-lg text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingNotes}
                    className="px-4 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-lg font-semibold cursor-pointer"
                  >
                    {submittingNotes ? 'Saving...' : 'Save Clinical Notes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
