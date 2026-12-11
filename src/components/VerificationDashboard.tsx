import { useState } from 'react';
import {
  CheckCircle,
  XCircle,
  Clock,
  Mic,
  Image as ImageIcon,
  FileText,
  MapPin,
  Calendar,
  Compass,
  ShieldCheck,
  AlertTriangle,
  ArrowBigUp,
  ArrowBigDown,
  MessageSquare,
  Send,
  LogIn,
  BadgeCheck
} from 'lucide-react';
import { Submission, Festival, AuthUser } from '../types';
import { detectDuplicateFestival } from '../utils/algorithms';

interface VerificationDashboardProps {
  submissions: Submission[];
  existingFestivals?: Festival[];
  authUser: AuthUser | null;
  onRequireAuth: () => void;
  onVoteSubmission: (id: string, direction: 'up' | 'down') => void;
  onAddVouchNote: (id: string, text: string) => void;
  onVerifySubmission: (id: string) => void;
  onRejectSubmission: (id: string) => void;
  onNavigateToMap?: () => void;
}

const PUBLIC_QUORUM = 10;

export function VerificationDashboard({
  submissions,
  existingFestivals = [],
  authUser,
  onRequireAuth,
  onVoteSubmission,
  onAddVouchNote,
  onVerifySubmission,
  onRejectSubmission,
  onNavigateToMap
}: VerificationDashboardProps) {
  const [activeStatusTab, setActiveStatusTab] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [expandedNotesId, setExpandedNotesId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const verifiedCount = submissions.filter((s) => s.status === 'verified').length;
  const rejectedCount = submissions.filter((s) => s.status === 'rejected').length;

  const getSubmissionTypeIcon = (type: string) => {
    switch (type) {
      case 'audio':
        return Mic;
      case 'image':
        return ImageIcon;
      default:
        return FileText;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const filteredSubmissions = submissions.filter((s) => {
    if (activeStatusTab === 'all') return true;
    return s.status === activeStatusTab;
  });

  const handleProtectedVote = (id: string, dir: 'up' | 'down') => {
    if (!authUser) {
      onRequireAuth();
      return;
    }
    onVoteSubmission(id, dir);
  };

  const handlePostNote = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!authUser) {
      onRequireAuth();
      return;
    }
    const text = (draftNotes[id] || '').trim();
    if (!text) return;
    onAddVouchNote(id, text);
    setDraftNotes((prev) => ({ ...prev, [id]: '' }));
  };

  const SubmissionPostCard = ({ submission }: { submission: Submission }) => {
    const TypeIcon = getSubmissionTypeIcon(submission.submissionType);
    const duplicateCheck = detectDuplicateFestival(
      submission.festivalName,
      submission.extractedData?.location || submission.region,
      existingFestivals
    );

    const baseUpvotes = submission.upvotes ?? Math.max(4, Math.round((submission.aiConfidence || 85) / 11));
    const baseDownvotes = submission.downvotes ?? 1;
    const netVotes = Math.max(0, baseUpvotes - baseDownvotes);
    const quorumPct = Math.min(100, Math.round((netVotes / PUBLIC_QUORUM) * 100));
    const notes = submission.vouchNotes || [];
    const notesOpen = expandedNotesId === submission.id;
    const authorHandle = `@${submission.contributorName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 18)}`;

    return (
      <article
        style={{
          padding: '20px 22px',
          borderRadius: '18px',
          border: '1px solid #D8CBB8',
          backgroundColor: '#FBF8F2',
          boxShadow: '0 4px 16px rgba(42, 35, 29, 0.04)'
        }}
      >
        {/* Twitter/X Style Author Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '999px',
                backgroundColor: '#24382F',
                color: '#FBF8F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '20px',
                fontWeight: 700,
                flexShrink: 0,
                border: '2px solid #EFE7D8'
              }}
            >
              {submission.contributorName.charAt(0).toUpperCase()}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#2A231D' }}>
                  {submission.contributorName}
                </span>
                <BadgeCheck size={15} style={{ color: '#24382F' }} />
                <span style={{ fontSize: '13.5px', color: '#7D7062' }}>{authorHandle}</span>
                <span style={{ color: '#C2B29B' }}>·</span>
                <span style={{ fontSize: '13.5px', color: '#7D7062' }}>
                  {formatDate(submission.submittedAt)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#A84A32'
                  }}
                >
                  <TypeIcon size={12} />
                  {submission.language} · {submission.region} India
                </span>
                {duplicateCheck.isDuplicate && submission.status === 'pending' && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#A84A32',
                      backgroundColor: 'rgba(168, 74, 50, 0.1)',
                      padding: '1px 8px',
                      borderRadius: '999px'
                    }}
                  >
                    <AlertTriangle size={12} />
                    Similar to {duplicateCheck.matchedFestivalName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span
            style={{
              padding: '4px 11px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor:
                submission.status === 'verified'
                  ? '#E3E8DD'
                  : submission.status === 'rejected'
                  ? 'rgba(168, 74, 50, 0.14)'
                  : netVotes >= PUBLIC_QUORUM
                  ? '#E3E8DD'
                  : '#EFE7D8',
              color:
                submission.status === 'rejected'
                  ? '#A84A32'
                  : '#24382F',
              flexShrink: 0
            }}
          >
            {submission.status === 'verified'
              ? 'Published to Atlas'
              : submission.status === 'rejected'
              ? 'Flagged / Closed'
              : netVotes >= PUBLIC_QUORUM
              ? 'Publicly Authenticated'
              : `${netVotes}/${PUBLIC_QUORUM} Votes`}
          </span>
        </div>

        {/* Post Body */}
        <div style={{ paddingLeft: '56px' }}>
          <h3
            className="cl-serif"
            style={{ fontSize: '28px', color: '#24382F', margin: '0 0 6px 0', lineHeight: 1.15 }}
          >
            {submission.extractedData?.name || submission.festivalName}
          </h3>

          {(submission.extractedData?.location || submission.extractedData?.date) && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '14px',
                fontSize: '14px',
                color: '#5C5044',
                marginBottom: '10px'
              }}
            >
              {submission.extractedData?.date && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                  <Calendar size={14} style={{ color: '#C4923E' }} />
                  {submission.extractedData.date}
                </span>
              )}
              {submission.extractedData?.location && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <MapPin size={14} style={{ color: '#A84A32' }} />
                  {submission.extractedData.location}
                </span>
              )}
            </div>
          )}

          {submission.extractedData?.description && (
            <p style={{ fontSize: '15.5px', color: '#2A231D', lineHeight: 1.6, margin: '0 0 14px 0' }}>
              {submission.extractedData.description}
            </p>
          )}

          {/* Evidence-Aware Moderation Signals (Votes alone never bypass consent or duplicate guardrails) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px', fontSize: '12px', color: '#5C5044' }}>
            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: submission.consentGranted !== false ? '#E3E8DD' : '#EFE7D8', color: '#24382F', fontWeight: 600 }}>
              Consent: {submission.consentGranted !== false ? 'Granted' : 'Missing'}
            </span>
            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: submission.hasSourceCitation ? '#E3E8DD' : '#EFE7D8', color: '#24382F', fontWeight: 600 }}>
              Source: {submission.hasSourceCitation ? 'Cited' : 'Moderator Check Needed'}
            </span>
            <span style={{ padding: '2px 8px', borderRadius: '6px', backgroundColor: duplicateCheck.isDuplicate ? 'rgba(168, 74, 50, 0.14)' : '#E3E8DD', color: duplicateCheck.isDuplicate ? '#A84A32' : '#24382F', fontWeight: 600 }}>
              {duplicateCheck.isDuplicate ? 'Possible Duplicate' : 'Unique Record'}
            </span>
          </div>

          {/* Community Quorum Bar */}
          <div style={{ marginBottom: '14px' }}>
            <div
              style={{
                height: '6px',
                borderRadius: '999px',
                backgroundColor: '#EFE7D8',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${quorumPct}%`,
                  height: '100%',
                  backgroundColor: netVotes >= PUBLIC_QUORUM ? '#24382F' : '#C4923E',
                  transition: 'width 0.2s ease'
                }}
              />
            </div>
          </div>

          {/* Twitter-Style Interactive Action Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              paddingTop: '10px',
              borderTop: '1px solid #EFE7D8'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Upvote / Authenticate */}
              <button
                onClick={() => handleProtectedVote(submission.id, 'up')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: submission.userVote === 'up' ? '1.5px solid #24382F' : '1px solid #D8CBB8',
                  backgroundColor: submission.userVote === 'up' ? '#24382F' : '#F6F1E7',
                  color: submission.userVote === 'up' ? '#FBF8F2' : '#24382F',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                title="Upvote / Vouch for authenticity"
              >
                <ArrowBigUp size={17} fill={submission.userVote === 'up' ? '#C4923E' : 'none'} />
                <span>Authenticate · {baseUpvotes}</span>
              </button>

              {/* Downvote / Dispute */}
              <button
                onClick={() => handleProtectedVote(submission.id, 'down')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 11px',
                  borderRadius: '999px',
                  border: submission.userVote === 'down' ? '1.5px solid #A84A32' : '1px solid #D8CBB8',
                  backgroundColor: submission.userVote === 'down' ? 'rgba(168, 74, 50, 0.14)' : '#F6F1E7',
                  color: '#A84A32',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
                title="Flag inaccurate details"
              >
                <ArrowBigDown size={17} fill={submission.userVote === 'down' ? '#A84A32' : 'none'} />
                <span>{baseDownvotes}</span>
              </button>

              {/* Replies / Vouch Notes */}
              <button
                onClick={() => setExpandedNotesId(notesOpen ? null : submission.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 11px',
                  borderRadius: '999px',
                  border: '1px solid #D8CBB8',
                  backgroundColor: notesOpen ? '#EFE7D8' : '#F6F1E7',
                  color: '#5C5044',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <MessageSquare size={14} />
                <span>{notes.length}</span>
              </button>
            </div>

            {/* Custodian Publish / Reject Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {submission.status === 'pending' && (
                <>
                  <button
                    onClick={() => onRejectSubmission(submission.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #C2B29B',
                      backgroundColor: '#F6F1E7',
                      color: '#A84A32',
                      fontSize: '13px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    <XCircle size={14} />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => onVerifySubmission(submission.id)}
                    className="cl-btn-forest"
                    style={{ padding: '7px 14px', fontSize: '13px' }}
                  >
                    <CheckCircle size={14} style={{ color: '#C4923E' }} />
                    <span>Publish to Atlas</span>
                  </button>
                </>
              )}

              {submission.status === 'verified' && onNavigateToMap && (
                <button
                  onClick={onNavigateToMap}
                  className="cl-btn-outline"
                  style={{ padding: '6px 12px', fontSize: '13px' }}
                >
                  <Compass size={14} style={{ color: '#A84A32' }} />
                  <span>View on Atlas</span>
                </button>
              )}
            </div>
          </div>

          {/* Expandable Reply / Vouch Thread */}
          {notesOpen && (
            <div
              style={{
                marginTop: '14px',
                paddingTop: '12px',
                borderTop: '1px dashed #D8CBB8',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              {notes.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '9px 12px',
                    borderRadius: '10px',
                    backgroundColor: '#F6F1E7',
                    border: '1px solid #EFE7D8'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', marginBottom: '2px' }}>
                    <strong style={{ color: '#24382F' }}>{n.authorName}</strong>
                    <span style={{ color: '#7D7062' }}>{n.authorHandle}</span>
                    <span style={{ color: '#C2B29B' }}>·</span>
                    <span style={{ color: '#7D7062' }}>{n.createdAt}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '14px', color: '#2A231D' }}>{n.text}</p>
                </div>
              ))}

              <form onSubmit={(e) => handlePostNote(e, submission.id)} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={draftNotes[submission.id] || ''}
                  onChange={(e) => setDraftNotes((prev) => ({ ...prev, [submission.id]: e.target.value }))}
                  placeholder={authUser ? `Reply as ${authUser.handle}...` : 'Sign in to add a verification note...'}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#FFFFFF',
                    fontSize: '13.5px',
                    color: '#2A231D'
                  }}
                />
                <button
                  type="submit"
                  className="cl-btn-forest"
                  style={{ padding: '8px 14px', fontSize: '13px' }}
                >
                  <Send size={13} />
                  <span>Post</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div style={{ padding: '28px 0 64px' }}>
      <div className="cl-container">
        <div
          style={{
            marginBottom: '20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '14px'
          }}
        >
          <div>
            <span
              style={{
                display: 'block',
                fontSize: '11.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.16em',
                color: '#A84A32',
                marginBottom: '6px'
              }}
            >
              PUBLIC COMMUNITY AUTHENTICATION
            </span>
            <h2
              className="cl-serif"
              style={{ fontSize: '40px', fontWeight: 400, color: '#24382F', margin: '0 0 6px 0' }}
            >
              Public Vote &amp; Verification Feed
            </h2>
            <p style={{ fontSize: '15.5px', color: '#5C5044', margin: 0 }}>
              Upvote verified cultural records, flag inaccuracies, or post field notes under your signed-in account.
            </p>
          </div>

          {!authUser ? (
            <button
              onClick={onRequireAuth}
              className="cl-btn-terracotta"
              style={{ padding: '9px 16px', fontSize: '13.5px' }}
            >
              <LogIn size={15} />
              <span>Sign in to Vote (Google / Phone)</span>
            </button>
          ) : (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 14px',
                borderRadius: '999px',
                backgroundColor: '#E3E8DD',
                border: '1px solid #24382F',
                fontSize: '13px',
                fontWeight: 600,
                color: '#24382F'
              }}
            >
              <img src={authUser.avatar} alt="" style={{ width: '22px', height: '22px', borderRadius: '999px' }} />
              <span>Voting as {authUser.handle}</span>
            </div>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#EFE7D8',
            padding: '5px',
            borderRadius: '12px',
            border: '1px solid #D8CBB8',
            marginBottom: '20px'
          }}
        >
          {(
            [
              { id: 'pending', label: `Open Votes (${pendingCount})`, icon: Clock, color: '#A84A32' },
              { id: 'verified', label: `Authenticated (${verifiedCount})`, icon: CheckCircle, color: '#24382F' },
              { id: 'rejected', label: `Closed (${rejectedCount})`, icon: XCircle, color: '#A84A32' },
              { id: 'all', label: `All (${submissions.length})`, icon: ShieldCheck, color: '#24382F' }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeStatusTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveStatusTab(tab.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: active ? '#24382F' : 'transparent',
                  color: active ? '#FBF8F2' : '#5C5044',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Icon size={14} style={{ color: active ? '#C4923E' : tab.color }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Public Feed List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredSubmissions.length > 0 ? (
            filteredSubmissions.map((submission) => (
              <SubmissionPostCard key={submission.id} submission={submission} />
            ))
          ) : (
            <div
              style={{
                padding: '40px 24px',
                textAlign: 'center',
                borderRadius: '18px',
                border: '1px solid #D8CBB8',
                backgroundColor: '#EFE7D8'
              }}
            >
              <CheckCircle size={32} style={{ color: '#24382F', marginBottom: '8px' }} />
              <p style={{ fontSize: '15px', color: '#5C5044', margin: 0 }}>
                No community submissions in this category.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
