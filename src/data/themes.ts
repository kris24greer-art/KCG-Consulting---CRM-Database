import type { ThemeId } from '../types/crm';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatches: [string, string, string]; // [canvas, surface, accent]
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'glacial-navy',
    name: 'Crater Navy & Glacial Sky',
    subtitle: 'Deep Crater Lake indigo with crisp sky-blue accents',
    swatches: ['#080E1A', '#111C31', '#38BDF8'],
  },
  {
    id: 'carbon-crimson',
    name: 'Carbon & Crimson',
    subtitle: 'Matte jet-black canvas with sharp crimson-red accents',
    swatches: ['#09090B', '#141418', '#EF4444'],
  },
  {
    id: 'monolith-grey',
    name: 'Monolith Grey',
    subtitle: 'Clean architectural slate grey with crisp platinum highlights',
    swatches: ['#141619', '#1E2228', '#D1D5DB'],
  },
  {
    id: 'pine-gold',
    name: 'Pacific Pine & Brushed Gold',
    subtitle: 'Rogue Valley evergreen charcoal with warm gold highlights',
    swatches: ['#0A1311', '#13231E', '#D9A441'],
  },
  {
    id: 'royal-amethyst',
    name: 'Midnight & Amethyst',
    subtitle: 'Deep obsidian-violet surfaces with luminous purple accents',
    swatches: ['#0B0914', '#161226', '#A855F7'],
  },
  {
    id: 'stealth-emerald',
    name: 'Stealth & Emerald',
    subtitle: 'Matte onyx dark mode paired with sharp emerald mint',
    swatches: ['#090E0C', '#121C18', '#10B981'],
  },
  {
    id: 'arctic-teal',
    name: 'Arctic Slate & Teal',
    subtitle: 'Cool charcoal-steel workspace with crisp teal accents',
    swatches: ['#0E1418', '#172128', '#14B8A6'],
  },
  {
    id: 'obsidian-copper',
    name: 'Obsidian & Burnished Copper',
    subtitle: 'Classic dark graphite canvas with burnished copper accents',
    swatches: ['#0D1015', '#161B23', '#C87A4B'],
  },
  {
    id: 'executive-light',
    name: 'Alpine Daylight',
    subtitle: 'High-contrast alabaster & royal cobalt for bright outdoor use',
    swatches: ['#F3F6FA', '#FFFFFF', '#1D4ED8'],
  },
  {
    id: 'sandstone-light',
    name: 'Warm Sandstone',
    subtitle: 'Clean editorial off-white light mode with warm terracotta accents',
    swatches: ['#F5F3EE', '#FFFFFF', '#C2410C'],
  },
];
