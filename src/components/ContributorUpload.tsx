import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Image,
  FileText,
  CheckCircle,
  Loader,
  MapPin,
  Calendar,
  UserPlus,
  UserCheck,
  Plus,
  ArrowRight,
  ArrowLeft,
  Users,
  Grid,
  LogIn,
  ShieldCheck,
  Square,
  Trash2,
  BookOpen,
  Database
} from 'lucide-react';
import { Submission, Festival, CommunityUser, AuthUser } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  mediaArchiveDB,
  StoredRecording,
  StoredPhoto,
  StoredChronicle,
  compressImageToDataUrl,
  blobToDataUrl
} from '../utils/mediaArchiveDB';
import { identifyIndicLanguage } from '../services/ai/indicNlp/indicNlpProcessor';
import { indicSoundex } from '../services/ai/indicNlp/indicSoundex';
import { SUPPORTED_INDIC_LANGUAGES, PrivacyVisibility } from '../types/ai';
import { useTranscription } from '../hooks/useTranscription';
import { useTranslation } from '../hooks/useTranslation';
import { validateAudioFile } from '../services/ai/transcription/asrService';
import { mockCommunityUsers, getFestivalRating } from '../data/mockData';
import {
  extractCulturalEntitiesNLP,
  detectDuplicateFestival,
  computeConfidenceFormula
} from '../utils/algorithms';
import { StarRating } from './StarRating';

interface ContributorUploadProps {
  festivals?: Festival[];
  onSelectFestival?: (festival: Festival) => void;
  onRateFestival?: (festivalId: string, stars: number) => void;
  onAddSubmission?: (submission: Submission) => void;
  onNavigateToDashboard?: () => void;
  authUser?: AuthUser | null;
  onRequireAuth?: () => void;
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  height: '42px',
  padding: '0 12px',
  borderRadius: '10px',
  border: '1px solid #DFD5C5',
  backgroundColor: '#FBF9F4',
  fontSize: '13px',
  color: '#1D352D',
  outline: 'none'
};

