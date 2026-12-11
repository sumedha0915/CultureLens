import { useState } from 'react';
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
  Users
} from 'lucide-react';
import { Submission, Festival, CommunityUser } from '../types';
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
  onNavigateToDashboard
}: ContributorUploadProps) {
  const [users, setUsers] = useState<CommunityUser[]>(mockCommunityUsers);
  const [indexedUser, setIndexedUser] = useState<number>(0);
  const [followedIds, setFollowedIds] = useState<string[]>(['u1']);
  const [activeTab, setActiveTab] = useState<'places' | 'group' | 'submit'>('submit');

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

  const selectedUser = users[indexedUser];
  const isFollowing = followedIds.includes(selectedUser.id);

  const handleToggleFollow = () => {
    setUsers((prev) =>
      prev.map((u, idx) => {
        if (idx !== indexedUser) return u;
        return {
          ...u,
          followers: isFollowing ? u.followers - 1 : u.followers + 1
        };
      })
    );
    setFollowedIds((prev) =>
      isFollowing ? prev.filter((id) => id !== selectedUser.id) : [...prev, selectedUser.id]
    );
  };

  const memberFestivals = festivals.filter(
    (f) =>
      selectedUser.trips.includes(f.name) ||
      f.location.place
        .toLowerCase()
        .includes(selectedUser.location.split(',')[1]?.trim().toLowerCase() || '')
  );
  const displayedFestivals =
    memberFestivals.length > 0 ? memberFestivals : festivals.slice(0, 4);

  const handleAddGroupScheduleNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScheduleNote.trim()) return;
    setUsers((prev) =>
      prev.map((u, idx) => {
        if (idx !== indexedUser) return u;
        return {
          ...u,
          days: u.days + 1,
          schedule: [
            ...u.schedule,
            {
              day: newScheduleDay.trim() || `Day ${u.schedule.length + 1}`,
              activity: newScheduleNote.trim()
            }
          ]
        };
      })
    );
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

  const liveConfidence = computeConfidenceFormula({
    contributorFollowers: selectedUser.followers,
    contributorDays: selectedUser.days,
    hasFestivalName: Boolean(formData.festivalName.trim()),
    hasLocation: Boolean(formData.locationPlace.trim()),
    hasDates: Boolean(formData.dates.trim()),
    descriptionLength: formData.description.trim().length,
    hasMediaAttachment: Boolean(selectedFileName),
    contentSeed: `${formData.festivalName}|${formData.locationPlace}`
  });

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.festivalName.trim() || !consentGranted) return;

    setIsUploading(true);

    setTimeout(() => {
      const langLabel =
        SUPPORTED_INDIC_LANGUAGES.find((l) => l.code === formData.language)?.label || formData.language;
      const newSub: Submission = {
        id: `s-${Date.now()}`,
        contributorName: attributionPref === 'anonymous' ? 'Anonymous Custodian' : selectedUser.name,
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
        extractedData: {
          name: formData.festivalName.trim(),
          date: formData.dates.trim() || 'November 15-18, 2026',
          location: formData.locationPlace.trim() || selectedUser.location,
          description: formData.description.trim() || liveNLP.extractiveSummary
        }
      };

      onAddSubmission?.(newSub);

      setUsers((prev) =>
        prev.map((u, idx) =>
          idx === indexedUser
            ? {
                ...u,
                photos: u.photos + 1,
                trips: [formData.festivalName.trim(), ...u.trips]
              }
            : u
        )
      );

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
                Share &amp; Preserve Living Heritage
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
              Document regional oral histories, folk rituals, and field logs with community verification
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

        {/* Community Guardian Profile Card */}
        <div
          style={{
            padding: '24px',
            marginBottom: '28px',
            borderRadius: '20px',
            border: '1px solid #DFD5C5',
            backgroundColor: '#EDE5D6'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '20px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flex: '1 1 360px' }}>
              <div style={{ position: 'relative', width: '76px', height: '76px', flexShrink: 0 }}>
                <img
                  src={selectedUser.img}
                  alt={selectedUser.name}
                  style={{
                    width: '76px',
                    height: '76px',
                    borderRadius: '18px',
                    objectFit: 'cover',
                    border: '2px solid #FBF9F4'
                  }}
                />
                {selectedUser.online && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '-2px',
                      right: '-2px',
                      width: '14px',
                      height: '14px',
                      borderRadius: '999px',
                      backgroundColor: '#1D352D',
                      border: '2px solid #FBF9F4'
                    }}
                    title="Active Guardian"
                  />
                )}
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '4px'
                  }}
                >
                  <h2
                    className="cl-serif"
                    style={{ fontSize: '28px', fontWeight: 400, color: '#1D352D', margin: 0 }}
                  >
                    {selectedUser.name}
                  </h2>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#FBF9F4',
                      border: '1px solid #DFD5C5',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#1D352D'
                    }}
                  >
                    {selectedUser.role}
                  </span>
                </div>

                <p
                  style={{
                    fontSize: '12px',
                    color: '#7C7467',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    margin: '0 0 8px 0'
                  }}
                >
                  <MapPin size={13} style={{ color: '#B9573C' }} />
                  <span>{selectedUser.location}</span>
                  <span>·</span>
                  <span style={{ color: '#1D352D', fontWeight: 600 }}>
                    Checked in at {selectedUser.checkedInAt}
                  </span>
                </p>

                <p style={{ fontSize: '13px', color: '#564E43', maxWidth: '540px', lineHeight: 1.55, margin: 0 }}>
                  {selectedUser.bio}
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '14px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={handleToggleFollow}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: isFollowing ? '#1D352D' : '#B9573C',
                    color: '#F7F2E8',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck size={14} />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} />
                      <span>Follow Guardian</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('submit')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#FBF9F4',
                    color: '#1D352D',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={14} style={{ color: '#B9573C' }} />
                  <span>Record Story</span>
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, minmax(72px, auto))',
                  gap: '18px',
                  backgroundColor: '#FBF9F4',
                  padding: '12px 18px',
                  borderRadius: '12px',
                  border: '1px solid #DFD5C5',
                  textAlign: 'center'
                }}
              >
                <div>
                  <span style={{ display: 'block', fontSize: '12px', color: '#7C7467', marginBottom: '2px' }}>Followers</span>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                      fontSize: '26px',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: '#1D352D'
                    }}
                  >
                    {selectedUser.followers.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '12px', color: '#7C7467', marginBottom: '2px' }}>Following</span>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                      fontSize: '26px',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: '#1D352D'
                    }}
                  >
                    {selectedUser.following}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '12px', color: '#7C7467', marginBottom: '2px' }}>Media</span>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                      fontSize: '26px',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: '#1D352D'
                    }}
                  >
                    {selectedUser.photos}
                  </span>
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: '12px', color: '#7C7467', marginBottom: '2px' }}>Field Days</span>
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', 'Lora', Georgia, serif",
                      fontSize: '26px',
                      fontWeight: 700,
                      lineHeight: 1.1,
                      color: '#B9573C'
                    }}
                  >
                    {selectedUser.days}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Guardian Switcher & Sub-Tabs */}
          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid #DFD5C5',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#7C7467',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Users size={15} style={{ color: '#B9573C' }} />
                Guardian:
              </span>
              {users.map((user, idx) => {
                const active = idx === indexedUser;
                return (
                  <button
                    key={user.id}
                    onClick={() => setIndexedUser(idx)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 11px',
                      borderRadius: '999px',
                      border: active ? '1px solid #1D352D' : '1px solid #DFD5C5',
                      backgroundColor: active ? '#1D352D' : '#FBF9F4',
                      color: active ? '#F7F2E8' : '#564E43',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <img
                      src={user.img}
                      alt={user.name}
                      style={{ width: '16px', height: '16px', borderRadius: '999px', objectFit: 'cover' }}
                    />
                    <span>{user.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: '#FBF9F4',
                padding: '4px',
                borderRadius: '11px',
                border: '1px solid #DFD5C5'
              }}
            >
              {(
                [
                  { id: 'submit', label: '+ Record & Upload' },
                  { id: 'places', label: `${selectedUser.name.split(' ')[0]}'s Stories (${displayedFestivals.length})` },
                  { id: 'group', label: 'Field Log' }
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: active ? '#DFE6D8' : 'transparent',
                      color: active ? '#1D352D' : '#564E43',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TAB 1: Record & Upload Oral History */}
        {activeTab === 'submit' && (
          <div
            style={{
              padding: '28px',
              borderRadius: '20px',
              border: '1px solid #DFD5C5',
              backgroundColor: '#EDE5D6'
            }}
          >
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
                  Submitting as <strong>{selectedUser.name}</strong> ({selectedUser.location})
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
                    { id: 'audio', label: 'Voice Story', icon: Mic },
                    { id: 'image', label: 'Photograph', icon: Image },
                    { id: 'text', label: 'Written Chronicle', icon: FileText }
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

              {(uploadType === 'audio' || uploadType === 'image') && (
                <div
                  style={{
                    border: '1px dashed #B9573C',
                    backgroundColor: '#FBF9F4',
                    borderRadius: '12px',
                    padding: '16px',
                    textAlign: 'center'
                  }}
                >
                  <p style={{ fontSize: '12.5px', color: '#564E43', margin: '0 0 8px 0' }}>
                    {selectedFileName
                      ? `Attached: ${selectedFileName}`
                      : uploadType === 'audio'
                      ? 'Attach regional voice recording (MP3, WAV, WebM, OGG · <=30s sync / >30s async Batch)'
                      : 'Attach festival photograph (JPG, PNG, WebP)'}
                  </p>
                  <input
                    type="file"
                    accept={uploadType === 'audio' ? 'audio/*' : 'image/*'}
                    onChange={async (e) => {
                      const file = e.target.files?.[0] || null;
                      setSelectedFileName(file?.name || '');
                      if (uploadType === 'audio' && file) {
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
                      }
                    }}
                    style={{ fontSize: '12px', color: '#1D352D' }}
                  />

                  {audioValidationNote && uploadType === 'audio' && (
                    <p style={{ fontSize: '11.5px', color: '#24382F', margin: '8px 0 0 0', fontWeight: 600 }}>
                      {audioValidationNote}
                    </p>
                  )}

                  {uploadType === 'audio' && selectedAudioFile && (
                    <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
                  <span>{isUploading ? 'Processing...' : 'Submit Heritage Story'}</span>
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
                    Added to {selectedUser.name}&apos;s stories and queued for community verification!
                  </span>
                </div>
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
            )}
          </div>
        )}

        {/* TAB 2: Member's Documented Stories & Ratings */}
        {activeTab === 'places' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {displayedFestivals.map((festival) => {
              const { stars, rating } = getFestivalRating(festival);
              return (
                <div
                  key={festival.id}
                  onClick={() => onSelectFestival?.(festival)}
                  style={{
                    padding: '18px',
                    borderRadius: '18px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#FBF9F4',
                    cursor: 'pointer',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '16px',
                    alignItems: 'center'
                  }}
                >
                  <img
                    src={festival.imageUrl}
                    alt={festival.name}
                    style={{
                      width: '140px',
                      height: '100px',
                      borderRadius: '12px',
                      objectFit: 'cover',
                      flexShrink: 0
                    }}
                  />
                  <div style={{ flex: '1 1 260px' }}>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginBottom: '6px'
                      }}
                    >
                      <div>
                        <h4
                          className="cl-serif"
                          style={{ fontSize: '20px', fontWeight: 700, color: '#1D352D', margin: '0 0 4px 0' }}
                        >
                          {festival.name}
                        </h4>
                        <p
                          style={{
                            fontSize: '12px',
                            color: '#7C7467',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            margin: 0
                          }}
                        >
                          <MapPin size={13} style={{ color: '#B9573C' }} />
                          {festival.location.place} · {festival.dates}
                        </p>
                      </div>

                      <div onClick={(e) => e.stopPropagation()}>
                        <StarRating
                          stars={stars}
                          rating={rating}
                          interactive={true}
                          onRate={(newStars) => onRateFestival?.(festival.id, newStars)}
                        />
                      </div>
                    </div>

                    <p style={{ fontSize: '13px', color: '#564E43', lineHeight: 1.55, margin: 0 }}>
                      {festival.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: Field Log */}
        {activeTab === 'group' && (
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
                Community Field Schedule &amp; Notes
              </h4>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
              {selectedUser.schedule.map((item, index) => (
                <div
                  key={index}
                  style={{
                    borderLeft: '3px solid #B9573C',
                    paddingLeft: '14px',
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
                  Post Field Note as {selectedUser.name.split(' ')[0]}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
