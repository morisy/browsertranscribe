/** The .otr file format — JSON schema compatible with original oTranscribe */
export interface OtrDocument {
  text: string;         // HTML content of the transcript
  media: string;        // original filename
  'media-source': string; // object URL or empty string
  'media-time': number;   // playback position in seconds at time of save
}

export interface OtrBackup {
  key: string;          // localStorage key: 'otr-backup-{ISO timestamp}'
  timestamp: Date;
  document: OtrDocument;
}

export interface OtrPreferences {
  modelSize: 'tiny' | 'base' | 'small';
  language: string | null; // null = auto-detect
  theme: 'auto' | 'light' | 'dark';
}
