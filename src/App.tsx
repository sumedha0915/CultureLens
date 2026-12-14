import image_820011786a311da6c5ee631c8b3a19ab4615d607 from 'figma:asset/820011786a311da6c5ee631c8b3a19ab4615d607.png';
import { useState } from 'react';
import { Hero } from './components/Hero';
import { Navigation } from './components/Navigation';
import { MapDiscovery } from './components/MapDiscovery';
import { CalendarView } from './components/CalendarView';
import { FestivalDetail } from './components/FestivalDetail';
import { ContributorUpload } from './components/ContributorUpload';
import { VerificationDashboard } from './components/VerificationDashboard';
import { DiscoveryEngine } from './components/DiscoveryEngine';
import { RealtimeCulturalAgent } from './components/RealtimeCulturalAgent';
import { AuthModal, AUTH_STORAGE_KEY } from './components/AuthModal';
import { Festival, Submission, AuthUser } from './types';
import { localKV } from './utils/supabase/client';
import { LanguageProvider } from './context/LanguageContext';

const REGION_DEFAULT_COORDS: Record<string, { lat: number; lng: number; state: string }> = {
  Northeast: { lat: 24.8170, lng: 93.9368, state: 'Manipur' },
  North: { lat: 31.1048, lng: 77.1734, state: 'Himachal Pradesh' },
  East: { lat: 23.1419, lng: 86.0597, state: 'West Bengal' },
  West: { lat: 23.0225, lng: 72.5714, state: 'Gujarat' },
  Central: { lat: 22.7533, lng: 74.5913, state: 'Madhya Pradesh' },
  South: { lat: 17.9689, lng: 79.5941, state: 'Telangana' }
};

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

