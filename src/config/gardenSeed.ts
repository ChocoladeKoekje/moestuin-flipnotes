import { BedConfig, ZoneConfig } from '../types/garden';

export const ZONES: ZoneConfig[] = [
  { id: 'zone-1', name: 'Zone 1', cropFocus: 'Vruchtdragers & kas/warme bakken' },
  { id: 'zone-2', name: 'Zone 2', cropFocus: 'Blad, kool & wortelgewassen' },
  { id: 'zone-3', name: 'Zone 3', cropFocus: 'Peulvruchten, uien & wisselteelt' },
  { id: 'zone-4', name: 'Zone 4', cropFocus: 'Noordrand fruitstruiken & keukenkruiden' },
];

export const BEDS: BedConfig[] = [
  { id: 1, label: 'Bak 1', zoneId: 'zone-1' },
  { id: 2, label: 'Bak 2', zoneId: 'zone-1' },
  { id: 3, label: 'Bak 3', zoneId: 'zone-1' },
  { id: 4, label: 'Bak 4', zoneId: 'zone-1' },
  { id: 5, label: 'Bak 5', zoneId: 'zone-2' },
  { id: 6, label: 'Bak 6', zoneId: 'zone-2' },
  { id: 7, label: 'Bak 7', zoneId: 'zone-2' },
  { id: 8, label: 'Bak 8', zoneId: 'zone-2' },
  { id: 9, label: 'Bak 9', zoneId: 'zone-3' },
  { id: 10, label: 'Bak 10', zoneId: 'zone-3' },
  { id: 11, label: 'Bak 11', zoneId: 'zone-3' },
  { id: 12, label: 'Bak 12', zoneId: 'zone-3' },
  { id: 13, label: 'Bak 13', zoneId: 'zone-4' },
  { id: 14, label: 'Bak 14', zoneId: 'zone-1' },
  { id: 15, label: 'Bak 15 (optioneel)', zoneId: 'zone-4', optional: true },
  { id: 16, label: 'Bak 16 (optioneel)', zoneId: 'zone-4', optional: true },
];