export function ContributorUpload({
  festivals = [],
  onSelectFestival,
  onRateFestival,
  onAddSubmission,
  onNavigateToDashboard,
  authUser = null,
  onRequireAuth
}: ContributorUploadProps) {
  const { t } = useLanguage();
  const [users, setUsers] = useState<CommunityUser[]>(mockCommunityUsers);
  const [followedIds, setFollowedIds] = useState<string[]>(['u1']);
  const [activeTab, setActiveTab] = useState<'submit' | 'contributors'>('submit');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'log'>('posts');
  const [memberExtras, setMemberExtras] = useState<{
    posts: number;
    days: number;
    trips: string[];
    schedule: { day: string; activity: string }[];
  }>({
    posts: 0,
    days: 1,
    trips: [],
    schedule: [
      {
        day: 'Field Check-In',
        activity: 'Verified contributor account joined CultureLens Living Atlas.'
      }
    ]
  });

  const [newScheduleDay, setNewScheduleDay] = useState('');
  const [newScheduleNote, setNewScheduleNote] = useState('');

  const [uploadType, setUploadType] = useState<'audio' | 'image' | 'text'>('audio');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);
  const [audioValidationNote, setAudioValidationNote] = useState<string>('');
  const [consentGranted, setConsentGranted] = useState<boolean>(true);
  const [attributionPref, setAttributionPref] = useState<'named_contributor' | 'community_collective' | 'anonymous'>('named_contributor');
  const [visibilityLevel, setVisibilityLevel] = useState<PrivacyVisibility>('PUBLIC');
  const [sourceCitationUrl, setSourceCitationUrl] = useState<string>('');
  const [targetTranslateLang, setTargetTranslateLang] = useState<string>('hi-IN');

  // Local Cultural Media & Chronicles Databases (Recordings, Photos, Written Chronicles)
  const [savedRecordings, setSavedRecordings] = useState<StoredRecording[]>(() =>
    mediaArchiveDB.getRecordings()
  );
  const [savedPhotos, setSavedPhotos] = useState<StoredPhoto[]>(() =>
    mediaArchiveDB.getPhotos()
  );
  const [savedChronicles, setSavedChronicles] = useState<StoredChronicle[]>(() =>
    mediaArchiveDB.getChronicles()
  );
  const [attachedRecordingId, setAttachedRecordingId] = useState<string | null>(null);
  const [attachedPhotoIds, setAttachedPhotoIds] = useState<string[]>([]);
  const [loadedChronicleId, setLoadedChronicleId] = useState<string | null>(null);
  const [photoCaptionInput, setPhotoCaptionInput] = useState<string>('');
  const [chronicleSearch, setChronicleSearch] = useState<string>('');
  const [chronicleNotice, setChronicleNotice] = useState<string>('');
  const [isRecordingMic, setIsRecordingMic] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [micError, setMicError] = useState<string>('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore unmount cleanup
        }
      }
    };
  }, []);

  const {
    transcription,
    isTranscribing,
    transcriptionError,
    transcribeFile,
    refreshJob,
    saveCorrection,
    resetTranscription
  } = useTranscription();

  const {
    translation: draftTranslation,
    isTranslating,
    translationError,
    translate: translateDraft
  } = useTranslation();

  const [formData, setFormData] = useState({
    festivalName: '',
    region: 'Northeast',
    locationPlace: '',
    dates: '',
    language: 'as-IN',
    description: ''
  });

  const authContributorProfile: CommunityUser | null = authUser
    ? {
        id: authUser.id,
        name: authUser.name,
        role: authUser.method === 'google' ? 'Google Verified Contributor' : 'Phone Verified Contributor',
        img: authUser.avatar,
        location: 'India · Field Contributor',
        bio: `Signed in via ${authUser.method === 'google' ? 'Google ID' : 'Phone OTP'} (${authUser.handle}). Documenting regional festivals, oral histories, and local traditions.`,
        following: 18,
        followers: 124,
        photos: memberExtras.posts,
        days: memberExtras.days,
        checkedInAt: 'Living Atlas Member',
        trips: memberExtras.trips,
        online: true,
        schedule: memberExtras.schedule
      }
    : null;

  const allContributors: CommunityUser[] = authContributorProfile
    ? [authContributorProfile, ...users]
    : users;

  const profileUser =
    selectedProfileId
      ? allContributors.find((u) => u.id === selectedProfileId) || null
      : null;

  const isFollowingProfile = profileUser ? followedIds.includes(profileUser.id) : false;

  const handleToggleFollow = (targetId: string) => {
    const currentlyFollowing = followedIds.includes(targetId);
    setUsers((prev) =>
      prev.map((u) =>
        u.id === targetId
          ? { ...u, followers: currentlyFollowing ? Math.max(0, u.followers - 1) : u.followers + 1 }
          : u
      )
    );
    setFollowedIds((prev) =>
      currentlyFollowing ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
  };

  const getContributorFestivals = (contributor: CommunityUser, isOwnSignedInProfile: boolean) => {
    const matched = festivals.filter(
      (f) =>
        contributor.trips.includes(f.name) ||
        f.location.place
          .toLowerCase()
          .includes(contributor.location.split(',')[1]?.trim().toLowerCase() || '__none__')
    );
    if (isOwnSignedInProfile) {
      return matched;
    }
    return matched.length > 0 ? matched : festivals.slice(0, 4);
  };

  const handleAddGroupScheduleNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScheduleNote.trim() || !profileUser) return;
    const entry = {
      day: newScheduleDay.trim() || `Day ${profileUser.schedule.length + 1}`,
      activity: newScheduleNote.trim()
    };
    if (authUser && profileUser.id === authUser.id) {
      setMemberExtras((prev) => ({
        ...prev,
        days: prev.days + 1,
        schedule: [...prev.schedule, entry]
      }));
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === profileUser.id
            ? { ...u, days: u.days + 1, schedule: [...u.schedule, entry] }
            : u
        )
      );
    }
    setNewScheduleDay('');
    setNewScheduleNote('');
  };

  const liveNLP = extractCulturalEntitiesNLP(
    formData.festivalName,
    formData.locationPlace,
    formData.dates,
    formData.language,
    formData.description
  );

  const liveDuplicateCheck = detectDuplicateFestival(
    formData.festivalName,
    formData.locationPlace,
    festivals
  );

  const attachedRecording =
    savedRecordings.find((r) => r.id === attachedRecordingId) || null;
  const attachedPhotos = savedPhotos.filter((p) => attachedPhotoIds.includes(p.id));
  const indicAnalysis = identifyIndicLanguage(
    `${formData.festivalName} ${formData.description}`.trim()
  );
  const festivalSoundexKey = formData.festivalName.trim()
    ? indicSoundex(formData.festivalName.trim().split(/\s+/)[0])
    : '';

  const startLiveRecording = async () => {
    setMicError('');
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicError('Live microphone recording is unavailable in this browser; please upload an audio file below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordingChunksRef.current.push(ev.data);
      };

      const startStamp = Date.now();
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (recordingTimerRef.current) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        const elapsedSec = Math.max(1, Math.round((Date.now() - startStamp) / 1000));
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(recordingChunksRef.current, { type: mime });
        try {
          const dataUrl = await blobToDataUrl(blob);
          const recId = `rec-${Date.now()}`;
          const newRec: StoredRecording = {
            id: recId,
            title: formData.festivalName.trim()
              ? `${formData.festivalName.trim()} (Mic Note)`
              : `Field Recording ${new Date().toLocaleTimeString()}`,
            languageCode: formData.language || 'en-IN',
            durationSeconds: elapsedSec,
            mimeType: mime,
            dataUrl,
            createdAt: new Date().toISOString(),
            contributorName: authUser?.name || 'Local Contributor'
          };
          const updated = mediaArchiveDB.saveRecording(newRec);
          setSavedRecordings(updated);
          setAttachedRecordingId(recId);
          setSelectedFileName(`${newRec.title} (${elapsedSec}s)`);
          const audioFile = new File([blob], `field-note-${Date.now()}.webm`, { type: mime });
          setSelectedAudioFile(audioFile);
          setAudioValidationNote(`Recorded & saved to Recording DB (${elapsedSec}s)`);
        } catch {
          setMicError('Could not save recording to local browser database.');
        }
        setIsRecordingMic(false);
        setRecordingSeconds(0);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecordingMic(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setMicError('Microphone permission denied or unavailable. You can still attach audio files below.');
      setIsRecordingMic(false);
    }
  };

  const stopLiveRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSaveChronicleToDB = () => {
    const title = formData.festivalName.trim() || 'Untitled Cultural Chronicle';
    const content = formData.description.trim();
    if (!content) {
      setChronicleNotice('Write a narrative before saving to the Local Chronicles DB.');
      return;
    }
    const newId = loadedChronicleId || `chr-${Date.now()}`;
    const updated = mediaArchiveDB.saveChronicle({
      id: newId,
      title,
      region: formData.region || 'Northeast',
      locationPlace: formData.locationPlace.trim() || 'India',
      dates: formData.dates.trim() || 'Annual Seasonal Cycle',
      languageCode: formData.language || 'en-IN',
      content,
      author: authUser?.name || 'Local Contributor',
      updatedAt: new Date().toISOString(),
      isSeeded: false
    });
    setSavedChronicles(updated);
    setLoadedChronicleId(newId);
    setChronicleNotice(`Saved "${title}" to Local Written Chronicles DB.`);
  };

  const handleLoadChronicle = (chronicle: StoredChronicle) => {
    setFormData({
      festivalName: chronicle.title,
      region: chronicle.region,
      locationPlace: chronicle.locationPlace,
      dates: chronicle.dates,
      language: chronicle.languageCode,
      description: chronicle.content
    });
    setLoadedChronicleId(chronicle.id);
    setChronicleNotice(`Loaded "${chronicle.title}" from Local Written Chronicles DB.`);
  };

  const liveConfidence = computeConfidenceFormula({
    contributorFollowers: authUser ? 124 : 80,
    contributorDays: authUser ? memberExtras.days : 1,
    hasFestivalName: Boolean(formData.festivalName.trim()),
    hasLocation: Boolean(formData.locationPlace.trim()),
    hasDates: Boolean(formData.dates.trim()),
    descriptionLength: formData.description.trim().length,
    hasMediaAttachment: Boolean(selectedFileName || attachedRecordingId || attachedPhotos.length > 0),
    contentSeed: `${formData.festivalName}|${formData.locationPlace}`
  });

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth?.();
      return;
    }
    if (!formData.festivalName.trim() || !consentGranted) return;

    setIsUploading(true);

    setTimeout(() => {
      const langLabel =
        SUPPORTED_INDIC_LANGUAGES.find((l) => l.code === formData.language)?.label || formData.language;
      const contributorDisplayName =
        attributionPref === 'anonymous'
          ? 'Anonymous Custodian'
          : attributionPref === 'community_collective'
          ? `${authUser.name} · Community Collective`
          : authUser.name;
      const newSub: Submission = {
        id: `s-${Date.now()}`,
        contributorName: contributorDisplayName,
        festivalName: formData.festivalName.trim(),
        region: formData.region || 'Northeast',
        submissionType: uploadType,
        language: langLabel,
        submittedAt: new Date().toISOString(),
        aiConfidence: liveConfidence.totalConfidence,
        confidenceBreakdown: liveConfidence,
        status: 'pending',
        consentGranted: true,
        hasSourceCitation: Boolean(sourceCitationUrl.trim()),
        visibility: visibilityLevel,
        transcriptId: transcription?.transcriptId,
        recordingId: attachedRecording?.id,
        audioDataUrl: attachedRecording?.dataUrl,
        photos:
          attachedPhotos.length > 0
            ? attachedPhotos.map((p) => ({
                id: p.id,
                name: p.name,
                dataUrl: p.dataUrl,
                caption: p.caption
              }))
            : undefined,
        chronicleId: loadedChronicleId || undefined,
        extractedData: {
          name: formData.festivalName.trim(),
          date: formData.dates.trim() || 'November 15-18, 2026',
          location: formData.locationPlace.trim() || 'India',
          description: formData.description.trim() || liveNLP.extractiveSummary
        }
      };

      onAddSubmission?.(newSub);

      setMemberExtras((prev) => ({
        ...prev,
        posts: prev.posts + 1,
        trips: [formData.festivalName.trim(), ...prev.trips],
        schedule: [
          ...prev.schedule,
          {
            day: formData.dates.trim() || 'New Contribution',
            activity: `Submitted ${formData.festivalName.trim()} (${formData.locationPlace.trim() || formData.region}) for community verification.`
          }
        ]
      }));

      setIsUploading(false);
      setUploadSuccess(true);
      setSelectedFileName('');
      setSelectedAudioFile(null);
      setAudioValidationNote('');
      resetTranscription();
    }, 500);
  };

  const regions = ['North', 'Northeast', 'East', 'West', 'Central', 'South'];
  const languages = SUPPORTED_INDIC_LANGUAGES;

  return (
    <div style={{ padding: '28px 0 64px' }}>
      <div className="cl-container">
        <div
          style={{
            marginBottom: '24px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.18em',
                color: '#B9573C',
                marginBottom: '6px'
              }}
            >
              CONTRIBUTOR STUDIO · COMMUNITY FIRST
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1
                className="cl-serif"
                style={{
                  fontSize: '40px',
                  fontWeight: 400,
                  color: '#1D352D',
                  margin: '0 0 6px 0'
                }}
              >
                {t('contribute.title', 'Share & Preserve Living Heritage')}
              </h1>
              <img
                src="/stickers/harmonium.png"
                alt=""
                aria-hidden="true"
                className="cl-sticker-cutout"
                style={{ width: '42px', height: 'auto', transform: 'rotate(5deg)' }}
              />
            </div>
            <p style={{ fontSize: '14.5px', color: '#564E43', margin: 0 }}>
              {t('contribute.subtitle', 'Document regional oral histories, folk rituals, and field logs with community verification')}
            </p>
          </div>

          {onNavigateToDashboard && (
            <button
              onClick={onNavigateToDashboard}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: '1px solid #C2B29B',
                backgroundColor: '#FBF8F2',
                color: '#24382F',
                fontSize: '13.5px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <span>Verification Queue</span>
              <ArrowRight size={14} style={{ color: '#A84A32' }} />
            </button>
          )}
        </div>

        {/* Primary Workspace Switcher: Logged-in Contribution vs Contributors Directory */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '22px'
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#EDE5D6',
              padding: '5px',
              borderRadius: '13px',
              border: '1px solid #DFD5C5'
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              style={{
                padding: '8px 16px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: activeTab === 'submit' ? '#24382F' : 'transparent',
                color: activeTab === 'submit' ? '#FBF8F2' : '#564E43',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                cursor: 'pointer'
              }}
            >
              <Plus size={14} style={{ color: activeTab === 'submit' ? '#C4923E' : '#B9573C' }} />
              <span>{t('contribute.addTab', 'Add Contribution')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('contributors')}
              style={{
                padding: '8px 16px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: activeTab === 'contributors' ? '#24382F' : 'transparent',
                color: activeTab === 'contributors' ? '#FBF8F2' : '#564E43',
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                cursor: 'pointer'
              }}
            >
              <Users size={14} style={{ color: activeTab === 'contributors' ? '#C4923E' : '#B9573C' }} />
              <span>{t('contribute.contributorsTab', 'Contributors')} ({allContributors.length})</span>
            </button>
          </div>

          {authUser ? (
            <div
              onClick={() => {
                setSelectedProfileId(authUser.id);
                setProfileSubTab('posts');
                setActiveTab('contributors');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                padding: '6px 14px 6px 8px',
                borderRadius: '999px',
                backgroundColor: '#FBF8F2',
                border: '1px solid #DFD5C5',
                cursor: 'pointer'
              }}
              title="View your contributor profile"
            >
              <img
                src={authUser.avatar}
                alt={authUser.name}
                style={{
                  width: '26px',
                  height: '26px',
                  borderRadius: '999px',
                  objectFit: 'cover',
                  border: '1.5px solid #24382F'
                }}
              />
              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1D352D' }}>
                {authUser.name}
              </span>
              <span style={{ fontSize: '11.5px', color: '#7C7467' }}>
                {authUser.handle}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onRequireAuth?.()}
              className="cl-btn-forest"
              style={{ padding: '8px 15px', fontSize: '12.5px', display: 'inline-flex', alignItems: 'center', gap: '7px' }}
            >
              <LogIn size={14} />
              <span>Sign In to Contribute</span>
            </button>
          )}
        </div>

        {/* TAB 1: Logged-In User Add Contribution */}
        {activeTab === 'submit' && (
          <div
            style={{
              padding: '28px',
              borderRadius: '20px',
              border: '1px solid #DFD5C5',
              backgroundColor: '#EDE5D6'
            }}
          >
            {/* Logged-in Identity Banner or Sign-In Callout */}
            {authUser ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '14px 18px',
                  borderRadius: '14px',
                  backgroundColor: '#FBF8F2',
                  border: '1px solid #DFD5C5',
                  marginBottom: '20px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      padding: '2px',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #B9573C, #C4923E, #24382F)'
                    }}
                  >
                    <img
                      src={authUser.avatar}
                      alt={authUser.name}
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '999px',
                        objectFit: 'cover',
                        border: '2px solid #FBF8F2',
                        display: 'block'
                      }}
                    />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        className="cl-serif"
                        style={{ fontSize: '20px', fontWeight: 700, color: '#1D352D' }}
                      >
                        {authUser.name}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#DFE6D8',
                          color: '#1D352D',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <ShieldCheck size={11} />
                        {authUser.method === 'google' ? 'Google ID Verified' : 'Phone Verified'}
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: '#7C7467', margin: '2px 0 0 0' }}>
                      {authUser.handle} · {authUser.identifier}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProfileId(authUser.id);
                    setProfileSubTab('posts');
                    setActiveTab('contributors');
                  }}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '9px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#EFE7D8',
                    color: '#24382F',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  View My Profile ↗
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  padding: '16px 20px',
                  borderRadius: '14px',
                  backgroundColor: '#FBF8F2',
                  border: '1.5px solid #C4923E',
                  marginBottom: '20px'
                }}
              >
                <div>
                  <h4
                    className="cl-serif"
                    style={{ fontSize: '20px', fontWeight: 700, color: '#1D352D', margin: '0 0 3px 0' }}
                  >
                    Sign in with Google ID or Phone Number to publish your contribution
                  </h4>
                  <p style={{ fontSize: '12.5px', color: '#564E43', margin: 0 }}>
                    Contributions are attributed to your verified CultureLens account for transparent community review.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequireAuth?.()}
                  className="cl-btn-terracotta"
                  style={{ padding: '9px 18px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '7px' }}
                >
                  <LogIn size={14} />
                  <span>Sign In Now</span>
                </button>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                marginBottom: '20px',
                paddingBottom: '16px',
                borderBottom: '1px solid #DFD5C5'
              }}
            >
              <div>
                <h3
                  className="cl-serif"
                  style={{ fontSize: '22px', fontWeight: 700, color: '#1D352D', margin: '0 0 4px 0' }}
                >
                  Contribute a Local Tradition or Oral History
                </h3>
                <p style={{ fontSize: '12px', color: '#7C7467', margin: 0 }}>
                  {authUser ? (
                    <>
                      Submitting as <strong>{authUser.name}</strong> ({authUser.handle})
                    </>
                  ) : (
                    'Sign in above to submit with your Google or Phone identity'
                  )}
                </p>
              </div>
              <span
                style={{
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  backgroundColor: '#DFE6D8',
                  color: '#1D352D'
                }}
              >
                Transparent Community Review
              </span>
            </div>

            {/* Submission Format Selector */}
            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#1D352D',
                  marginBottom: '8px'
                }}
              >
                Submission Format
              </label>
              <div className="cl-grid-3" style={{ gap: '12px' }}>
                {(
                  [
                    { id: 'audio', label: t('contribute.formatVoice', 'Voice Story'), icon: Mic },
                    { id: 'image', label: t('contribute.formatPhoto', 'Photograph'), icon: Image },
                    { id: 'text', label: t('contribute.formatChronicle', 'Written Chronicle'), icon: FileText }
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = uploadType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUploadType(item.id)}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        border: active ? '2px solid #B9573C' : '1px solid #DFD5C5',
                        backgroundColor: active ? '#FBF9F4' : '#F7F2E8',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Icon size={20} style={{ color: active ? '#B9573C' : '#7C7467' }} />
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#1D352D' }}>
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px'
                }}
              >
                <div>
                  <label
                    htmlFor="festivalName"
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}
                  >
                    Festival / Tradition Name *
                  </label>
                  <input
                    id="festivalName"
                    type="text"
                    placeholder="e.g., Bhagoria Haat or Lai Haraoba"
                    value={formData.festivalName}
                    onChange={(e) => {
                      setUploadSuccess(false);
                      setFormData({ ...formData, festivalName: e.target.value });
                    }}
                    required
                    style={INPUT_STYLE}
                  />
                </div>

                <div>
                  <label
                    htmlFor="locationPlace"
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}
                  >
                    Village / District &amp; State *
                  </label>
                  <input
                    id="locationPlace"
                    type="text"
                    placeholder="e.g., Majuli, Assam"
                    value={formData.locationPlace}
                    onChange={(e) => setFormData({ ...formData, locationPlace: e.target.value })}
                    required
                    style={INPUT_STYLE}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '16px'
                }}
              >
                <div>
                  <label
                    htmlFor="dates"
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}
                  >
                    Dates / Lunar Tithi
                  </label>
                  <input
                    id="dates"
                    type="text"
                    placeholder="e.g., April 14-16, 2026"
                    value={formData.dates}
                    onChange={(e) => setFormData({ ...formData, dates: e.target.value })}
                    style={INPUT_STYLE}
                  />
                </div>

                <div>
                  <label
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}
                  >
                    Region
                  </label>
                  <select
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    style={INPUT_STYLE}
                  >
                    {regions.map((region) => (
                      <option key={region} value={region}>
                        {region} India
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}
                  >
                    Regional Language
                  </label>
                  <select
                    value={formData.language}
                    onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                    style={INPUT_STYLE}
                  >
                    {languages.map((language) => (
                      <option key={language.code} value={language.code}>
                        {language.label} ({language.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* WORKING ADD-ON 1: VOICE STORY (Mic Recorder + Local Recording Database + Saaras v4) */}
              {uploadType === 'audio' && (
                <div
                  style={{
                    border: '1.5px dashed #B9573C',
                    backgroundColor: '#FBF9F4',
                    borderRadius: '14px',
                    padding: '18px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Mic size={16} style={{ color: '#B9573C' }} />
                      <strong style={{ fontSize: '13.5px', color: '#1D352D' }}>
                        Voice Story Studio &amp; Recording Database
                      </strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {!isRecordingMic ? (
                        <button
                          type="button"
                          onClick={startLiveRecording}
                          className="cl-btn-terracotta"
                          style={{ padding: '7px 14px', fontSize: '12px' }}
                        >
                          <Mic size={14} />
                          <span>Record Live Audio</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopLiveRecording}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: '#A84A32',
                            color: '#FBF8F2',
                            fontSize: '12px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          <Square size={13} />
                          <span>
                            Stop &amp; Save ({String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:
                            {String(recordingSeconds % 60).padStart(2, '0')})
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {micError && (
                    <p style={{ fontSize: '12px', color: '#A84A32', margin: '0 0 10px 0', fontWeight: 600 }}>
                      {micError}
                    </p>
                  )}

                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#EFE7D8',
                      border: '1px solid #DFD5C5',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px'
                    }}
                  >
                    <span style={{ fontSize: '12px', color: '#564E43' }}>
                      {selectedFileName
                        ? `Attached: ${selectedFileName}`
                        : 'Or upload regional recording (MP3, WAV, WebM, OGG · saved to Recording DB)'}
                    </span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0] || null;
                        setSelectedFileName(file?.name || '');
                        if (file) {
                          setSelectedAudioFile(file);
                          const check = await validateAudioFile(file);
                          if (!check.valid) {
                            setAudioValidationNote(check.error || 'Invalid audio file');
                          } else {
                            setAudioValidationNote(
                              `Validated (${check.durationSeconds}s · ${
                                check.requiresBatchApi ? 'Async Batch API >30s' : 'Saaras v4 Sync <=30s'
                              })`
                            );
                          }
                          try {
                            const dataUrl = await blobToDataUrl(file);
                            const recId = `rec-${Date.now()}`;
                            const updated = mediaArchiveDB.saveRecording({
                              id: recId,
                              title: formData.festivalName.trim()
                                ? `${formData.festivalName.trim()} (${file.name})`
                                : file.name,
                              languageCode: formData.language || 'en-IN',
                              durationSeconds: check.durationSeconds || 10,
                              mimeType: file.type || 'audio/mpeg',
                              dataUrl,
                              createdAt: new Date().toISOString(),
                              contributorName: authUser?.name || 'Local Contributor'
                            });
                            setSavedRecordings(updated);
                            setAttachedRecordingId(recId);
                          } catch {
                            // Ignore quota errors cleanly
                          }
                        }
                      }}
                      style={{ fontSize: '12px', color: '#1D352D' }}
                    />
                  </div>

                  {audioValidationNote && (
                    <p style={{ fontSize: '11.5px', color: '#24382F', margin: '8px 0 0 0', fontWeight: 600 }}>
                      {audioValidationNote}
                    </p>
                  )}

                  {selectedAudioFile && (
                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isTranscribing}
                        onClick={async () => {
                          const res = await transcribeFile({
                            file: selectedAudioFile,
                            languageCode: formData.language || 'unknown',
                            consentGranted,
                            attributionPreference: attributionPref,
                            reusePermission: 'archive_and_education',
                            visibility: visibilityLevel
                          });
                          if (res?.transcriptText) {
                            setFormData((prev) => ({ ...prev, description: res.transcriptText }));
                          }
                        }}
                        className="cl-btn-forest"
                        style={{ padding: '7px 14px', fontSize: '12px' }}
                      >
                        {isTranscribing ? 'Transcribing (Saaras v4)...' : 'Transcribe Audio (Saaras v4)'}
                      </button>

                      {transcription?.mode === 'async_batch' && transcription.status === 'processing' && (
                        <button
                          type="button"
                          onClick={refreshJob}
                          className="cl-btn-outline"
                          style={{ padding: '7px 12px', fontSize: '12px' }}
                        >
                          Check Batch Status
                        </button>
                      )}
                    </div>
                  )}

                  {transcriptionError && (
                    <p style={{ fontSize: '11.5px', color: '#A84A32', margin: '8px 0 0 0' }}>
                      {transcriptionError}
                    </p>
                  )}

                  {transcription && (
                    <p style={{ fontSize: '11.5px', color: '#24382F', margin: '8px 0 0 0' }}>
                      Status: <strong>{transcription.status}</strong> · Model: {transcription.model}
                      {transcription.detectedLanguage ? ` · Detected: ${transcription.detectedLanguage}` : ''}
                    </p>
                  )}

                  {/* Local Recording Database List */}
                  <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px dashed #DFD5C5' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#1D352D', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Database size={13} style={{ color: '#B9573C' }} />
                        Saved Recording Database ({savedRecordings.length})
                      </span>
                    </div>
                    {savedRecordings.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '210px', overflowY: 'auto' }}>
                        {savedRecordings.map((rec) => {
                          const isAttached = attachedRecordingId === rec.id;
                          return (
                            <div
                              key={rec.id}
                              style={{
                                padding: '9px 12px',
                                borderRadius: '10px',
                                backgroundColor: isAttached ? '#E3E8DD' : '#EFE7D8',
                                border: isAttached ? '1.5px solid #24382F' : '1px solid #DFD5C5',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px'
                              }}
                            >
                              <div style={{ flex: '1 1 200px' }}>
                                <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#1D352D', display: 'block' }}>
                                  {rec.title}
                                </span>
                                <span style={{ fontSize: '11px', color: '#7C7467' }}>
                                  {rec.languageCode} · {rec.durationSeconds}s · by {rec.contributorName}
                                </span>
                                {rec.dataUrl && (
                                  <audio
                                    controls
                                    src={rec.dataUrl}
                                    style={{ width: '100%', height: '30px', marginTop: '5px' }}
                                  />
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAttachedRecordingId(isAttached ? null : rec.id);
                                    setSelectedFileName(isAttached ? '' : rec.title);
                                  }}
                                  style={{
                                    padding: '5px 10px',
                                    borderRadius: '7px',
                                    border: '1px solid #24382F',
                                    backgroundColor: isAttached ? '#24382F' : '#FBF8F2',
                                    color: isAttached ? '#FBF8F2' : '#24382F',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  {isAttached ? 'Attached ✓' : 'Attach'}
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete recording"
                                  onClick={() => {
                                    setSavedRecordings(mediaArchiveDB.deleteRecording(rec.id));
                                    if (attachedRecordingId === rec.id) setAttachedRecordingId(null);
                                  }}
                                  style={{
                                    padding: '5px',
                                    borderRadius: '7px',
                                    border: '1px solid #DFD5C5',
                                    backgroundColor: '#FBF8F2',
                                    color: '#A84A32',
                                    cursor: 'pointer',
                                    display: 'inline-flex'
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p style={{ fontSize: '11.5px', color: '#7C7467', margin: 0 }}>
                        No saved recordings yet. Record with your microphone or upload an audio clip above to store it locally.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* WORKING ADD-ON 2: PHOTOGRAPH ARCHIVE (Multi-Upload + Captions + Previews) */}
              {uploadType === 'image' && (
                <div
                  style={{
                    border: '1.5px dashed #B9573C',
                    backgroundColor: '#FBF9F4',
                    borderRadius: '14px',
                    padding: '18px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#1D352D', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                      <Image size={16} style={{ color: '#B9573C' }} />
                      User Photograph Archive ({savedPhotos.length} saved · {attachedPhotos.length} attached)
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                    <input
                      type="text"
                      value={photoCaptionInput}
                      onChange={(e) => setPhotoCaptionInput(e.target.value)}
                      placeholder="Photo caption (e.g., Samaguri Mukha craftsmen in Satra)"
                      style={{ ...INPUT_STYLE, flex: '1 1 220px', height: '38px' }}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        let latestPhotos = savedPhotos;
                        const newIds: string[] = [];
                        for (const file of files) {
                          const { dataUrl, width, height } = await compressImageToDataUrl(file);
                          const id = `pho-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
                          latestPhotos = mediaArchiveDB.savePhoto({
                            id,
                            name: file.name,
                            caption: photoCaptionInput.trim() || formData.festivalName.trim() || file.name,
                            dataUrl,
                            width,
                            height,
                            createdAt: new Date().toISOString(),
                            contributorName: authUser?.name || 'Local Contributor'
                          });
                          newIds.push(id);
                        }
                        setSavedPhotos(latestPhotos);
                        setAttachedPhotoIds((prev) => Array.from(new Set([...newIds, ...prev])));
                        setSelectedFileName(`${files.length} photograph(s) added`);
                        setPhotoCaptionInput('');
                      }}
                      style={{ fontSize: '12px', color: '#1D352D', alignSelf: 'center' }}
                    />
                  </div>

                  {savedPhotos.length > 0 ? (
                    <div className="cl-grid-3" style={{ gap: '10px' }}>
                      {savedPhotos.map((photo) => {
                        const isAttached = attachedPhotoIds.includes(photo.id);
                        return (
                          <div
                            key={photo.id}
                            style={{
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: isAttached ? '2px solid #24382F' : '1px solid #DFD5C5',
                              backgroundColor: '#EFE7D8'
                            }}
                          >
                            <div
                              onClick={() =>
                                setAttachedPhotoIds((prev) =>
                                  isAttached ? prev.filter((id) => id !== photo.id) : [...prev, photo.id]
                                )
                              }
                              style={{ position: 'relative', height: '110px', cursor: 'pointer' }}
                            >
                              <img
                                src={photo.dataUrl}
                                alt={photo.caption}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                              <span
                                style={{
                                  position: 'absolute',
                                  top: '6px',
                                  right: '6px',
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  backgroundColor: isAttached ? '#24382F' : 'rgba(251, 248, 242, 0.9)',
                                  color: isAttached ? '#FBF8F2' : '#24382F'
                                }}
                              >
                                {isAttached ? 'Attached ✓' : 'Select'}
                              </span>
                            </div>
                            <div style={{ padding: '7px 9px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                              <span style={{ fontSize: '11px', color: '#24382F', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {photo.caption}
                              </span>
                              <button
                                type="button"
                                aria-label="Delete photograph"
                                onClick={() => {
                                  setSavedPhotos(mediaArchiveDB.deletePhoto(photo.id));
                                  setAttachedPhotoIds((prev) => prev.filter((id) => id !== photo.id));
                                }}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  color: '#A84A32',
                                  cursor: 'pointer',
                                  padding: 0,
                                  display: 'inline-flex'
                                }}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p style={{ fontSize: '12px', color: '#7C7467', margin: 0 }}>
                      Select one or more JPG/PNG/WebP photographs to store in your Local Photograph Archive and attach to this festival entry.
                    </p>
                  )}
                </div>
              )}

              {/* WORKING ADD-ON 3: WRITTEN CHRONICLE (Local Written Chronicles Database + Loader + Save) */}
              {uploadType === 'text' && (
                <div
                  style={{
                    border: '1.5px solid #C2B29B',
                    backgroundColor: '#FBF9F4',
                    borderRadius: '14px',
                    padding: '16px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px'
                    }}
                  >
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#1D352D', display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                      <BookOpen size={16} style={{ color: '#B9573C' }} />
                      Local Written Chronicles Database ({savedChronicles.length})
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={chronicleSearch}
                        onChange={(e) => setChronicleSearch(e.target.value)}
                        placeholder="Filter chronicles..."
                        style={{ ...INPUT_STYLE, height: '32px', width: '165px', fontSize: '12px' }}
                      />
                      <button
                        type="button"
                        onClick={handleSaveChronicleToDB}
                        className="cl-btn-forest"
                        style={{ padding: '6px 12px', fontSize: '11.5px' }}
                      >
                        Save Draft to Local DB
                      </button>
                    </div>
                  </div>

                  {chronicleNotice && (
                    <p style={{ fontSize: '11.5px', color: '#24382F', fontWeight: 600, margin: '0 0 8px 0' }}>
                      {chronicleNotice}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                      gap: '10px',
                      maxHeight: '220px',
                      overflowY: 'auto'
                    }}
                  >
                    {savedChronicles
                      .filter((c) => {
                        if (!chronicleSearch.trim()) return true;
                        const q = chronicleSearch.toLowerCase();
                        return (
                          c.title.toLowerCase().includes(q) ||
                          c.locationPlace.toLowerCase().includes(q) ||
                          c.content.toLowerCase().includes(q)
                        );
                      })
                      .map((chr) => {
                        const isLoaded = loadedChronicleId === chr.id;
                        return (
                          <div
                            key={chr.id}
                            style={{
                              padding: '10px 12px',
                              borderRadius: '10px',
                              backgroundColor: isLoaded ? '#E3E8DD' : '#EFE7D8',
                              border: isLoaded ? '1.5px solid #24382F' : '1px solid #DFD5C5',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: '6px'
                            }}
                          >
                            <div>
                              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#1D352D', display: 'block' }}>
                                {chr.title}
                              </span>
                              <span style={{ fontSize: '11px', color: '#7C7467', display: 'block', marginBottom: '4px' }}>
                                {chr.locationPlace} · {chr.author}
                              </span>
                              <p
                                style={{
                                  fontSize: '11.5px',
                                  color: '#564E43',
                                  margin: 0,
                                  lineHeight: 1.4,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden'
                                }}
                              >
                                {chr.content}
                              </p>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '4px' }}>
                              <button
                                type="button"
                                onClick={() => handleLoadChronicle(chr)}
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: '7px',
                                  border: '1px solid #24382F',
                                  backgroundColor: isLoaded ? '#24382F' : '#FBF8F2',
                                  color: isLoaded ? '#FBF8F2' : '#24382F',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                {isLoaded ? 'Loaded ✓' : 'Load into Editor'}
                              </button>
                              {!chr.isSeeded && (
                                <button
                                  type="button"
                                  aria-label="Delete chronicle"
                                  onClick={() => setSavedChronicles(mediaArchiveDB.deleteChronicle(chr.id))}
                                  style={{
                                    border: 'none',
                                    background: 'transparent',
                                    color: '#A84A32',
                                    cursor: 'pointer',
                                    padding: 0
                                  }}
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                  <label
                    style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D' }}
                  >
                    Oral History, Ritual Meaning &amp; Visitor Etiquette {transcription ? '(Editable Transcript)' : ''}
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {transcription && transcription.status === 'transcribed' && (
                      <button
                        type="button"
                        onClick={() => saveCorrection(formData.description)}
                        style={{
                          padding: '3px 9px',
                          borderRadius: '6px',
                          border: '1px solid #24382F',
                          backgroundColor: '#E3E8DD',
                          color: '#24382F',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Confirm Transcript Edit
                      </button>
                    )}
                    <select
                      value={targetTranslateLang}
                      onChange={(e) => setTargetTranslateLang(e.target.value)}
                      aria-label="Target translation language"
                      style={{
                        padding: '3px 7px',
                        borderRadius: '6px',
                        border: '1px solid #DFD5C5',
                        backgroundColor: '#FBF9F4',
                        fontSize: '11px',
                        color: '#1D352D'
                      }}
                    >
                      {SUPPORTED_INDIC_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={isTranslating || !formData.description.trim()}
                      onClick={() =>
                        translateDraft({
                          recordId: `draft-${Date.now()}`,
                          recordType: 'contribution',
                          sourceLanguageCode: formData.language || 'en-IN',
                          targetLanguageCode: targetTranslateLang,
                          inputText: formData.description,
                          glossaryTerms: formData.festivalName ? [formData.festivalName] : []
                        })
                      }
                      style={{
                        padding: '3px 9px',
                        borderRadius: '6px',
                        border: '1px solid #C2B29B',
                        backgroundColor: '#EFE7D8',
                        color: '#24382F',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {isTranslating ? 'Translating...' : 'Translate Draft'}
                    </button>
                  </div>
                </div>
                <textarea
                  placeholder="Share the folk story, ritual significance, and etiquette visitors should know before participating..."
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required={uploadType === 'text'}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#FBF9F4',
                    fontSize: '13px',
                    color: '#1D352D',
                    outline: 'none',
                    fontFamily: 'inherit'
                  }}
                />
                {(formData.festivalName.trim() || formData.description.trim()) && (
                  <div
                    style={{
                      marginTop: '6px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '10px',
                      fontSize: '11.5px',
                      color: '#564E43'
                    }}
                  >
                    <span>
                      <strong>IndicNLP Language ID:</strong> {indicAnalysis.label} ({indicAnalysis.languageCode})
                    </span>
                    {festivalSoundexKey && (
                      <span className="cl-mono" style={{ color: '#A84A32', fontWeight: 700 }}>
                        LibIndic Soundex: {festivalSoundexKey}
                      </span>
                    )}
                  </div>
                )}
                {draftTranslation?.translatedText && (
                  <div
                    style={{
                      marginTop: '8px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#FBF9F4',
                      border: '1px solid #C99A3B',
                      fontSize: '12.5px',
                      color: '#2A231D'
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#A84A32', marginBottom: '4px' }}>
                      Sarvam Translate ({draftTranslation.targetLanguage}) · Machine Translation (Original Preserved)
                    </div>
                    <p style={{ margin: 0, lineHeight: 1.5 }}>{draftTranslation.translatedText}</p>
                  </div>
                )}
                {translationError && (
                  <p style={{ fontSize: '11.5px', color: '#A84A32', margin: '6px 0 0 0' }}>
                    {translationError}
                  </p>
                )}
              </div>

              {/* Consent, Attribution, Source Reference & Privacy Visibility */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  backgroundColor: '#FBF9F4',
                  border: '1px solid #DFD5C5',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  fontSize: '12px'
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#1D352D', marginBottom: '4px' }}>
                      Source Reference / Elder Citation
                    </label>
                    <input
                      type="text"
                      value={sourceCitationUrl}
                      onChange={(e) => setSourceCitationUrl(e.target.value)}
                      placeholder="Archive URL, book, or village elder name"
                      style={{ ...INPUT_STYLE, height: '36px', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#1D352D', marginBottom: '4px' }}>
                      Attribution Preference
                    </label>
                    <select
                      value={attributionPref}
                      onChange={(e) => setAttributionPref(e.target.value as any)}
                      style={{ ...INPUT_STYLE, height: '36px', fontSize: '12px' }}
                    >
                      <option value="named_contributor">Credit Contributor Name</option>
                      <option value="community_collective">Credit Community Collective</option>
                      <option value="anonymous">Anonymous Custodian</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#1D352D', marginBottom: '4px' }}>
                      Privacy Visibility
                    </label>
                    <select
                      value={visibilityLevel}
                      onChange={(e) => setVisibilityLevel(e.target.value as PrivacyVisibility)}
                      style={{ ...INPUT_STYLE, height: '36px', fontSize: '12px' }}
                    >
                      <option value="PUBLIC">PUBLIC (Atlas &amp; Search)</option>
                      <option value="COMMUNITY_ONLY">COMMUNITY_ONLY (Signed-in)</option>
                      <option value="RESTRICTED">RESTRICTED (Hide Precise GPS)</option>
                    </select>
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#2A231D', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={consentGranted}
                    onChange={(e) => setConsentGranted(e.target.checked)}
                    required
                  />
                  <span>
                    I confirm community consent for cultural preservation archival (separate from any model training reuse).
                  </span>
                </label>
              </div>

              {/* Live Algorithmic Verification Preview */}
              {formData.festivalName.trim() && (
                <div
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    backgroundColor: '#FBF9F4',
                    border: '1px solid #DFD5C5'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '12px'
                    }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#1D352D' }}>
                      Live Verification Score (C = 0.35·S + 0.40·E + 0.25·V)
                    </span>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        backgroundColor: '#1D352D',
                        color: '#F7F2E8',
                        fontSize: '11px',
                        fontWeight: 700
                      }}
                    >
                      C = {liveConfidence.totalConfidence}% Confidence
                    </span>
                  </div>

                  <div className="cl-grid-3" style={{ gap: '10px', marginBottom: '12px' }}>
                    <div
                      style={{
                        backgroundColor: '#EDE5D6',
                        padding: '10px 12px',
                        borderRadius: '8px'
                      }}
                    >
                      <span style={{ display: 'block', fontSize: '10px', color: '#7C7467' }}>
                        Source S (0.35)
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D' }}>
                        {liveConfidence.sourceScore}%
                      </span>
                    </div>
                    <div
                      style={{
                        backgroundColor: '#EDE5D6',
                        padding: '10px 12px',
                        borderRadius: '8px'
                      }}
                    >
                      <span style={{ display: 'block', fontSize: '10px', color: '#7C7467' }}>
                        Evidence E (0.40)
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D' }}>
                        {liveConfidence.evidenceScore}%
                      </span>
                    </div>
                    <div
                      style={{
                        backgroundColor: '#EDE5D6',
                        padding: '10px 12px',
                        borderRadius: '8px'
                      }}
                    >
                      <span style={{ display: 'block', fontSize: '10px', color: '#7C7467' }}>
                        Duplicate Check (Trigram Jaccard)
                      </span>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: liveDuplicateCheck.isDuplicate ? '#B9573C' : '#1D352D'
                        }}
                      >
                        {liveDuplicateCheck.isDuplicate
                          ? `Similar to ${liveDuplicateCheck.matchedFestivalName} (${liveDuplicateCheck.highestSimilarity}%)`
                          : `Unique (${liveDuplicateCheck.contentHash})`}
                      </span>
                    </div>
                  </div>

                  {liveNLP.entities.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '11px', color: '#7C7467', fontWeight: 600 }}>
                        NER Entities:
                      </span>
                      {liveNLP.entities.map((ent, idx) => (
                        <span
                          key={idx}
                          style={{
                            padding: '2px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#EDE5D6',
                            fontSize: '11px',
                            color: '#1D352D'
                          }}
                        >
                          <strong style={{ color: '#B9573C' }}>{ent.label}:</strong> {ent.value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="cl-btn-terracotta"
                >
                  {isUploading && <Loader size={15} />}
                  <span>
                    {isUploading
                      ? 'Processing...'
                      : authUser
                      ? 'Submit Heritage Story'
                      : 'Sign In & Submit Story'}
                  </span>
                </button>
              </div>
            </form>

            {uploadSuccess && (
              <div
                style={{
                  marginTop: '16px',
                  padding: '14px 18px',
                  backgroundColor: '#DFE6D8',
                  border: '1px solid #1D352D',
                  borderRadius: '12px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: '#1D352D',
                    fontSize: '13px',
                    fontWeight: 600
                  }}
                >
                  <CheckCircle size={16} />
                  <span>
                    Added to {authUser?.name || 'your'}&apos;s stories and queued for community verification!
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  {authUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProfileId(authUser.id);
                        setProfileSubTab('posts');
                        setActiveTab('contributors');
                      }}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '10px',
                        border: '1px solid #1D352D',
                        backgroundColor: '#FBF8F2',
                        color: '#1D352D',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      View Profile
                    </button>
                  )}
                  {onNavigateToDashboard && (
                    <button
                      onClick={onNavigateToDashboard}
                      className="cl-btn-forest"
                      style={{ padding: '8px 14px', fontSize: '12px' }}
                    >
                      <span>Review in Dashboard</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Contributors Directory & Instagram-Style Profile View */}
        {activeTab === 'contributors' && (
          <div>
            {!profileUser ? (
              <div>
                <div
                  style={{
                    marginBottom: '20px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px'
                  }}
                >
                  <div>
                    <h2
                      className="cl-serif"
                      style={{ fontSize: '28px', fontWeight: 700, color: '#1D352D', margin: '0 0 4px 0' }}
                    >
                      Community Contributors &amp; Guardians
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#564E43', margin: 0 }}>
                      Click any contributor card to open their Living Atlas profile, photo grid, and field log.
                    </p>
                  </div>
                </div>

                <div className="cl-grid-3" style={{ gap: '18px' }}>
                  {allContributors.map((user) => {
                    const isSelf = Boolean(authUser && user.id === authUser.id);
                    const userPosts = getContributorFestivals(user, isSelf);
                    const handleSlug = isSelf && authUser
                      ? authUser.handle
                      : `@${user.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
                    return (
                      <div
                        key={user.id}
                        onClick={() => {
                          setSelectedProfileId(user.id);
                          setProfileSubTab('posts');
                        }}
                        style={{
                          padding: '22px',
                          borderRadius: '18px',
                          border: isSelf ? '1.5px solid #24382F' : '1px solid #DFD5C5',
                          backgroundColor: '#FBF8F2',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '14px',
                          transition: 'transform 150ms ease, box-shadow 150ms ease'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                            <div
                              style={{
                                position: 'relative',
                                padding: '2.5px',
                                borderRadius: '999px',
                                background: 'linear-gradient(135deg, #B9573C, #C4923E, #24382F)',
                                flexShrink: 0
                              }}
                            >
                              <img
                                src={user.img}
                                alt={user.name}
                                style={{
                                  width: '62px',
                                  height: '62px',
                                  borderRadius: '999px',
                                  objectFit: 'cover',
                                  border: '2.5px solid #FBF8F2',
                                  display: 'block'
                                }}
                              />
                              {user.online && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    bottom: '2px',
                                    right: '2px',
                                    width: '13px',
                                    height: '13px',
                                    borderRadius: '999px',
                                    backgroundColor: '#1D352D',
                                    border: '2px solid #FBF8F2'
                                  }}
                                />
                              )}
                            </div>

                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <h3
                                  className="cl-serif"
                                  style={{ fontSize: '23px', fontWeight: 700, color: '#1D352D', margin: 0, lineHeight: 1.15 }}
                                >
                                  {user.name}
                                </h3>
                                {isSelf && (
                                  <span
                                    style={{
                                      padding: '2px 7px',
                                      borderRadius: '999px',
                                      backgroundColor: '#DFE6D8',
                                      color: '#1D352D',
                                      fontSize: '10px',
                                      fontWeight: 700
                                    }}
                                  >
                                    YOU
                                  </span>
                                )}
                              </div>
                              <p style={{ fontSize: '12px', color: '#B9573C', fontWeight: 600, margin: '2px 0 4px 0' }}>
                                {handleSlug}
                              </p>
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '2px 9px',
                                  borderRadius: '999px',
                                  backgroundColor: '#EDE5D6',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  color: '#564E43'
                                }}
                              >
                                {user.role}
                              </span>
                            </div>
                          </div>

                          <p style={{ fontSize: '12.5px', color: '#564E43', lineHeight: 1.5, margin: '0 0 10px 0' }}>
                            {user.bio}
                          </p>
                          <p style={{ fontSize: '11.5px', color: '#7C7467', display: 'flex', alignItems: 'center', gap: '5px', margin: 0 }}>
                            <MapPin size={12} style={{ color: '#B9573C' }} />
                            <span>{user.location}</span>
                          </p>
                        </div>

                        <div
                          style={{
                            borderTop: '1px solid #EDE5D6',
                            paddingTop: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div style={{ display: 'flex', gap: '16px' }}>
                            <div>
                              <span style={{ display: 'block', fontSize: '10.5px', color: '#7C7467' }}>Posts</span>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '20px',
                                  fontWeight: 700,
                                  color: '#1D352D'
                                }}
                              >
                                {userPosts.length}
                              </span>
                            </div>
                            <div>
                              <span style={{ display: 'block', fontSize: '10.5px', color: '#7C7467' }}>Followers</span>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '20px',
                                  fontWeight: 700,
                                  color: '#1D352D'
                                }}
                              >
                                {user.followers.toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span style={{ display: 'block', fontSize: '10.5px', color: '#7C7467' }}>Field Days</span>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '20px',
                                  fontWeight: 700,
                                  color: '#B9573C'
                                }}
                              >
                                {user.days}
                              </span>
                            </div>
                          </div>

                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: '#24382F',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            Profile <ArrowRight size={13} style={{ color: '#B9573C' }} />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const isSelf = Boolean(authUser && profileUser.id === authUser.id);
                const profileFestivals = getContributorFestivals(profileUser, isSelf);
                const handleSlug = isSelf && authUser
                  ? authUser.handle
                  : `@${profileUser.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

                return (
                  <div>
                    {/* Back Navigation */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '16px',
                        flexWrap: 'wrap',
                        gap: '10px'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProfileId(null)}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '10px',
                          border: '1px solid #C2B29B',
                          backgroundColor: '#FBF8F2',
                          color: '#24382F',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer'
                        }}
                      >
                        <ArrowLeft size={14} />
                        <span>All Contributors</span>
                      </button>

                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#7C7467', letterSpacing: '0.04em' }}>
                        {handleSlug}
                      </span>
                    </div>

                    {/* Instagram-Style Profile Header */}
                    <div
                      style={{
                        padding: '28px',
                        borderRadius: '22px',
                        border: '1px solid #DFD5C5',
                        backgroundColor: '#FBF8F2',
                        marginBottom: '20px'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '28px'
                        }}
                      >
                        {/* Story Ring Avatar */}
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                          <div
                            style={{
                              padding: '4px',
                              borderRadius: '999px',
                              background: 'linear-gradient(135deg, #B9573C, #C4923E, #24382F)'
                            }}
                          >
                            <img
                              src={profileUser.img}
                              alt={profileUser.name}
                              style={{
                                width: '108px',
                                height: '108px',
                                borderRadius: '999px',
                                objectFit: 'cover',
                                border: '4px solid #FBF8F2',
                                display: 'block'
                              }}
                            />
                          </div>
                          {profileUser.online && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '6px',
                                right: '6px',
                                width: '18px',
                                height: '18px',
                                borderRadius: '999px',
                                backgroundColor: '#1D352D',
                                border: '3px solid #FBF8F2'
                              }}
                              title="Active Contributor"
                            />
                          )}
                        </div>

                        {/* Profile Identity + Counters + Bio */}
                        <div style={{ flex: '1 1 380px' }}>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '12px',
                              marginBottom: '14px'
                            }}
                          >
                            <h2
                              className="cl-serif"
                              style={{ fontSize: '32px', fontWeight: 700, color: '#1D352D', margin: 0, lineHeight: 1.1 }}
                            >
                              {profileUser.name}
                            </h2>
                            <span
                              style={{
                                padding: '3px 10px',
                                borderRadius: '999px',
                                backgroundColor: '#EDE5D6',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                color: '#24382F',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <ShieldCheck size={12} style={{ color: '#B9573C' }} />
                              {profileUser.role}
                            </span>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleFollow(profileUser.id)}
                                  style={{
                                    padding: '8px 18px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    backgroundColor: isFollowingProfile ? '#1D352D' : '#B9573C',
                                    color: '#FBF8F2',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {isFollowingProfile ? (
                                    <>
                                      <UserCheck size={14} />
                                      <span>Following</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserPlus size={14} />
                                      <span>Follow</span>
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveTab('submit')}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '10px',
                                  border: '1px solid #C2B29B',
                                  backgroundColor: '#EFE7D8',
                                  color: '#1D352D',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  cursor: 'pointer'
                                }}
                              >
                                <Plus size={14} style={{ color: '#B9573C' }} />
                                <span>Add Contribution</span>
                              </button>
                            </div>
                          </div>

                          {/* Bold Editorial Serif Stats Row */}
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(4, minmax(70px, max-content))',
                              gap: '28px',
                              marginBottom: '14px',
                              padding: '10px 0',
                              borderTop: '1px solid #EDE5D6',
                              borderBottom: '1px solid #EDE5D6'
                            }}
                          >
                            <div>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '26px',
                                  fontWeight: 700,
                                  color: '#1D352D',
                                  marginRight: '6px'
                                }}
                              >
                                {profileFestivals.length}
                              </span>
                              <span style={{ fontSize: '12.5px', color: '#7C7467' }}>Posts</span>
                            </div>
                            <div>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '26px',
                                  fontWeight: 700,
                                  color: '#1D352D',
                                  marginRight: '6px'
                                }}
                              >
                                {profileUser.followers.toLocaleString()}
                              </span>
                              <span style={{ fontSize: '12.5px', color: '#7C7467' }}>Followers</span>
                            </div>
                            <div>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '26px',
                                  fontWeight: 700,
                                  color: '#1D352D',
                                  marginRight: '6px'
                                }}
                              >
                                {profileUser.following}
                              </span>
                              <span style={{ fontSize: '12.5px', color: '#7C7467' }}>Following</span>
                            </div>
                            <div>
                              <span
                                style={{
                                  fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                                  fontSize: '26px',
                                  fontWeight: 700,
                                  color: '#B9573C',
                                  marginRight: '6px'
                                }}
                              >
                                {profileUser.days}
                              </span>
                              <span style={{ fontSize: '12.5px', color: '#7C7467' }}>Field Days</span>
                            </div>
                          </div>

                          {/* Bio & Check-in */}
                          <p style={{ fontSize: '13.5px', color: '#564E43', lineHeight: 1.55, margin: '0 0 8px 0', maxWidth: '620px' }}>
                            {profileUser.bio}
                          </p>
                          <p
                            style={{
                              fontSize: '12px',
                              color: '#7C7467',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              margin: 0
                            }}
                          >
                            <MapPin size={13} style={{ color: '#B9573C' }} />
                            <span>{profileUser.location}</span>
                            <span>·</span>
                            <span style={{ color: '#1D352D', fontWeight: 600 }}>
                              Checked in at {profileUser.checkedInAt}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Instagram Profile Tabs (Posts Grid / Field Log) */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'center',
                          gap: '28px',
                          marginTop: '22px',
                          paddingTop: '12px',
                          borderTop: '1px solid #DFD5C5'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setProfileSubTab('posts')}
                          style={{
                            padding: '6px 12px',
                            border: 'none',
                            borderBottom: profileSubTab === 'posts' ? '2px solid #1D352D' : '2px solid transparent',
                            backgroundColor: 'transparent',
                            color: profileSubTab === 'posts' ? '#1D352D' : '#7C7467',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          <Grid size={14} />
                          <span>Posts ({profileFestivals.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProfileSubTab('log')}
                          style={{
                            padding: '6px 12px',
                            border: 'none',
                            borderBottom: profileSubTab === 'log' ? '2px solid #1D352D' : '2px solid transparent',
                            backgroundColor: 'transparent',
                            color: profileSubTab === 'log' ? '#1D352D' : '#7C7467',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                          }}
                        >
                          <Calendar size={14} />
                          <span>Field Log ({profileUser.schedule.length})</span>
                        </button>
                      </div>
                    </div>

                    {/* Profile Sub-Tab 1: 3-Column Instagram Photo Grid */}
                    {profileSubTab === 'posts' && (
                      profileFestivals.length > 0 ? (
                        <div className="cl-grid-3" style={{ gap: '16px' }}>
                          {profileFestivals.map((festival) => {
                            const { stars, rating } = getFestivalRating(festival);
                            return (
                              <div
                                key={festival.id}
                                onClick={() => onSelectFestival?.(festival)}
                                style={{
                                  position: 'relative',
                                  aspectRatio: '1 / 1',
                                  borderRadius: '16px',
                                  overflow: 'hidden',
                                  border: '1px solid #DFD5C5',
                                  backgroundColor: '#EDE5D6',
                                  cursor: 'pointer'
                                }}
                              >
                                <img
                                  src={festival.imageUrl}
                                  alt={festival.name}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    display: 'block'
                                  }}
                                />
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: '10px',
                                    right: '10px',
                                    padding: '4px 9px',
                                    borderRadius: '999px',
                                    backgroundColor: 'rgba(29, 53, 45, 0.86)',
                                    color: '#FBF8F2',
                                    fontSize: '11px',
                                    fontWeight: 700
                                  }}
                                >
                                  ★ {rating.toFixed(1)}
                                </div>
                                <div
                                  style={{
                                    position: 'absolute',
                                    inset: 'auto 0 0 0',
                                    padding: '36px 14px 14px',
                                    background: 'linear-gradient(to top, rgba(20, 34, 28, 0.92), rgba(20, 34, 28, 0.4) 65%, transparent)',
                                    color: '#FBF8F2'
                                  }}
                                >
                                  <h4
                                    className="cl-serif"
                                    style={{ fontSize: '21px', fontWeight: 700, margin: '0 0 4px 0', color: '#FBF8F2' }}
                                  >
                                    {festival.name}
                                  </h4>
                                  <p style={{ fontSize: '11.5px', color: '#E8DED0', margin: '0 0 8px 0' }}>
                                    {festival.location.place} · {festival.dates}
                                  </p>
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                                  >
                                    <StarRating
                                      stars={stars}
                                      rating={rating}
                                      interactive={true}
                                      onRate={(newStars) => onRateFestival?.(festival.id, newStars)}
                                    />
                                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#D5A64B' }}>
                                      Open Story ↗
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div
                          style={{
                            padding: '40px 24px',
                            borderRadius: '18px',
                            border: '1px dashed #C2B29B',
                            backgroundColor: '#FBF8F2',
                            textAlign: 'center'
                          }}
                        >
                          <p className="cl-serif" style={{ fontSize: '22px', color: '#1D352D', margin: '0 0 8px 0' }}>
                            No published posts on {profileUser.name}&apos;s grid yet
                          </p>
                          <p style={{ fontSize: '13px', color: '#564E43', margin: '0 0 16px 0' }}>
                            Document a festival or oral history in Add Contribution to build your cultural archive.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveTab('submit')}
                            className="cl-btn-terracotta"
                          >
                            + Add Your First Story
                          </button>
                        </div>
                      )
                    )}

                    {/* Profile Sub-Tab 2: Field Log */}
                    {profileSubTab === 'log' && (
                      <div
                        style={{
                          padding: '24px',
                          borderRadius: '20px',
                          border: '1px solid #DFD5C5',
                          backgroundColor: '#EDE5D6'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '16px',
                            paddingBottom: '12px',
                            borderBottom: '1px solid #DFD5C5'
                          }}
                        >
                          <Calendar size={17} style={{ color: '#B9573C' }} />
                          <h4
                            className="cl-serif"
                            style={{ fontSize: '19px', fontWeight: 700, color: '#1D352D', margin: 0 }}
                          >
                            {profileUser.name}&apos;s Field Schedule &amp; Notes
                          </h4>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
                          {profileUser.schedule.map((item, index) => (
                            <div
                              key={index}
                              style={{
                                borderLeft: '3px solid #B9573C',
                                backgroundColor: '#FBF9F4',
                                padding: '12px 14px',
                                borderRadius: '0 10px 10px 0'
                              }}
                            >
                              <p style={{ fontSize: '12px', fontWeight: 700, color: '#1D352D', margin: '0 0 4px 0' }}>
                                {item.day}
                              </p>
                              <p style={{ fontSize: '13px', color: '#564E43', lineHeight: 1.5, margin: 0 }}>
                                {item.activity}
                              </p>
                            </div>
                          ))}
                        </div>

                        <form
                          onSubmit={handleAddGroupScheduleNote}
                          style={{
                            paddingTop: '16px',
                            borderTop: '1px solid #DFD5C5',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            maxWidth: '520px'
                          }}
                        >
                          <p style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D', margin: 0 }}>
                            Add a Field Observation
                          </p>
                          <input
                            type="text"
                            value={newScheduleDay}
                            onChange={(e) => setNewScheduleDay(e.target.value)}
                            placeholder="Day / Time (e.g., Day 3 · Evening Ritual)"
                            style={INPUT_STYLE}
                          />
                          <textarea
                            value={newScheduleNote}
                            onChange={(e) => setNewScheduleNote(e.target.value)}
                            placeholder="Share ritual observations or visitor tips..."
                            rows={2}
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '10px',
                              border: '1px solid #DFD5C5',
                              backgroundColor: '#FBF9F4',
                              fontSize: '13px',
                              color: '#1D352D',
                              outline: 'none',
                              fontFamily: 'inherit'
                            }}
                          />
                          <div>
                            <button type="submit" className="cl-btn-forest">
                              Post Field Note
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        )}
      </div>
    </div>
  );
}
