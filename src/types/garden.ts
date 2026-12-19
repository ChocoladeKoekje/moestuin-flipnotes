export type ZoneId = 'zone-1' | 'zone-2' | 'zone-3' | 'zone-4';

export type ActionStamp =
  | 'water'
  | 'dieven'
  | 'mest'
  | 'compost'
  | 'oogst'
  | 'plaag'
  | 'gaas';

export type NoteStatus = 'open' | 'afgerond' | 'gearchiveerd';

export interface ZoneConfig {
  id: ZoneId;
  name: string;
  cropFocus: string;
}

export interface BedConfig {
  id: number;
  label: string;
  zoneId: ZoneId;
  optional?: boolean;
}

export interface FlipNote {
  id: string;
  createdAt: string;
  dayKey: string; // Lokale YYYY-MM-DD
  text: string;
  zoneId?: ZoneId;
  bedId?: number;
  stamps: ActionStamp[];
  detectedDate?: string; // YYYY-MM-DD
  status: NoteStatus;
  exportedAt?: string;
}

export interface NewFlipNoteInput {
  text: string;
  zoneId?: ZoneId;
  bedId?: number;
  stamps: ActionStamp[];
  detectedDate?: string;
}
