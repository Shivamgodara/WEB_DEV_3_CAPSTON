import type { EventCategory } from '../types';

export const HERO_STAGE_IMAGE = '/src/assets/images/hero_event_stage_1796044383789.jpg';

export const PRESET_EVENT_IMAGES: Array<{
  label: string;
  category: EventCategory;
  path: string;
}> = [
  {
    label: 'Technology Keynote Hall',
    category: 'Technology',
    path: '/src/assets/images/event_tech_summit_1796044384871.jpg',
  },
  {
    label: 'Amphitheater Live Concert',
    category: 'Music',
    path: '/src/assets/images/event_music_festival_1796044385451.jpg',
  },
  {
    label: 'Creative Studio Workshop',
    category: 'Design',
    path: '/src/assets/images/event_design_workshop_1796044384990.jpg',
  },
  {
    label: 'Gallery Networking Atrium',
    category: 'Business',
    path: '/src/assets/images/event_startup_networking_1796044385000.jpg',
  },
  {
    label: 'Convention Hall Pavilion',
    category: 'Workshop',
    path: '/src/assets/images/hero_event_stage_1796044383789.jpg',
  },
];

export const EVENT_CATEGORIES: EventCategory[] = [
  'Technology',
  'Music',
  'Design',
  'Business',
  'Workshop',
  'Sports',
  'Arts',
];

export function formatCurrency(amount: number): string {
  if (amount === 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatEventDate(dateInput: string): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Date TBD';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