function AppContent() {
  const [currentView, setCurrentView] = useState<
    'home' | 'map' | 'calendar' | 'contribute' | 'dashboard' | 'discovery'
  >('home');
  const [festivals, setFestivals] = useState<Festival[]>(() => localKV.getFestivals());
  const [submissions, setSubmissions] = useState<Submission[]>(() => localKV.getSubmissions());
  const [selectedFestival, setSelectedFestival] = useState<Festival | null>(null);
  const [focusedFestivalId, setFocusedFestivalId] = useState<string | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(['1', '3', '4']);
  const [isAgentOpen, setIsAgentOpen] = useState<boolean>(false);
  const [agentFestival, setAgentFestival] = useState<Festival | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  const handleSelectFestival = (festival: Festival) => {
    setSelectedFestival(festival);
    setAgentFestival(festival);
  };

  const handleCloseFestival = () => {
    setSelectedFestival(null);
  };

  const handleAskAgent = (festival: Festival) => {
    setAgentFestival(festival);
    setIsAgentOpen(true);
  };

  const handleLocateOnMap = (festival: Festival) => {
    setSelectedFestival(null);
    setFocusedFestivalId(festival.id);
    setAgentFestival(festival);
    setCurrentView('map');
  };

  const handleToggleBookmark = (festivalId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(festivalId)
        ? prev.filter((id) => id !== festivalId)
        : [...prev, festivalId]
    );
  };

  const handleRateFestival = (festivalId: string, stars: number) => {
    const newRating = Number((stars * 2 - 0.2).toFixed(1));
    setFestivals((prev) => {
      const updated = prev.map((f) =>
        f.id === festivalId ? { ...f, stars, rating: newRating } : f
      );
      localKV.setFestivals(updated);
      return updated;
    });
    setSelectedFestival((prev) =>
      prev && prev.id === festivalId ? { ...prev, stars, rating: newRating } : prev
    );
  };

  const handleAddSubmission = (newSub: Submission) => {
    setSubmissions((prev) => {
      const updated = [newSub, ...prev];
      localKV.setSubmissions(updated);
      return updated;
    });
  };

  const handleVerifySubmission = (id: string) => {
    const target = submissions.find((s) => s.id === id);
    setSubmissions((prev) => {
      const updated = prev.map((sub) =>
        sub.id === id ? { ...sub, status: 'verified' as const } : sub
      );
      localKV.setSubmissions(updated);
      return updated;
    });

    if (target) {
      const regionDefaults =
        REGION_DEFAULT_COORDS[target.region] || REGION_DEFAULT_COORDS.Northeast;
      const newFestival: Festival = {
        id: `verified-${target.id}`,
        name: target.extractedData?.name || target.festivalName,
        region: target.region,
        state:
          target.extractedData?.location?.split(',').pop()?.trim() ||
          regionDefaults.state,
        description:
          target.extractedData?.description ||
          `Community-contributed tradition documented in ${target.language} by ${target.contributorName}.`,
        dates: target.extractedData?.date || 'November 2026',
        location: {
          lat: regionDefaults.lat + (Math.random() - 0.5) * 0.8,
          lng: regionDefaults.lng + (Math.random() - 0.5) * 0.8,
          place: target.extractedData?.location || `${target.region} India`
        },
        category: 'Community Heritage',
        imageUrl:
          target.photos?.[0]?.dataUrl ||
          'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080',
        verified: true,
        aiConfidence: target.aiConfidence,
        culturalContext: {
          folkStory:
            target.extractedData?.description ||
            `Oral history preserved by ${target.contributorName} in ${target.language}.`,
          historicalImportance: `Verified through the CultureLens Community & AI Pipeline on ${new Date().toLocaleDateString('en-IN')}.`,
          ritualSignificance:
            'Honors ancestral deities, ecological cycles, and hyper-local community gatherings.',
          etiquette: [
            'Seek permission from village elders before recording sacred rituals',
            'Dress modestly and respect sacred shrine boundaries',
            'Support local artisans and traditional performers'
          ],
          regionalPhrases: [
            {
              phrase: 'Swagatam / Namaskar',
              translation: 'Warm welcome to our tradition',
              pronunciation: 'swaa-GA-tam'
            }
          ]
        },
        audioGuideUrl: `audio-${target.id}`
      };

      setFestivals((prev) => {
        const updated = [newFestival, ...prev];
        localKV.setFestivals(updated);
        return updated;
      });
    }
  };

  const handleRejectSubmission = (id: string) => {
    setSubmissions((prev) => {
      const updated = prev.map((sub) =>
        sub.id === id ? { ...sub, status: 'rejected' as const } : sub
      );
      localKV.setSubmissions(updated);
      return updated;
    });
  };

  const handleVoteSubmission = (id: string, direction: 'up' | 'down') => {
    setSubmissions((prev) => {
      const updated = prev.map((sub) => {
        if (sub.id !== id) return sub;
        const curUp = sub.upvotes ?? Math.max(4, Math.round((sub.aiConfidence || 85) / 11));
        const curDown = sub.downvotes ?? 1;
        const prevVote = sub.userVote ?? null;

        let nextUp = curUp;
        let nextDown = curDown;
        let nextVote: 'up' | 'down' | null = direction;

        if (prevVote === direction) {
          nextVote = null;
          if (direction === 'up') nextUp = Math.max(0, curUp - 1);
          else nextDown = Math.max(0, curDown - 1);
        } else {
          if (prevVote === 'up') nextUp = Math.max(0, nextUp - 1);
          if (prevVote === 'down') nextDown = Math.max(0, nextDown - 1);
          if (direction === 'up') nextUp += 1;
          else nextDown += 1;
        }

        return { ...sub, upvotes: nextUp, downvotes: nextDown, userVote: nextVote };
      });
      localKV.setSubmissions(updated);
      return updated;
    });
  };

  const handleAddVouchNote = (id: string, text: string) => {
    if (!authUser) return;
    setSubmissions((prev) => {
      const updated = prev.map((sub) => {
        if (sub.id !== id) return sub;
        const nextNote = {
          id: `note-${Date.now()}`,
          authorName: authUser.name,
          authorHandle: authUser.handle,
          method: authUser.method,
          text,
          createdAt: 'Just now'
        };
        return { ...sub, vouchNotes: [...(sub.vouchNotes || []), nextNote] };
      });
      localKV.setSubmissions(updated);
      return updated;
    });
  };

  const handleSignOut = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthUser(null);
  };

  return (
    <div className="cl-app">
      <Navigation
        currentView={currentView}
        onNavigate={setCurrentView}
        pendingCount={pendingCount}
        routeCount={bookmarkedIds.length}
        onOpenAgent={() => setIsAgentOpen((prev) => !prev)}
        authUser={authUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSignOut={handleSignOut}
      />

      <main style={{ flex: 1 }}>
        {currentView === 'home' && (
          <Hero
            festivals={festivals}
            onSelectFestival={handleSelectFestival}
            onLocateOnMap={handleLocateOnMap}
            onAskAgent={handleAskAgent}
            onNavigate={setCurrentView}
          />
        )}

        {currentView === 'map' && (
          <MapDiscovery
            festivals={festivals}
            onSelectFestival={handleSelectFestival}
            focusedFestivalId={focusedFestivalId}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {currentView === 'calendar' && (
          <CalendarView
            festivals={festivals}
            onSelectFestival={handleSelectFestival}
            onLocateOnMap={handleLocateOnMap}
          />
        )}

        {currentView === 'contribute' && (
          <ContributorUpload
            festivals={festivals}
            onSelectFestival={handleSelectFestival}
            onRateFestival={handleRateFestival}
            onAddSubmission={handleAddSubmission}
            onNavigateToDashboard={() => setCurrentView('dashboard')}
            authUser={authUser}
            onRequireAuth={() => setIsAuthOpen(true)}
          />
        )}

        {currentView === 'dashboard' && (
          <VerificationDashboard
            submissions={submissions}
            existingFestivals={festivals}
            authUser={authUser}
            onRequireAuth={() => setIsAuthOpen(true)}
            onVoteSubmission={handleVoteSubmission}
            onAddVouchNote={handleAddVouchNote}
            onVerifySubmission={handleVerifySubmission}
            onRejectSubmission={handleRejectSubmission}
            onNavigateToMap={() => setCurrentView('map')}
          />
        )}

        {currentView === 'discovery' && (
          <DiscoveryEngine
            festivals={festivals}
            onSelectFestival={handleSelectFestival}
            onLocateOnMap={handleLocateOnMap}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
      </main>

      {/* Living Atlas Editorial Footer */}
      <footer
        style={{
          borderTop: '1px solid #D8CBB8',
          backgroundColor: '#EFE7D8',
          padding: '24px 0',
          marginTop: '48px'
        }}
      >
        <div
          className="cl-container"
          style={{
            padding: '0 24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            fontSize: '12px',
            color: '#7D7062'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={image_820011786a311da6c5ee631c8b3a19ab4615d607}
              alt="CultureLens"
              style={{ width: '24px', height: '24px', objectFit: 'contain' }}
            />
            <span className="cl-brand-title" style={{ fontWeight: 700, fontSize: '18px', color: '#2A231D' }}>
              CultureLens
            </span>
            <span style={{ color: '#5C5044' }}>· FIELD JOURNAL &amp; LIVING ATLAS OF INDIA</span>
          </div>
          <div
            className="cl-mono"
            style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.16em', color: '#7D7062' }}
          >
            COMMUNITY · CULTURE · PRESERVATION
          </div>
        </div>
      </footer>

      {/* Real-Time Cultural Agent Studio */}
      <RealtimeCulturalAgent
        festivals={festivals}
        activeFestival={agentFestival || selectedFestival}
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        onOpen={() => setIsAgentOpen(true)}
        onSelectFestival={handleSelectFestival}
        onLocateOnMap={handleLocateOnMap}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthenticated={(user) => setAuthUser(user)}
      />

      {selectedFestival && (
        <FestivalDetail
          festival={selectedFestival}
          allFestivals={festivals}
          onSelectFestival={handleSelectFestival}
          onClose={handleCloseFestival}
          onLocateOnMap={handleLocateOnMap}
          isBookmarked={bookmarkedIds.includes(selectedFestival.id)}
          onToggleBookmark={handleToggleBookmark}
          onRateFestival={handleRateFestival}
        />
      )}
    </div>
  );
}
