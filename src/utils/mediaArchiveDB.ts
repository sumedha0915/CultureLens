/**
 * Local Cultural Media & Chronicles Database
 * Persists user-recorded audio stories, festival photographs, and written chronicles
 * in browser localStorage cleanly with size guards and pre-seeded regional chronicles.
 */

export interface StoredRecording {
  id: string;
  title: string;
  languageCode: string;
  durationSeconds: number;
  mimeType: string;
  dataUrl: string;
  createdAt: string;
  contributorName: string;
}

export interface StoredPhoto {
  id: string;
  name: string;
  caption: string;
  dataUrl: string;
  width?: number;
  height?: number;
  createdAt: string;
  contributorName: string;
}

export interface StoredChronicle {
  id: string;
  title: string;
  region: string;
  locationPlace: string;
  dates: string;
  languageCode: string;
  content: string;
  author: string;
  updatedAt: string;
  isSeeded?: boolean;
}

const KEYS = {
  RECORDINGS: 'culturelens_db_recordings_v1',
  PHOTOS: 'culturelens_db_photos_v1',
  CHRONICLES: 'culturelens_db_chronicles_v1'
};

const SEEDED_CHRONICLES: StoredChronicle[] = [
  {
    id: 'chr-majuli-raas',
    title: 'Raas Leela of Majuli Satras',
    region: 'Northeast',
    locationPlace: 'Auniati & Garamur Satra, Majuli, Assam',
    dates: 'November 14-16, 2026',
    languageCode: 'as-IN',
    author: 'Ananya Bora',
    updatedAt: '2026-10-12T10:30:00.000Z',
    isSeeded: true,
    content:
      'Preserved since Srimanta Sankardev’s Bhaona theatre lineage in the 15th century, Majuli’s Satra monasteries craft bamboo-and-clay mukhas (masks) from Samaguri village to enact nocturnal Krishna Raas narratives accompanied by Khol drums and Taal cymbals.'
  },
  {
    id: 'chr-bastar-madai',
    title: 'Bastar Madai & Anga Deo Procession',
    region: 'Central',
    locationPlace: 'Narayanpur & Kondagaon, Chhattisgarh',
    dates: 'February 18-24, 2026',
    languageCode: 'hi-IN',
    author: 'Devendra Rathore',
    updatedAt: '2026-10-18T14:15:00.000Z',
    isSeeded: true,
    content:
      'Gond, Halba, and Maria clans gather across clearing grounds carrying ceremonial bamboo-and-peacock-feather Anga Deo staves, exchanging seed grains, forest produce, and Relo choral folk ballads under ancient sacred Mahua canopies.'
  },
  {
    id: 'chr-kambala-tulu',
    title: 'Kambala Agrarian Folk Ritual of Tulunadu',
    region: 'South',
    locationPlace: 'Udupi & Dakshina Kannada, Karnataka',
    dates: 'January 24-25, 2026',
    languageCode: 'kn-IN',
    author: 'Karthik Nair',
    updatedAt: '2026-11-01T08:45:00.000Z',
    isSeeded: true,
    content:
      'A post-monsoon thanksgiving rite to Kadri Manjunatha and clan Daivas (Bhootas) centered on slushy paddy tracts, accompanied by Tulu Paddana oral epics sung before the mud-track ceremonies commence.'
  },
  {
    id: 'chr-losoong-sikkim',
    title: 'Losoong / Namsoong Harvest New Year',
    region: 'Northeast',
    locationPlace: 'Tsuklakhang & Phodong Monastery, Sikkim',
    dates: 'December 20-23, 2026',
    languageCode: 'ne-IN',
    author: 'Tsering Dolma',
    updatedAt: '2026-11-08T11:20:00.000Z',
    isSeeded: true,
    content:
      'Marking the end of the harvest year for Bhutia and Lepcha farming households, monks perform Black Hat (Gutor) dances while families serve Chang fermented millet and share archery challenges across hilltop villages.'
  },
  {
    id: 'chr-shekhawati-gangaur',
    title: 'Shekhawati Haveli & Gangaur Wall Folk Lore',
    region: 'West',
    locationPlace: 'Mandawa & Jhunjhunu, Rajasthan',
    dates: 'March 22-24, 2026',
    languageCode: 'hi-IN',
    author: 'Devendra Rathore',
    updatedAt: '2026-11-15T16:10:00.000Z',
    isSeeded: true,
    content:
      'Eighteen days after Holika Dahan, women carry brass lotas of fresh Doob grass and earthen Isar-Gauri images through painted sandstone havelis, singing Marwari songs passed orally across four generations.'
  }
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('Local archive storage quota reached:', err);
    return false;
  }
}

export const mediaArchiveDB = {
  // 1. Audio Recordings Database
  getRecordings(): StoredRecording[] {
    return safeRead<StoredRecording[]>(KEYS.RECORDINGS, []);
  },

  saveRecording(recording: StoredRecording): StoredRecording[] {
    const current = this.getRecordings();
    const updated = [recording, ...current.filter((r) => r.id !== recording.id)].slice(0, 20);
    safeWrite(KEYS.RECORDINGS, updated);
    return updated;
  },

  deleteRecording(id: string): StoredRecording[] {
    const updated = this.getRecordings().filter((r) => r.id !== id);
    safeWrite(KEYS.RECORDINGS, updated);
    return updated;
  },

  // 2. Photographs Database
  getPhotos(): StoredPhoto[] {
    return safeRead<StoredPhoto[]>(KEYS.PHOTOS, []);
  },

  savePhoto(photo: StoredPhoto): StoredPhoto[] {
    const current = this.getPhotos();
    const updated = [photo, ...current.filter((p) => p.id !== photo.id)].slice(0, 24);
    safeWrite(KEYS.PHOTOS, updated);
    return updated;
  },

  deletePhoto(id: string): StoredPhoto[] {
    const updated = this.getPhotos().filter((p) => p.id !== id);
    safeWrite(KEYS.PHOTOS, updated);
    return updated;
  },

  // 3. Written Chronicles Database
  getChronicles(): StoredChronicle[] {
    const existing = safeRead<StoredChronicle[] | null>(KEYS.CHRONICLES, null);
    if (existing && Array.isArray(existing) && existing.length > 0) {
      return existing;
    }
    safeWrite(KEYS.CHRONICLES, SEEDED_CHRONICLES);
    return SEEDED_CHRONICLES;
  },

  saveChronicle(chronicle: StoredChronicle): StoredChronicle[] {
    const current = this.getChronicles();
    const updated = [chronicle, ...current.filter((c) => c.id !== chronicle.id)];
    safeWrite(KEYS.CHRONICLES, updated);
    return updated;
  },

  deleteChronicle(id: string): StoredChronicle[] {
    const updated = this.getChronicles().filter((c) => c.id !== id);
    safeWrite(KEYS.CHRONICLES, updated);
    return updated;
  }
};

/**
 * Compresses an uploaded image File to a JPEG dataUrl (max 900px width) so user photos
 * persist cleanly in the Local Photograph Database without exhausting localStorage quota.
 */
export function compressImageToDataUrl(file: File, maxWidth = 900): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photograph file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => {
        // Fallback to raw data URL if image decode isn't supported in test jsdom
        resolve({ dataUrl: String(reader.result || ''), width: 800, height: 600 });
      };
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: String(reader.result || ''), width: w, height: h });
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.78),
          width: w,
          height: h
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not encode audio recording.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(blob);
  });
}
