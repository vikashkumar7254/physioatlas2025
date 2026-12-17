import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  Activity,
  Settings,
  Search,
  Filter,
  Eye,
  Building,
  Save,
  Check,
  Stethoscope,
  Plus,
  Upload,
  Trash2,
  Edit,
  X,
  AlertCircle,
  Image as ImageIcon,
  Sparkles,
  UserPlus,
  ArrowRight,
  RefreshCw,
  FolderPlus,
  Layers,
  Phone,
  Mail,
  Shield,
  Shuffle,
  Ban,
  CheckCircle2,
  KeyRound,
  Copy,
  MessageSquareText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { AdminStats, Appointment, AuditLog, Physiotherapist, Service } from '../types/index.js';
import { apiFetch, validatePasswordStrengthClient } from '../utils/apiClient.js';
import {
  isValidEmail,
  isValidMobileNumber,
  isValidPhone,
  isValidPersonName,
  limitMobileNumberInput,
  validateClinicianSchedule,
} from '../utils/inputValidation.js';

interface AdminDashboardProps {
  onNavigate: (tab: string, meta?: any) => void;
  onOpenAuth: () => void;
  onPhysiosUpdated?: () => void;
  onServicesUpdated?: () => void;
}

const SERVICE_PRESET_IMAGES = [
  { label: 'Knee & Joint', url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80' },
  { label: 'Spine & Back', url: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80' },
  { label: 'Shoulder & Arm', url: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=800&q=80' },
  { label: 'Athletic Rehab', url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80' },
  { label: 'Desk Ergonomics', url: 'https://images.unsplash.com/photo-1527689368864-3a821dbccc34?auto=format&fit=crop&w=800&q=80' },
  { label: 'Senior Balance', url: 'https://images.unsplash.com/photo-1573497620053-ea5300f94f21?auto=format&fit=crop&w=800&q=80' },
  { label: 'Full Body Assessment', url: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=800&q=80' },
  { label: 'Video Follow-Up', url: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=800&q=80' },
];

interface ContactSubmission {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigate,
  onOpenAuth,
  onPhysiosUpdated,
  onServicesUpdated,
}) => {
  const { user, adminSetupRequired } = useAuth();

  const [activeTab, setActiveTab] = useState<
    'overview' | 'services' | 'appointments' | 'physios' | 'users' | 'inbox' | 'audit' | 'settings'
  >('overview');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [physios, setPhysios] = useState<Physiotherapist[]>([]);
  const [servicesList, setServicesList] = useState<Service[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [contactSubmissions, setContactSubmissions] = useState<ContactSubmission[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Appointment Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');

  // Appointment Reassignment Modal
  const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
  const [reassignAppt, setReassignAppt] = useState<Appointment | null>(null);
  const [targetDoctorId, setTargetDoctorId] = useState('');
  const [isReassigning, setIsReassigning] = useState(false);

  // Settings update state
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // --- Doctor Modal State ---
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [editingPhysioId, setEditingPhysioId] = useState<string | null>(null);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');
  const [isSubmittingDoctor, setIsSubmittingDoctor] = useState(false);
  const [restoringPhysioId, setRestoringPhysioId] = useState<string | null>(null);

  // Doctor Form Fields
  const [docName, setDocName] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docLicense, setDocLicense] = useState('');
  const [docEducation, setDocEducation] = useState('');
  const [docExperienceYears, setDocExperienceYears] = useState<number>(0);
  const [docBio, setDocBio] = useState('');
  const [docSpecialtiesText, setDocSpecialtiesText] = useState('');
  const [docPhotoUrl, setDocPhotoUrl] = useState('');
  const [docImagePreview, setDocImagePreview] = useState<string | null>(null);

  // Schedule fields
  const [docWorkDays, setDocWorkDays] = useState<number[]>([]);
  const [docStartTime, setDocStartTime] = useState('');
  const [docEndTime, setDocEndTime] = useState('');
  const [docBreakStart, setDocBreakStart] = useState('');
  const [docBreakEnd, setDocBreakEnd] = useState('');

  // --- Service Modal State ---
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceName, setServiceName] = useState('');
  const [serviceCategory, setServiceCategory] = useState('');
  const [serviceDuration, setServiceDuration] = useState(45);
  const [serviceShortDesc, setServiceShortDesc] = useState('');
  const [serviceFullDesc, setServiceFullDesc] = useState('');
  const [serviceBenefitsText, setServiceBenefitsText] = useState('');
  const [serviceInvolvesText, setServiceInvolvesText] = useState('');
  const [serviceSafetyNotice, setServiceSafetyNotice] = useState('');
  const [serviceImageUrl, setServiceImageUrl] = useState('');
  const [serviceIsPopular, setServiceIsPopular] = useState(false);
  const [isSubmittingService, setIsSubmittingService] = useState(false);
  const [serviceModalError, setServiceModalError] = useState('');

  // --- User / Staff Modal State ---
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserRole, setNewUserRole] = useState<'patient' | 'admin'>('patient');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [isSubmittingUser, setIsSubmittingUser] = useState(false);
  const [userModalError, setUserModalError] = useState('');
  const [isUpdatingUserAction, setIsUpdatingUserAction] = useState(false);

  // --- Edit User, Reset Code, & Confirm Dialog State ---
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserRole, setEditUserRole] = useState<'patient' | 'physiotherapist' | 'admin'>('patient');
  const [editUserStatus, setEditUserStatus] = useState<'active' | 'blocked'>('active');
  const [editUserError, setEditUserError] = useState('');
  const [isSavingUserEdit, setIsSavingUserEdit] = useState(false);

  const [resetCodeResult, setResetCodeResult] = useState<{
    email: string;
    resetToken: string;
    expiresAt: string;
  } | null>(null);
  const [copiedResetCode, setCopiedResetCode] = useState(false);

  const [bannerMessage, setBannerMessage] = useState<{
    type: 'pending' | 'success' | 'error';
    text: string;
  } | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const serviceFileInputRef = useRef<HTMLInputElement>(null);
  const bannerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showBanner = (type: 'pending' | 'success' | 'error', text: string) => {
    if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current);
    setBannerMessage({ type, text });
    bannerTimeoutRef.current =
      type === 'pending'
        ? null
        : setTimeout(() => setBannerMessage((prev) => (prev?.text === text ? null : prev)), 5000);
  };

  useEffect(
    () => () => {
      if (bannerTimeoutRef.current) clearTimeout(bannerTimeoutRef.current);
    },
    []
  );

  const fetchAdminData = async () => {
    if (!user || user.role !== 'admin') return false;
    try {
      setLoading(true);

      const [statsRes, apptsRes, physiosRes, servicesRes, usersRes, contactsRes, auditRes, settingsRes] =
        await Promise.all([
          apiFetch('/api/admin/stats'),
          apiFetch('/api/admin/appointments'),
          apiFetch('/api/admin/physiotherapists'),
          apiFetch('/api/services'),
          apiFetch('/api/admin/users'),
          apiFetch('/api/admin/contact-submissions'),
          apiFetch('/api/admin/audit-logs'),
          apiFetch('/api/admin/settings'),
        ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (apptsRes.ok) setAppointments(await apptsRes.json());
      if (physiosRes.ok) {
        setPhysios(await physiosRes.json());
      } else {
        showBanner(
          'error',
          physiosRes.status === 401 || physiosRes.status === 403
            ? 'Admin session expired or access denied. Sign in again.'
            : `Could not load clinician roster (server returned ${physiosRes.status}).`
        );
      }
      if (servicesRes.ok) setServicesList(await servicesRes.json());
      if (usersRes.ok) setUsersList(await usersRes.json());
      if (contactsRes.ok) setContactSubmissions(await contactsRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
      if (settingsRes.ok) {
        const settings = await settingsRes.json();
        setSettings({
          ...settings,
          phone: settings.phone ? limitMobileNumberInput(settings.phone) : '',
        });
      }
      const refreshed =
        statsRes.ok &&
        apptsRes.ok &&
        physiosRes.ok &&
        servicesRes.ok &&
        usersRes.ok &&
        contactsRes.ok &&
        auditRes.ok &&
        settingsRes.ok;
      if (!refreshed && physiosRes.ok) {
        showBanner('error', 'Some admin data could not be refreshed. Please use Refresh and try again.');
      }
      return refreshed;
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showBanner('error', 'Could not reach the admin API. Check the deployment and network, then refresh.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const refreshAfterMutation = async (successMessage: string) => {
    if (await fetchAdminData()) {
      showBanner('success', successMessage);
    } else {
      showBanner('error', 'Your change was saved, but the dashboard could not refresh. Please use Refresh.');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAdminData();
    } else {
      setLoading(false);
    }
  }, [user?.id, user?.role, activeTab]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#F7FAF9] py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#E2ECEA] p-8 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] mb-2">
            Clinical Administration Portal
          </h2>
          <p className="text-xs text-[#64748B] mb-6">
            {adminSetupRequired
              ? 'First-time deployment detected. Configure your primary administrator password to unlock this command center.'
              : 'Administrator privileges required. Please sign in with an authorized administrator account.'}
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            {adminSetupRequired ? 'Set Initial Admin Password' : 'Administrator Sign In'}
          </button>
        </div>
      </div>
    );
  }

  // --- Doctor Form Helpers ---
  const processImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 600;
          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.88);
            setDocImagePreview(compressed);
            setDocPhotoUrl(compressed);
          } else {
            setDocImagePreview(rawDataUrl);
            setDocPhotoUrl(rawDataUrl);
          }
        } catch (e) {
          setDocImagePreview(rawDataUrl);
          setDocPhotoUrl(rawDataUrl);
        }
      };
      img.onerror = () => {
        setDocImagePreview(rawDataUrl);
        setDocPhotoUrl(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const openAddDoctorModal = () => {
    setEditingPhysioId(null);
    setDocName('');
    setDocEmail('');
    setDocPhone('');
    setDocTitle('');
    setDocLicense('');
    setDocEducation('');
    setDocExperienceYears(0);
    setDocBio('');
    setDocSpecialtiesText('');
    setDocPhotoUrl('');
    setDocImagePreview(null);
    setDocWorkDays([]);
    setDocStartTime('');
    setDocEndTime('');
    setDocBreakStart('');
    setDocBreakEnd('');
    setModalError('');
    setModalSuccess('');
    setIsDoctorModalOpen(true);
  };

  const openEditDoctorModal = (physio: Physiotherapist) => {
    setEditingPhysioId(physio.id);
    setDocName(physio.name);
    setDocEmail(physio.email);
    setDocPhone(physio.phone ? limitMobileNumberInput(physio.phone) : '');
    setDocTitle(physio.title);
    setDocLicense(physio.licenseNumber);
    setDocEducation(physio.education);
    setDocExperienceYears(physio.experienceYears);
    setDocBio(physio.bio);
    setDocSpecialtiesText(physio.specialties.join(', '));
    setDocPhotoUrl(physio.photoUrl);
    setDocImagePreview(physio.photoUrl);
    setDocWorkDays(physio.schedule?.workDays || []);
    setDocStartTime(physio.schedule?.startTime || '');
    setDocEndTime(physio.schedule?.endTime || '');
    setDocBreakStart(physio.schedule?.breakStart || '');
    setDocBreakEnd(physio.schedule?.breakEnd || '');
    setModalError('');
    setModalSuccess('');
    setIsDoctorModalOpen(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');
    const specialtiesArray = docSpecialtiesText
      .split(',')
      .map((specialty) => specialty.trim())
      .filter((specialty) => specialty.length > 0);
    const schedule = {
      workDays: docWorkDays,
      startTime: docStartTime,
      endTime: docEndTime,
      breakStart: docBreakStart,
      breakEnd: docBreakEnd,
    };

    if (!isValidPersonName(docName)) {
      setModalError('Enter the clinician’s full name (2 to 120 characters).');
      return;
    }
    if (!isValidEmail(docEmail)) {
      setModalError('Enter a valid email address.');
      return;
    }
    if (!isValidMobileNumber(docPhone)) {
      setModalError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (docTitle.trim().length < 2) {
      setModalError('Enter a valid clinical title.');
      return;
    }
    if (!docLicense.trim() || docLicense.trim().length > 80) {
      setModalError('Enter a valid registration or license number.');
      return;
    }
    if (!Number.isInteger(Number(docExperienceYears)) || Number(docExperienceYears) < 0 || Number(docExperienceYears) > 60) {
      setModalError('Years of experience must be a whole number from 0 to 60.');
      return;
    }
    const scheduleError = validateClinicianSchedule(schedule);
    if (scheduleError) {
      setModalError(scheduleError);
      return;
    }

    const payload = {
      name: docName.trim(),
      email: docEmail.trim().toLowerCase(),
      phone: docPhone.trim(),
      title: docTitle.trim(),
      bio: docBio,
      licenseNumber: docLicense.trim(),
      specialties: specialtiesArray,
      experienceYears: Number(docExperienceYears),
      education: docEducation,
      photoUrl: docPhotoUrl,
      schedule,
    };

    setIsSubmittingDoctor(true);
    showBanner('pending', editingPhysioId ? 'Updating clinician profile…' : 'Creating clinician profile…');
    try {
      const url = editingPhysioId
        ? `/api/admin/physiotherapists/${editingPhysioId}`
        : '/api/admin/physiotherapists';
      const method = editingPhysioId ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        const message = editingPhysioId ? 'Clinician profile updated.' : 'Clinician profile created.';
        setModalSuccess(message);
        if (onPhysiosUpdated) onPhysiosUpdated();
        await refreshAfterMutation(message);
        setTimeout(() => {
          setIsDoctorModalOpen(false);
        }, 1200);
      } else {
        const errorMessage =
          data?.error ||
          `Could not save clinician details (server returned ${res.status}). If this is an access error, sign in again.`;
        setModalError(errorMessage);
        showBanner('error', errorMessage);
      }
    } catch (err: any) {
      const errorMessage =
        err instanceof TypeError
          ? 'Could not reach the server. Check that the latest Vercel deployment is Ready, then try again.'
          : err?.message || 'The server request failed while saving the clinician.';
      setModalError(errorMessage);
      showBanner('error', errorMessage);
    } finally {
      setIsSubmittingDoctor(false);
    }
  };

  const handleDeleteDoctor = (id: string, name: string) => {
    setConfirmDialog({
      title: 'Deactivate Clinical Staff Member',
      message: `Deactivate ${name}? Their profile and history will be retained for audit records, but they will no longer be able to sign in or appear publicly. Active appointments must be reassigned or cancelled first.`,
      confirmLabel: 'Deactivate Doctor',
      onConfirm: async () => {
        showBanner('pending', `Deactivating ${name}…`);
        try {
          const res = await apiFetch(`/api/admin/physiotherapists/${id}`, {
            method: 'DELETE',
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            showBanner(
              'error',
              data?.error || `Could not deactivate doctor (server returned ${res.status}).`
            );
            return;
          }
          if (onPhysiosUpdated) onPhysiosUpdated();
          await refreshAfterMutation(`${name} deactivated. Profile and audit history were retained.`);
        } catch {
          showBanner('error', 'Could not reach the server. Doctor was not deactivated; please try again.');
        }
      },
    });
  };

  const handleRestoreDoctor = async (id: string, name: string) => {
    setRestoringPhysioId(id);
    showBanner('pending', `Restoring ${name}…`);
    try {
      const res = await apiFetch(`/api/admin/physiotherapists/${id}/restore`, {
        method: 'PATCH',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        showBanner('error', data?.error || `Could not restore doctor (server returned ${res.status}).`);
        return;
      }
      if (onPhysiosUpdated) onPhysiosUpdated();
      await refreshAfterMutation(`${name} restored. Review their profile and schedule before bookings.`);
    } catch {
      showBanner('error', 'Could not reach the server. Doctor was not restored; please try again.');
    } finally {
      setRestoringPhysioId(null);
    }
  };

  // --- Service Modal Helpers ---
  const openAddServiceModal = () => {
    setEditingServiceId(null);
    setServiceName('');
    setServiceCategory('');
    setServiceDuration(45);
    setServiceShortDesc('');
    setServiceFullDesc('');
    setServiceBenefitsText('');
    setServiceInvolvesText('');
    setServiceSafetyNotice('');
    setServiceImageUrl('');
    setServiceIsPopular(false);
    setServiceModalError('');
    setIsServiceModalOpen(true);
  };

  const openEditServiceModal = (service: Service) => {
    setEditingServiceId(service.id);
    setServiceName(service.name);
    setServiceCategory(service.category);
    setServiceDuration(service.durationMinutes);
    setServiceShortDesc(service.shortDescription);
    setServiceFullDesc(service.fullDescription);
    setServiceBenefitsText(service.whoMayBenefit.join(', '));
    setServiceInvolvesText(service.consultationInvolves.join(', '));
    setServiceSafetyNotice(service.safetyNotice);
    setServiceImageUrl(service.imageUrl || '');
    setServiceIsPopular(service.isPopular);
    setServiceModalError('');
    setIsServiceModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setServiceModalError('');
    if (serviceName.trim().length < 2 || serviceName.trim().length > 140) {
      setServiceModalError('Service name must be between 2 and 140 characters.');
      return;
    }
    if (serviceCategory.trim().length < 2 || serviceCategory.trim().length > 80) {
      setServiceModalError('Category must be between 2 and 80 characters.');
      return;
    }
    if (!Number.isInteger(Number(serviceDuration)) || Number(serviceDuration) < 15 || Number(serviceDuration) > 180) {
      setServiceModalError('Duration must be a whole number between 15 and 180 minutes.');
      return;
    }
    if (!serviceShortDesc.trim() || serviceShortDesc.trim().length > 400) {
      setServiceModalError('Enter a short description (up to 400 characters).');
      return;
    }
    setIsSubmittingService(true);
    showBanner('pending', editingServiceId ? 'Updating service…' : 'Creating service…');

    try {
      const benefitsArray = serviceBenefitsText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      const involvesArray = serviceInvolvesText
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      const payload = {
        name: serviceName,
        category: serviceCategory,
        durationMinutes: Number(serviceDuration),
        shortDescription: serviceShortDesc,
        fullDescription: serviceFullDesc || serviceShortDesc,
        whoMayBenefit: benefitsArray,
        consultationInvolves: involvesArray,
        safetyNotice: serviceSafetyNotice,
        imageUrl: serviceImageUrl,
        isPopular: serviceIsPopular,
      };

      const url = editingServiceId ? `/api/admin/services/${editingServiceId}` : '/api/admin/services';
      const method = editingServiceId ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        setIsServiceModalOpen(false);
        if (onServicesUpdated) onServicesUpdated();
        await refreshAfterMutation(editingServiceId ? 'Service updated.' : 'Clinical service created.');
      } else {
        const errorMessage = data?.error || `Could not save service (server returned ${res.status}).`;
        setServiceModalError(errorMessage);
        showBanner('error', errorMessage);
      }
    } catch (err: any) {
      const errorMessage =
        err instanceof TypeError
          ? 'Could not reach the server. Check the deployment and network, then try again.'
          : err?.message || 'Failed to save service.';
      setServiceModalError(errorMessage);
      showBanner('error', errorMessage);
    } finally {
      setIsSubmittingService(false);
    }
  };

  const handleDeleteService = (service: Service) => {
    setConfirmDialog({
      title: 'Delete Clinical Service',
      message: `Are you sure you want to delete "${service.name}" from the clinical services catalog?`,
      confirmLabel: 'Delete Service',
      onConfirm: async () => {
        showBanner('pending', `Deleting ${service.name}…`);
        try {
          const res = await apiFetch(`/api/admin/services/${service.id}`, {
            method: 'DELETE',
          });
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            showBanner('error', data?.error || `Failed to delete service (server returned ${res.status}).`);
            return;
          }
          if (onServicesUpdated) onServicesUpdated();
          await refreshAfterMutation(`"${service.name}" removed from catalog.`);
        } catch {
          showBanner('error', `Could not reach the server. "${service.name}" was not deleted.`);
        }
      },
    });
  };

  // --- User / Staff Modal Helpers ---
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserModalError('');

    if (!isValidPhone(newUserPhone)) {
      setUserModalError('Enter a valid 10-digit mobile number, or leave this field blank.');
      return;
    }

    const strengthError = validatePasswordStrengthClient(newUserPassword);
    if (strengthError) {
      setUserModalError(strengthError);
      return;
    }

    setIsSubmittingUser(true);
    showBanner('pending', 'Creating user account…');

    try {
      const res = await apiFetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          phone: newUserPhone,
          role: newUserRole,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setIsUserModalOpen(false);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserPassword('');
        setNewUserPhone('');
        await refreshAfterMutation(`Account created for ${data.user?.email || newUserEmail}.`);
      } else {
        setUserModalError(data.error || 'Failed to create user account.');
        showBanner('error', data.error || 'Failed to create user account.');
      }
    } catch (err: any) {
      setUserModalError(err.message || 'Network error.');
      showBanner('error', err.message || 'Could not reach the server. User account was not created.');
    } finally {
      setIsSubmittingUser(false);
    }
  };

  const openEditUserModal = (u: any) => {
    setEditingUser(u);
    setEditUserName(u.name || '');
    setEditUserPhone(u.phone ? limitMobileNumberInput(u.phone) : '');
    setEditUserRole(u.role || 'patient');
    setEditUserStatus(u.status || 'active');
    setEditUserError('');
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditUserError('');
    if (!isValidPhone(editUserPhone)) {
      setEditUserError('Enter a valid 10-digit mobile number, or leave this field blank.');
      return;
    }
    setIsSavingUserEdit(true);
    showBanner('pending', 'Updating user account…');

    try {
      const res = await apiFetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editUserName.trim(),
          phone: editUserPhone.trim(),
          role: editUserRole,
          status: editUserStatus,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setEditingUser(null);
        if (onPhysiosUpdated) onPhysiosUpdated();
        await refreshAfterMutation(`Updated account for ${data.user?.email || editingUser.email}.`);
      } else {
        setEditUserError(data.error || 'Failed to update user.');
        showBanner('error', data.error || 'Failed to update user.');
      }
    } catch (err: any) {
      setEditUserError(err.message || 'Network error.');
      showBanner('error', err.message || 'Could not reach the server. User changes were not saved.');
    } finally {
      setIsSavingUserEdit(false);
    }
  };

  const handleToggleUserStatus = async (u: any) => {
    const nextStatus = u.status === 'blocked' ? 'active' : 'blocked';
    setIsUpdatingUserAction(true);
    showBanner('pending', `Updating ${u.name}’s account status…`);
    try {
      const res = await apiFetch(`/api/admin/users/${u.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        await refreshAfterMutation(`${u.name} account is now ${nextStatus === 'blocked' ? 'blocked' : 'active'}.`);
      } else {
        showBanner('error', data.error || 'Failed to update user status.');
      }
    } catch {
      showBanner('error', 'Failed to update user status.');
    } finally {
      setIsUpdatingUserAction(false);
    }
  };

  const handleGenerateResetCode = async (u: any) => {
    setIsUpdatingUserAction(true);
    showBanner('pending', `Generating a reset code for ${u.name}…`);
    try {
      const res = await apiFetch(`/api/admin/users/${u.id}/reset-token`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setCopiedResetCode(false);
        setResetCodeResult({
          email: data.email,
          resetToken: data.resetToken,
          expiresAt: data.expiresAt,
        });
        showBanner('success', `Reset code generated for ${u.email}.`);
      } else {
        showBanner('error', data.error || 'Failed to generate reset code.');
      }
    } catch {
      showBanner('error', 'Failed to generate reset code.');
    } finally {
      setIsUpdatingUserAction(false);
    }
  };

  const handleChangeUserRole = async (userId: string, newRole: string) => {
    setIsUpdatingUserAction(true);
    showBanner('pending', 'Updating user role…');
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (res.ok) {
        if (onPhysiosUpdated) onPhysiosUpdated();
        await refreshAfterMutation(`User role updated to ${newRole}.`);
      } else {
        const data = await res.json();
        showBanner('error', data.error || 'Failed to update user role.');
      }
    } catch (err) {
      console.error('Role update error:', err);
      showBanner('error', 'Could not reach the server. User role was not changed.');
    } finally {
      setIsUpdatingUserAction(false);
    }
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    setConfirmDialog({
      title: 'Delete User Account',
      message: `Permanently delete user account for "${userName}"?`,
      confirmLabel: 'Delete User',
      onConfirm: async () => {
        showBanner('pending', `Deleting ${userName}’s account…`);
        try {
          const res = await apiFetch(`/api/admin/users/${userId}`, {
            method: 'DELETE',
          });
          if (!res.ok) {
            const data = await res.json().catch(() => null);
            showBanner('error', data?.error || `Failed to delete user (server returned ${res.status}).`);
            return;
          }
          if (onPhysiosUpdated) onPhysiosUpdated();
          await refreshAfterMutation(`Account for "${userName}" removed.`);
        } catch {
          showBanner('error', `Could not reach the server. "${userName}"’s account was not deleted.`);
        }
      },
    });
  };

  // --- Reassign Doctor Helpers ---
  const openReassignModal = (appt: Appointment) => {
    setReassignAppt(appt);
    setTargetDoctorId(appt.physiotherapistId);
    setIsReassignModalOpen(true);
  };

  const handleExecuteReassign = async () => {
    if (!reassignAppt || !targetDoctorId) return;
    setIsReassigning(true);
    showBanner('pending', 'Reassigning appointment…');
    try {
      const res = await apiFetch(`/api/admin/appointments/${reassignAppt.id}/reassign`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ physiotherapistId: targetDoctorId }),
      });

      if (res.ok) {
        setIsReassignModalOpen(false);
        await refreshAfterMutation('Appointment reassigned successfully.');
      } else {
        const data = await res.json();
        showBanner('error', data.error || 'Failed to reassign doctor.');
      }
    } catch (err) {
      console.error('Reassign error:', err);
      showBanner('error', 'Could not reach the server. Appointment was not reassigned.');
    } finally {
      setIsReassigning(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidMobileNumber(settings.phone)) {
      showBanner('error', 'Enter a valid 10-digit clinic mobile number.');
      return;
    }
    setSavingSettings(true);
    setSettingsSuccess(false);
    showBanner('pending', 'Saving clinic settings…');

    try {
      const res = await apiFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        const savedSettings = await res.json();
        setSettings({
          ...savedSettings,
          phone: savedSettings.phone ? limitMobileNumberInput(savedSettings.phone) : '',
        });
        setSettingsSuccess(true);
        setTimeout(() => setSettingsSuccess(false), 3000);
        showBanner('success', 'Clinic settings saved.');
      } else {
        const data = await res.json();
        showBanner('error', data.error || 'Failed to update settings.');
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
      showBanner('error', 'Could not save clinic settings. Please try again.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Filtered Appointments Logic
  const filteredAppointments = appointments.filter((a) => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchDoctor = doctorFilter === 'all' || a.physiotherapistId === doctorFilter;
    const matchService = serviceFilter === 'all' || a.serviceId === serviceFilter;
    const query = searchQuery.toLowerCase().trim();
    const matchSearch =
      query === '' ||
      a.referenceNumber.toLowerCase().includes(query) ||
      a.patientName.toLowerCase().includes(query) ||
      a.patientEmail.toLowerCase().includes(query) ||
      a.physiotherapistName.toLowerCase().includes(query) ||
      a.serviceName.toLowerCase().includes(query);

    return matchStatus && matchDoctor && matchService && matchSearch;
  });

  const filteredUsers = usersList.filter((u) => {
    if (userRoleFilter === 'all') return true;
    return u.role === userRoleFilter;
  });

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Admin Header */}
        <div className="bg-[#102A3A] rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Full Administrative & Clinical Oversight
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-['Plus_Jakarta_Sans']">
              PhysioAtlas Command Center
            </h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
              Logged in as: <strong>{user.name}</strong> (Administrator) • Live Cloud Persistence
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openAddServiceModal}
              className="px-3.5 py-2 bg-teal-600/80 hover:bg-teal-600 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" /> Add Service
            </button>
            <button
              onClick={openAddDoctorModal}
              className="px-3.5 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Doctor
            </button>
            <button
              onClick={() => setIsUserModalOpen(true)}
              className="px-3.5 py-2 bg-blue-600/80 hover:bg-blue-600 text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add Staff / User
            </button>
            <button
              onClick={fetchAdminData}
              className="px-3 py-2 bg-[#16384D] hover:bg-[#255274] text-white rounded-xl text-xs font-medium transition flex items-center gap-1.5 cursor-pointer"
              title="Refresh all data"
            >
              <RefreshCw className="w-4 h-4 text-[#0D9488]" />
            </button>
          </div>
        </div>

        {bannerMessage && (
          <div
            role={bannerMessage.type === 'error' ? 'alert' : 'status'}
            aria-live={bannerMessage.type === 'error' ? 'assertive' : 'polite'}
            className={`fixed top-20 left-4 right-4 sm:left-auto sm:right-6 z-[70] sm:w-full sm:max-w-md p-4 rounded-2xl border text-sm flex items-center justify-between gap-3 shadow-[0_18px_48px_-20px_rgba(16,42,58,0.35)] backdrop-blur-md ${
              bannerMessage.type === 'success'
                ? 'bg-white/95 border-[#99F6E4] text-[#0F766E]'
                : bannerMessage.type === 'pending'
                  ? 'bg-white/95 border-sky-200 text-sky-800'
                  : 'bg-white/95 border-red-200 text-red-700'
            }`}
          >
            <div className="flex items-center gap-2">
              {bannerMessage.type === 'pending' ? (
                <RefreshCw className="w-4 h-4 shrink-0 text-sky-600 animate-spin" />
              ) : bannerMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0D9488]" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              )}
              <span className="font-medium">{bannerMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#E2ECEA] mb-8 text-xs font-semibold scrollbar-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeTab === 'overview' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            Metrics Overview
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'services' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Services Catalog ({servicesList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('appointments')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'appointments' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Master Appointments ({appointments.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('physios')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'physios' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Doctors & Staff ({physios.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'users' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>User Accounts ({usersList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-xl transition cursor-pointer whitespace-nowrap ${
              activeTab === 'audit' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            Audit Trail ({auditLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('inbox')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'inbox' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Contact Inbox ({contactSubmissions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              activeTab === 'settings' ? 'bg-[#102A3A] text-white' : 'text-[#64748B] hover:bg-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Clinic Settings</span>
          </button>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB: SERVICES CATALOG (Add, Edit, Delete Services) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-2xl border border-[#E2ECEA] shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between text-xs">
              <div>
                <h3 className="font-bold text-sm text-[#102A3A]">Clinical Service Specialties</h3>
                <p className="text-[#64748B] text-[11px] mt-0.5">
                  Admin can add, modify, and delete clinical programs. Changes appear instantly on the Home Page and Services Directory.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddServiceModal}
                className="px-4 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" /> Add New Clinical Service
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {servicesList.map((service) => (
                <div
                  key={service.id}
                  className="bg-white rounded-2xl border border-[#E2ECEA] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between group"
                >
                  <div>
                    {/* Visual image */}
                    <div className="relative h-40 w-full overflow-hidden bg-slate-900">
                      <img
                        src={
                          service.imageUrl ||
                          'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80'
                        }
                        alt={service.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-white text-[#102A3A] rounded-md shadow-xs">
                          {service.category}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-white bg-slate-900/80 px-2 py-0.5 rounded-md">
                          <Clock className="w-3 h-3 text-teal-300" />
                          <span>{service.durationMinutes} min</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5">
                      <h4 className="font-bold text-base text-[#102A3A] mb-1 font-['Plus_Jakarta_Sans']">
                        {service.name}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed mb-3 line-clamp-2">
                        {service.shortDescription}
                      </p>

                      <div className="space-y-1 mb-3">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Clinical Focus:</div>
                        <ul className="text-xs text-slate-600 space-y-0.5">
                          {service.whoMayBenefit.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex items-start gap-1">
                              <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-3 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <button
                      type="button"
                      onClick={() => onNavigate('service-detail', service.slug)}
                      className="text-xs font-semibold text-slate-600 hover:text-[#0D9488] transition flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview Page
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditServiceModal(service)}
                        className="px-3 py-1.5 border border-[#E2ECEA] hover:bg-[#F0FDFA] text-xs font-semibold text-[#102A3A] rounded-lg transition flex items-center gap-1 cursor-pointer shadow-xs"
                      >
                        <Edit className="w-3.5 h-3.5 text-[#0D9488]" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(service)}
                        className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-xs"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: MASTER APPOINTMENTS (All Doctors Oversight + Reassignment) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'appointments' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] shadow-xs overflow-hidden">
            {/* Filter Bar with Doctor & Service Selectors */}
            <div className="p-4 border-b border-[#E2ECEA] space-y-3">
              <div className="flex flex-col sm:flex-row gap-3 items-center justify-between text-xs">
                {/* Search query */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by ref code, patient, doctor..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none text-xs"
                  />
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                  {/* Doctor Selector */}
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-[#64748B] font-semibold text-[11px]">Doctor:</span>
                    <select
                      value={doctorFilter}
                      onChange={(e) => setDoctorFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#E2ECEA] bg-white text-xs font-medium max-w-[180px] truncate"
                    >
                      <option value="all">All Doctors ({physios.length})</option>
                      {physios.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Service Selector */}
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-[#64748B] font-semibold text-[11px]">Service:</span>
                    <select
                      value={serviceFilter}
                      onChange={(e) => setServiceFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#E2ECEA] bg-white text-xs font-medium max-w-[170px] truncate"
                    >
                      <option value="all">All Services ({servicesList.length})</option>
                      {servicesList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status Selector */}
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-[#64748B] font-semibold text-[11px]">Status:</span>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-[#E2ECEA] bg-white text-xs font-medium"
                    >
                      <option value="all">All</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Informative Filter Summary Banner */}
              <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-1">
                <div>
                  Showing <strong className="text-slate-900">{filteredAppointments.length}</strong> of{' '}
                  {appointments.length} master appointments
                  {doctorFilter !== 'all' && (
                    <span className="ml-1 text-teal-700 font-semibold">
                      (Filtered for {physios.find((p) => p.id === doctorFilter)?.name})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  Doctors only see their own appointments in clinician portal. Admin oversees all.
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#172B3A]">
                <thead className="bg-[#F7FAF9] border-b border-[#E2ECEA] text-[#64748B] uppercase text-[10px]">
                  <tr>
                    <th className="p-3 font-semibold">Ref Code</th>
                    <th className="p-3 font-semibold">Patient</th>
                    <th className="p-3 font-semibold">Assigned Doctor</th>
                    <th className="p-3 font-semibold">Service</th>
                    <th className="p-3 font-semibold">Date & Time</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAppointments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[#64748B]">
                        No appointments found matching this doctor or filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredAppointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-[#F0FDFA] transition">
                        <td className="p-3 font-mono font-bold text-[#0D9488]">{appt.referenceNumber}</td>
                        <td className="p-3">
                          <div className="font-semibold text-[#102A3A]">{appt.patientName}</div>
                          <div className="text-[10px] text-[#64748B]">{appt.patientEmail}</div>
                          {appt.patientPhone && (
                            <div className="text-[10px] text-slate-400">{appt.patientPhone}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-[#102A3A]">{appt.physiotherapistName}</div>
                          <span className="text-[10px] text-teal-700 font-medium">Assigned Clinician</span>
                        </td>
                        <td className="p-3 text-[#64748B]">
                          <div className="font-medium text-slate-800">{appt.serviceName}</div>
                          <div className="text-[10px] text-slate-400">{appt.durationMinutes} min</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[#102A3A]">{appt.date}</div>
                          <div className="text-[11px] text-[#64748B]">{appt.time} IST</div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                              appt.status === 'confirmed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : appt.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : appt.status === 'completed'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {appt.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => openReassignModal(appt)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#0D9488] bg-teal-50 hover:bg-teal-100 border border-teal-200/60 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                            title="Reassign to another doctor"
                          >
                            <Shuffle className="w-3 h-3" /> Reassign Doctor
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: DOCTORS & STAFF ROSTER */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'physios' && (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-2xl border border-[#E2ECEA] shadow-xs flex flex-col sm:flex-row gap-4 items-center justify-between text-xs">
              <div>
                <h3 className="font-bold text-sm text-[#102A3A]">Clinical Staff & Physiotherapists</h3>
                <p className="text-[#64748B] text-[11px] mt-0.5">
                  Doctors registered here appear on the Home Page, Services, and Booking Engine.
                </p>
              </div>

              <button
                onClick={openAddDoctorModal}
                className="px-4 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" /> Add Certified Doctor
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {physios.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl border border-[#E2ECEA] p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      {doc.photoUrl ? (
                        <img
                          src={doc.photoUrl}
                          alt={doc.name}
                          className="w-14 h-14 rounded-full object-cover border-2 border-[#0D9488] shrink-0"
                        />
                      ) : (
                        <div
                          aria-label={`No photo for ${doc.name}`}
                          className="w-14 h-14 rounded-full bg-[#102A3A] text-[#CCFBF1] flex items-center justify-center font-bold border-2 border-[#0D9488] shrink-0"
                        >
                          {doc.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-base text-[#102A3A]">{doc.name}</h4>
                        <div className="text-xs text-[#0D9488] font-semibold">{doc.title}</div>
                        {doc.status === 'blocked' && (
                          <div className="mt-1 inline-flex rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            BLOCKED · NOT PUBLIC OR BOOKABLE
                          </div>
                        )}
                        {doc.isDeleted && (
                          <div className="mt-1 inline-flex rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                            DEACTIVATED · FLAG 0
                          </div>
                        )}
                        {!doc.isDeleted && doc.status === 'active' && (
                          <div className="mt-1 inline-flex rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            ACTIVE · FLAG 1
                          </div>
                        )}
                        <div className="text-[11px] text-[#64748B]">
                          License: <span className="font-mono">{doc.licenseNumber}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-[#172B3A] mb-4">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-[#64748B]">Experience:</span>
                        <span className="font-semibold text-[#102A3A]">{doc.experienceYears} Years</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-[#64748B]">Public Rating:</span>
                        <span className="font-semibold text-amber-600">{doc.rating} ★</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-[#64748B]">Email / Contact:</span>
                        <span className="font-medium truncate max-w-[160px]">{doc.email}</span>
                      </div>
                      <div className="py-1">
                        <span className="text-[#64748B] block mb-1">Working Schedule:</span>
                        <div className="p-2 bg-[#F7FAF9] rounded-lg border border-[#E2ECEA] text-[11px] text-slate-700">
                          {doc.schedule?.startTime} – {doc.schedule?.endTime} IST (Break:{' '}
                          {doc.schedule?.breakStart}–{doc.schedule?.breakEnd})
                        </div>
                      </div>
                      <div className="pt-1">
                        <span className="text-[#64748B] block mb-1">Specialties:</span>
                        <div className="flex flex-wrap gap-1">
                          {doc.specialties.map((s, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-[#F0FDFA] text-[#0D9488] px-2 py-0.5 rounded font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2ECEA] flex items-center justify-between gap-2">
                    <button
                      onClick={() => onNavigate('home')}
                      className="text-[11px] text-[#0D9488] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View on Home
                    </button>
                    <div className="flex items-center gap-2">
                      {doc.isDeleted ? (
                        <button
                          type="button"
                          onClick={() => handleRestoreDoctor(doc.id, doc.name)}
                          disabled={restoringPhysioId !== null}
                          className="px-3 py-1.5 border border-emerald-200 hover:bg-emerald-50 text-xs font-semibold text-emerald-700 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${restoringPhysioId === doc.id ? 'animate-spin' : ''}`} />
                          {restoringPhysioId === doc.id ? 'Restoring…' : 'Restore'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditDoctorModal(doc)}
                            className="px-3 py-1.5 border border-[#E2ECEA] hover:bg-[#F0FDFA] text-xs font-semibold text-[#102A3A] rounded-lg transition flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Edit className="w-3.5 h-3.5 text-[#0D9488]" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDoctor(doc.id, doc.name)}
                            className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Deactivate
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: USER & STAFF ACCOUNTS MANAGEMENT */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E2ECEA] flex flex-col sm:flex-row gap-4 items-center justify-between text-xs">
              <div>
                <h3 className="font-bold text-sm text-[#102A3A]">User & Staff Directory</h3>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Manage patient accounts, staff clinicians, and clinic administrators.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fetchAdminData()}
                  disabled={loading}
                  className="px-3 py-1.5 border border-[#E2ECEA] bg-white hover:bg-slate-50 text-xs font-semibold rounded-lg flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <div className="flex items-center gap-1 text-xs">
                  <span className="text-slate-500 font-semibold">Filter:</span>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2ECEA] bg-white text-xs font-medium"
                  >
                    <option value="all">All Roles ({usersList.length})</option>
                    <option value="patient">Patients</option>
                    <option value="physiotherapist">Staff Clinicians</option>
                    <option value="admin">Administrators</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(true)}
                  className="px-3.5 py-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add Staff / User
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#172B3A]">
                <thead className="bg-[#F7FAF9] border-b border-[#E2ECEA] text-[#64748B] uppercase text-[10px]">
                  <tr>
                    <th className="p-3 font-semibold">Name</th>
                    <th className="p-3 font-semibold">Email</th>
                    <th className="p-3 font-semibold">Current Role</th>
                    <th className="p-3 font-semibold">Status</th>
                    <th className="p-3 font-semibold">Phone</th>
                    <th className="p-3 font-semibold">Registered</th>
                    <th className="p-3 font-semibold text-right">Manage Account</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F0FDFA] transition">
                      <td className="p-3 font-semibold text-[#102A3A]">{u.name}</td>
                      <td className="p-3 text-[#64748B]">{u.email}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                            u.role === 'admin'
                              ? 'bg-amber-100 text-amber-800'
                              : u.role === 'physiotherapist'
                              ? 'bg-teal-100 text-[#0D9488]'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role === 'physiotherapist' ? 'Staff Clinician' : u.role}
                        </span>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                            u.status === 'blocked'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {u.isDeleted ? 'Deleted · Flag 0' : u.status === 'blocked' ? 'Blocked' : 'Active · Flag 1'}
                        </span>
                      </td>
                      <td className="p-3 text-[#64748B]">{u.phone || '—'}</td>
                      <td className="p-3 text-[11px] text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            value={u.role}
                            onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                            disabled={u.id === user.id || isUpdatingUserAction}
                            className="px-2 py-1 rounded border border-[#E2ECEA] text-[11px] bg-white font-medium cursor-pointer disabled:opacity-50"
                          >
                            <option value="patient">Patient</option>
                            <option value="physiotherapist">Staff Doctor</option>
                            <option value="admin">Administrator</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => openEditUserModal(u)}
                            className="p-1.5 rounded border border-[#E2ECEA] text-[#102A3A] hover:bg-slate-100 transition cursor-pointer"
                            title="Edit user details"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleGenerateResetCode(u)}
                            disabled={isUpdatingUserAction}
                            className="p-1.5 rounded border border-[#E2ECEA] text-[#0D9488] hover:bg-teal-50 transition cursor-pointer"
                            title="Generate single-use password reset code"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {u.id !== user.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                disabled={u.isDeleted || isUpdatingUserAction}
                                className={`p-1.5 rounded border transition cursor-pointer ${
                                  u.status === 'blocked'
                                    ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                    : 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                } disabled:opacity-40 disabled:cursor-not-allowed`}
                                title={u.isDeleted ? 'Restore this clinician from the clinician roster' : u.status === 'blocked' ? 'Unblock user' : 'Block user'}
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                              {u.role !== 'physiotherapist' && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id, u.name)}
                                  className="p-1.5 rounded text-red-500 hover:bg-red-50 transition cursor-pointer"
                                  title="Delete user"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: DATABASE STATISTICS OVERVIEW */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {stats && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-[#E2ECEA] shadow-xs">
                  <span className="text-xs font-semibold text-[#64748B] uppercase">Total Patients</span>
                  <div className="text-2xl font-extrabold text-[#102A3A] mt-1 font-['Plus_Jakarta_Sans']">
                    {stats.totalPatients}
                  </div>
                  <span className="text-[11px] text-emerald-600 font-medium">Registered in clinic</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-[#E2ECEA] shadow-xs">
                  <span className="text-xs font-semibold text-[#64748B] uppercase">Certified Doctors</span>
                  <div className="text-2xl font-extrabold text-[#0D9488] mt-1 font-['Plus_Jakarta_Sans']">
                    {stats.totalPhysios}
                  </div>
                  <span className="text-[11px] text-slate-400">Available across services</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-[#E2ECEA] shadow-xs">
                  <span className="text-xs font-semibold text-[#64748B] uppercase">Clinical Services</span>
                  <div className="text-2xl font-extrabold text-blue-600 mt-1 font-['Plus_Jakarta_Sans']">
                    {servicesList.length}
                  </div>
                  <span className="text-[11px] text-slate-400">Active therapy programs</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-[#E2ECEA] shadow-xs">
                  <span className="text-xs font-semibold text-[#64748B] uppercase">Total Appointments</span>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1 font-['Plus_Jakarta_Sans']">
                    {stats.totalAppointments}
                  </div>
                  <span className="text-[11px] text-slate-400">{stats.confirmedAppointments} confirmed</span>
                </div>
              </div>
            )}

            {/* Quick Actions Card */}
            <div className="bg-white p-6 rounded-2xl border border-[#E2ECEA] shadow-xs">
              <h3 className="font-bold text-sm text-[#102A3A] mb-3">Admin Quick Management</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('services')}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 text-left transition cursor-pointer"
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>Manage Services</span>
                    <Sparkles className="w-4 h-4 text-[#0D9488]" />
                  </div>
                  <p className="text-slate-500 text-[11px] mt-1">
                    Add new therapies, upload images, update descriptions, or delete old services.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 text-left transition cursor-pointer"
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>Doctor Scoped Bookings</span>
                    <Calendar className="w-4 h-4 text-[#0D9488]" />
                  </div>
                  <p className="text-slate-500 text-[11px] mt-1">
                    View appointments grouped by doctor or reassign clients between clinicians.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/40 text-left transition cursor-pointer"
                >
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>User & Staff Roles</span>
                    <Users className="w-4 h-4 text-[#0D9488]" />
                  </div>
                  <p className="text-slate-500 text-[11px] mt-1">
                    Register new doctors, adjust access levels, and oversee patient accounts.
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: CONTACT INBOX */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'inbox' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E2ECEA]">
              <h3 className="font-bold text-sm text-[#102A3A]">Contact Form Submissions</h3>
              <p className="text-[11px] text-[#64748B] mt-1">
                Messages submitted from the public Contact page. This inbox stores submissions in Supabase; it does not send email notifications.
              </p>
            </div>
            {contactSubmissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#64748B]">
                No contact form submissions have been received.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {contactSubmissions.map((submission) => (
                  <article key={submission.id} className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm text-[#102A3A]">{submission.subject}</h4>
                        <p className="text-[11px] text-slate-500">
                          {submission.ticketId} · {new Date(submission.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#64748B]">{submission.name}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                      <a className="text-[#0D9488] hover:underline" href={`mailto:${submission.email}`}>
                        {submission.email}
                      </a>
                      {submission.phone && (
                        <a className="text-[#0D9488] hover:underline" href={`tel:${submission.phone}`}>
                          {submission.phone}
                        </a>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{submission.message}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: AUDIT LOGS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-[#E2ECEA] text-xs font-semibold text-[#102A3A]">
              Healthcare Compliance & Security Audit Logs (Immutable)
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[#172B3A]">
                <thead className="bg-[#F7FAF9] border-b border-[#E2ECEA] text-[#64748B] uppercase text-[10px]">
                  <tr>
                    <th className="p-3 font-semibold">Timestamp</th>
                    <th className="p-3 font-semibold">Action</th>
                    <th className="p-3 font-semibold">Resource</th>
                    <th className="p-3 font-semibold">Actor</th>
                    <th className="p-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F0FDFA] transition">
                      <td className="p-3 text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="p-3 font-mono font-bold text-[#102A3A]">{log.action}</td>
                      <td className="p-3 font-medium text-[#0D9488]">{log.resource}</td>
                      <td className="p-3 text-[#64748B]">{log.actorEmail || 'System'}</td>
                      <td className="p-3 text-[11px] text-slate-500">{log.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB: CLINIC SETTINGS */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'settings' && settings && (
          <div className="bg-white rounded-2xl border border-[#E2ECEA] p-6 sm:p-8 shadow-xs max-w-2xl">
            <h2 className="text-lg font-bold text-[#102A3A] font-['Plus_Jakarta_Sans'] pb-3 border-b border-slate-100 mb-6">
              Telehealth Clinic Configuration
            </h2>

            {settingsSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Clinic settings successfully updated.</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#102A3A] mb-1">Clinic Legal Name</label>
                <input
                  type="text"
                  required
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Clinical Support Email</label>
                  <input
                    type="email"
                    required
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Clinic Phone</label>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={15}
                    value={settings.phone}
                    onChange={(e) =>
                      setSettings({ ...settings, phone: limitMobileNumberInput(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#102A3A] mb-1">Office Address</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Free Cancellation Window (Hours)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="72"
                    value={settings.cancellationNoticeHours}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        cancellationNoticeHours: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Primary Timezone</label>
                  <input
                    type="text"
                    value={settings.timezone}
                    onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl font-semibold flex items-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingSettings ? 'Saving Settings...' : 'Save Clinic Settings'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: ADD / EDIT CLINICAL SERVICE */}
        {/* ------------------------------------------------------------- */}
        {isServiceModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full border border-[#E2ECEA] shadow-2xl p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-4 border-b border-[#E2ECEA] mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      {editingServiceId ? 'Edit Clinical Service' : 'Add New Clinical Service'}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Visible to patients across home carousel, services directory, and booking.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsServiceModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-black hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {serviceModalError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{serviceModalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveService} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#102A3A] mb-1">Service Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={140}
                      placeholder="e.g. Vestibular & Vertigo Rehabilitation"
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">Category *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      placeholder="e.g. Neuromuscular"
                      value={serviceCategory}
                      onChange={(e) => setServiceCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">
                      Session Duration (Minutes) *
                    </label>
                    <input
                      type="number"
                      min="15"
                      max="180"
                      step="1"
                      required
                      value={serviceDuration}
                      onChange={(e) => setServiceDuration(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-6">
                    <label className="flex items-center gap-2 font-semibold text-[#102A3A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={serviceIsPopular}
                        onChange={(e) => setServiceIsPopular(e.target.checked)}
                        className="w-4 h-4 text-[#0D9488] rounded"
                      />
                      <span>Feature as Popular Service</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Short Description (1-2 sentences) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={400}
                    placeholder="Brief overview displayed on cards..."
                    value={serviceShortDesc}
                    onChange={(e) => setServiceShortDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Full Clinical Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Comprehensive explanation displayed on the service details page..."
                    value={serviceFullDesc}
                    onChange={(e) => setServiceFullDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Who May Benefit (Comma-separated symptoms/conditions)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Vestibular dizziness, BPPV symptoms, Post-concussion imbalance"
                    value={serviceBenefitsText}
                    onChange={(e) => setServiceBenefitsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    What Consultation Involves (Comma-separated steps)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Oculomotor screening, Dix-Hallpike maneuver, Canalith repositioning plan"
                    value={serviceInvolvesText}
                    onChange={(e) => setServiceInvolvesText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                {/* Service Image Presets & Input */}
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">
                    Service Clinical Photo / Image URL
                  </label>
                  <input
                    type="url"
                    value={serviceImageUrl}
                    onChange={(e) => setServiceImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none mb-2"
                  />

                  {/* Preset quick buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-400 font-medium">Quick Presets:</span>
                    {SERVICE_PRESET_IMAGES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setServiceImageUrl(preset.url)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer border ${
                          serviceImageUrl === preset.url
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-teal-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {serviceImageUrl && (
                    <div className="mt-2.5 h-28 w-44 rounded-xl overflow-hidden border border-slate-200 shadow-2xs">
                      <img src={serviceImageUrl} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Safety Advisory Notice</label>
                  <input
                    type="text"
                    value={serviceSafetyNotice}
                    onChange={(e) => setServiceSafetyNotice(e.target.value)}
                    placeholder="Clinical triage warning or red-flag note..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsServiceModalOpen(false)}
                    className="px-4 py-2 border border-[#E2ECEA] text-xs font-semibold text-[#64748B] rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingService}
                    className="px-6 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {isSubmittingService
                      ? 'Saving Service...'
                      : editingServiceId
                      ? 'Update Service'
                      : 'Create Service'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: ADD NEW USER / CLINICAL STAFF */}
        {/* ------------------------------------------------------------- */}
        {isUserModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full border border-[#E2ECEA] shadow-2xl p-6 sm:p-8 my-8">
              <div className="flex justify-between items-center pb-4 border-b border-[#E2ECEA] mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      Add Staff Member or User
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Register a staff clinician, administrator, or patient account.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-black hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {userModalError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{userModalError}</span>
                </div>
              )}

              <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Maya Patel"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. dr.maya@physioatlas.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">Initial Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="Min. 8 chars + symbol"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">Phone Number</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      placeholder="9876543210"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(limitMobileNumberInput(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Account Role *</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] bg-white font-medium text-xs focus:border-[#0D9488] outline-none"
                  >
                    <option value="patient">Registered Patient</option>
                    <option value="admin">Clinic Administrator</option>
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {newUserRole === 'patient' && 'Standard patient account with booking and HEP access.'}
                    {newUserRole === 'admin' && 'Full administrative rights to modify services, users, and clinic data.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsUserModalOpen(false)}
                    className="px-4 py-2 border border-[#E2ECEA] text-xs font-semibold text-[#64748B] rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingUser}
                    className="px-6 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {isSubmittingUser ? 'Registering Account...' : 'Register User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: REASSIGN APPOINTMENT DOCTOR */}
        {/* ------------------------------------------------------------- */}
        {isReassignModalOpen && reassignAppt && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6 sm:p-7">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
                    <Shuffle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      Reassign Clinician
                    </h3>
                    <p className="text-[11px] text-slate-500">Ref: {reassignAppt.referenceNumber}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReassignModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-black hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs mb-5">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                  <div>
                    <strong>Patient:</strong> {reassignAppt.patientName} ({reassignAppt.patientEmail})
                  </div>
                  <div>
                    <strong>Service:</strong> {reassignAppt.serviceName}
                  </div>
                  <div>
                    <strong>Scheduled:</strong> {reassignAppt.date} at {reassignAppt.time}
                  </div>
                  <div>
                    <strong>Current Doctor:</strong>{' '}
                    <span className="text-slate-600">{reassignAppt.physiotherapistName}</span>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-800 mb-1">Select New Clinician *</label>
                  <select
                    value={targetDoctorId}
                    onChange={(e) => setTargetDoctorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] bg-white font-medium text-xs focus:border-[#0D9488] outline-none"
                  >
                    {physios.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} — {doc.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsReassignModalOpen(false)}
                  className="px-3.5 py-2 border border-slate-200 text-xs font-semibold text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteReassign}
                  disabled={isReassigning}
                  className="px-5 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {isReassigning ? 'Reassigning...' : 'Confirm Reassignment'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: ADD / EDIT CERTIFIED DOCTOR */}
        {/* ------------------------------------------------------------- */}
        {isDoctorModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full border border-[#E2ECEA] shadow-2xl p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-4 border-b border-[#E2ECEA] mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-[#102A3A] font-['Plus_Jakarta_Sans']">
                      {editingPhysioId ? 'Edit Clinician Profile & Schedule' : 'Add Clinician Profile'}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      Directly managed by Clinic Administrator. Visible across website & bookings.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDoctorModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-black hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {modalError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}
              {modalSuccess && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{modalSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSaveDoctor} className="space-y-5 text-xs">
                {/* Photo & Basic Details */}
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  <div className="flex flex-col items-center gap-2 shrink-0">
                    <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#0D9488] overflow-hidden bg-slate-50 flex items-center justify-center relative shadow-xs">
                      {docImagePreview ? (
                        <img src={docImagePreview} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-2 text-slate-400">
                          <ImageIcon className="w-6 h-6 mx-auto mb-1 text-[#0D9488]" />
                          <span className="text-[10px]">Photo</span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] rounded-lg font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Upload
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>

                  <div className="flex-1 space-y-3 w-full">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          autoComplete="name"
                          placeholder="e.g. Dr. Maya Patel, DPT"
                          value={docName}
                          onChange={(e) => setDocName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={254}
                          autoComplete="email"
                          placeholder="dr.maya@physioatlas.com"
                          value={docEmail}
                          onChange={(e) => setDocEmail(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                          Clinical Title *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          value={docTitle}
                          onChange={(e) => setDocTitle(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                          Registration / License Number *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={docLicense}
                          onChange={(e) => setDocLicense(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      inputMode="numeric"
                      autoComplete="tel"
                      maxLength={15}
                      placeholder="9876543210"
                      value={docPhone}
                      onChange={(e) => setDocPhone(limitMobileNumberInput(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Enter exactly 10 digits.</p>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      step="1"
                      value={docExperienceYears}
                      onChange={(e) => setDocExperienceYears(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                    Education & Degrees
                  </label>
                  <input
                    type="text"
                    value={docEducation}
                    onChange={(e) => setDocEducation(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                    Specialties (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={docSpecialtiesText}
                    onChange={(e) => setDocSpecialtiesText(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#102A3A] mb-1">
                    Professional Biography
                  </label>
                  <textarea
                    rows={3}
                    value={docBio}
                    onChange={(e) => setDocBio(e.target.value)}
                    placeholder="Short summary of clinical methodology and specialties..."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2ECEA] focus-ring text-xs"
                  />
                </div>

                {/* Schedule Config */}
                <div className="p-3.5 bg-[#F7FAF9] rounded-2xl border border-[#E2ECEA] space-y-3">
                  <div className="font-bold text-xs text-[#102A3A] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0D9488]" /> Weekly Consulting Schedule
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#64748B] mb-1">Active Consulting Days</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { day: 1, label: 'Mon' },
                        { day: 2, label: 'Tue' },
                        { day: 3, label: 'Wed' },
                        { day: 4, label: 'Thu' },
                        { day: 5, label: 'Fri' },
                        { day: 6, label: 'Sat' },
                        { day: 0, label: 'Sun' },
                      ].map((item) => (
                        <label
                          key={item.day}
                          className={`px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                            docWorkDays.includes(item.day)
                              ? 'bg-[#0D9488] text-white border-[#0D9488]'
                              : 'bg-white text-[#64748B] border-[#E2ECEA]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={docWorkDays.includes(item.day)}
                            onChange={() => {
                              if (docWorkDays.includes(item.day)) {
                                setDocWorkDays(docWorkDays.filter((d) => d !== item.day));
                              } else {
                                setDocWorkDays([...docWorkDays, item.day]);
                              }
                            }}
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">Shift Start</label>
                      <input
                        type="time"
                        value={docStartTime}
                        onChange={(e) => setDocStartTime(e.target.value)}
                        className="w-full px-2 py-1 rounded border border-[#E2ECEA] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">Shift End</label>
                      <input
                        type="time"
                        value={docEndTime}
                        onChange={(e) => setDocEndTime(e.target.value)}
                        className="w-full px-2 py-1 rounded border border-[#E2ECEA] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">Lunch Break Start</label>
                      <input
                        type="time"
                        value={docBreakStart}
                        onChange={(e) => setDocBreakStart(e.target.value)}
                        className="w-full px-2 py-1 rounded border border-[#E2ECEA] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">Lunch Break End</label>
                      <input
                        type="time"
                        value={docBreakEnd}
                        onChange={(e) => setDocBreakEnd(e.target.value)}
                        className="w-full px-2 py-1 rounded border border-[#E2ECEA] bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsDoctorModalOpen(false)}
                    className="px-4 py-2 border border-[#E2ECEA] text-xs font-semibold text-[#64748B] rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingDoctor}
                    className="px-6 py-2.5 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {isSubmittingDoctor
                      ? 'Saving Doctor...'
                      : editingPhysioId
                      ? 'Update Profile'
                      : 'Save & Register Doctor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: EDIT USER ACCOUNT */}
        {/* ------------------------------------------------------------- */}
        {editingUser && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <div>
                  <h3 className="font-bold text-base text-[#102A3A]">Edit User Account</h3>
                  <p className="text-[11px] text-[#64748B]">{editingUser.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-black cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {editUserError && (
                <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs">
                  {editUserError}
                </div>
              )}

              <form onSubmit={handleSaveUserEdit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#102A3A] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={15}
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(limitMobileNumberInput(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] focus:border-[#0D9488] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">Role</label>
                    <select
                      value={editUserRole}
                      disabled={editingUser.id === user.id}
                      onChange={(e) => setEditUserRole(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] bg-white disabled:opacity-50"
                    >
                      <option value="patient">Patient</option>
                      <option value="physiotherapist">Staff Doctor</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#102A3A] mb-1">Status</label>
                    <select
                      value={editUserStatus}
                      disabled={editingUser.id === user.id}
                      onChange={(e) => setEditUserStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E2ECEA] bg-white disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="blocked">Blocked</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 border border-[#E2ECEA] rounded-xl text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingUserEdit}
                    className="px-5 py-2 bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-xl font-semibold cursor-pointer"
                  >
                    {isSavingUserEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: ONE-TIME PASSWORD RESET CODE */}
        {/* ------------------------------------------------------------- */}
        {resetCodeResult && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#0D9488]" />
                  <h3 className="font-bold text-base text-[#102A3A]">One-Time Reset Code Issued</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setResetCodeResult(null)}
                  className="p-1 text-slate-400 hover:text-black cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#64748B]">
                Share this single-use reset code securely with{' '}
                <strong className="text-[#102A3A]">{resetCodeResult.email}</strong>. Expires in 15
                minutes.
              </p>
              <div className="p-3 bg-[#F7FAF9] rounded-xl border border-[#E2ECEA] font-mono text-xs break-all select-all text-[#102A3A]">
                {resetCodeResult.resetToken}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(resetCodeResult.resetToken);
                    setCopiedResetCode(true);
                  }}
                  className="px-4 py-2 bg-[#102A3A] hover:bg-[#0D9488] text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedResetCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedResetCode ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* MODAL: IN-APP CONFIRMATION DIALOG */}
        {/* ------------------------------------------------------------- */}
        {confirmDialog && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full border border-[#E2ECEA] shadow-2xl p-6 space-y-4">
              <h3 className="font-bold text-base text-[#102A3A]">{confirmDialog.title}</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">{confirmDialog.message}</p>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 border border-[#E2ECEA] rounded-xl text-xs font-semibold text-[#64748B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={async () => {
                    setConfirmBusy(true);
                    try {
                      await confirmDialog.onConfirm();
                    } finally {
                      setConfirmBusy(false);
                      setConfirmDialog(null);
                    }
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {confirmBusy ? 'Processing...' : confirmDialog.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
