export interface Festival {
  id: string;
  name: string;
  region: string;
  state: string;
  description: string;
  dates: string;
  location: {
    lat: number;
    lng: number;
    place: string;
  };
  category: string;
  imageUrl: string;
  verified: boolean;
  aiConfidence: number;
  stars?: number; // 1 to 5 stars (from sdras/page-transitions-travelapp)
  rating?: number; // 1.0 to 10.0 rating score (e.g., 9.4)
  culturalContext: {
    folkStory: string;
    historicalImportance: string;
    ritualSignificance: string;
    etiquette: string[];
    regionalPhrases: { phrase: string; translation: string; pronunciation: string }[];
  };
  audioGuideUrl?: string;
}

export interface CommunityUser {
  id: string;
  name: string;
  role: string;
  img: string;
  location: string;
  bio: string;
  following: number;
  followers: number;
  photos: number;
  days: number;
  checkedInAt: string;
  trips: string[];
  online: boolean;
  schedule: {
    day: string;
    activity: string;
  }[];
}

export interface ConfidenceBreakdown {
  sourceScore: number; // S (0-100)
  evidenceScore: number; // E (0-100)
  communityScore: number; // V (0-100)
  weights: { ws: number; we: number; wc: number };
  totalConfidence: number; // C = ws*S + we*E + wc*V
  contentHash: string;
}

export interface AuthUser {
  id: string;
  uid?: string;
  method: 'google' | 'phone';
  name: string;
  identifier: string; // Email or E.164 phone number
  handle: string;
  avatar: string;
  signedInAt: string;
  verifiedByServer?: boolean;
}

export interface VoteComment {
  id: string;
  authorName: string;
  authorHandle: string;
  method: 'google' | 'phone';
  text: string;
  createdAt: string;
}

export interface Submission {
  id: string;
  contributorName: string;
  festivalName: string;
  region: string;
  submissionType: 'audio' | 'image' | 'text';
  language: string;
  submittedAt: string;
  aiConfidence: number;
  confidenceBreakdown?: ConfidenceBreakdown;
  status: 'pending' | 'verified' | 'rejected';
  upvotes?: number;
  downvotes?: number;
  userVote?: 'up' | 'down' | null;
  vouchNotes?: VoteComment[];
  consentGranted?: boolean;
  hasSourceCitation?: boolean;
  visibility?: 'PUBLIC' | 'COMMUNITY_ONLY' | 'RESTRICTED';
  transcriptId?: string;
  recordingId?: string;
  audioDataUrl?: string;
  photos?: { id: string; name: string; dataUrl: string; caption?: string }[];
  chronicleId?: string;
  extractedData?: {
    name?: string;
    date?: string;
    location?: string;
    description?: string;
  };
}
