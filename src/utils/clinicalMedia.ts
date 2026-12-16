import heroTelehealthImg from '../assets/images/hero_telehealth_session_1797316430873.jpg';
import spineOrthoImg from '../assets/images/specialty_spine_orthopaedic_1797316433760.jpg';
import sportsMobilityImg from '../assets/images/specialty_sports_mobility_1797316437106.jpg';
import servicesHeroImg from '../assets/images/services_editorial_hero_1797316992210.jpg';

export const CLINICAL_MEDIA = {
  heroTelehealth: heroTelehealthImg,
  spineOrtho: spineOrthoImg,
  sportsMobility: sportsMobilityImg,
  servicesHero: servicesHeroImg,
};

export function resolveClinicianPhoto(physio?: {
  photoUrl?: string;
}): string | null {
  if (!physio) return null;

  const photoUrl = physio.photoUrl?.trim();
  if (!photoUrl) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(photoUrl)) {
    return photoUrl;
  }
  if (photoUrl.startsWith('/') && !photoUrl.startsWith('//')) return photoUrl;

  try {
    return new URL(photoUrl).protocol === 'https:' ? photoUrl : null;
  } catch {
    return null;
  }
}

export function resolveServiceImage(service?: {
  imageUrl?: string;
}): string {
  if (
    service?.imageUrl &&
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(service.imageUrl)
  ) {
    return service.imageUrl;
  }
  if (service?.imageUrl && service.imageUrl.startsWith('https://')) return service.imageUrl;
  if (service?.imageUrl?.startsWith('/') && !service.imageUrl.startsWith('//')) {
    return service.imageUrl;
  }
  return servicesHeroImg;
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s*/i, '')
    .split(',')[0]
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
