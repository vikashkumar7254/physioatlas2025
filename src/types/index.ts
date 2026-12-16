export type UserRole = 'patient' | 'physiotherapist' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status?: 'active' | 'blocked';
  isDeleted?: boolean;
  requiresPasswordSetup?: boolean;
  createdAt?: string;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  whoMayBenefit: string[];
  consultationInvolves: string[];
  durationMinutes: number;
  safetyNotice: string;
  iconName: string;
  isPopular: boolean;
  imageUrl?: string;
}

export interface Physiotherapist {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status?: 'active' | 'blocked';
  isDeleted?: boolean;
  title: string;
  bio: string;
  licenseNumber: string;
  specialties: string[];
  experienceYears: number;
  education: string;
  rating: number;
  photoUrl: string;
  schedule: {
    workDays: number[];
    startTime: string;
    endTime: string;
    breakStart: string;
    breakEnd: string;
  };
}

export interface Appointment {
  id: string;
  referenceNumber: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  patientPhone: string;
  physiotherapistId: string;
  physiotherapistName: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  durationMinutes: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
  consultationType: 'video' | 'in-person' | 'assessment';
  patientNotes?: string;
  clinicalNotes?: string;
  videoLink?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'booking' | 'reminder' | 'cancellation' | 'system';
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId?: string;
  actorEmail?: string;
  action: string;
  resource: string;
  details?: string;
  timestamp: string;
}

export interface AdminStats {
  totalPatients: number;
  totalPhysios: number;
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
}
