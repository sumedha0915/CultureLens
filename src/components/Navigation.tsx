import image_820011786a311da6c5ee631c8b3a19ab4615d607 from 'figma:asset/820011786a311da6c5ee631c8b3a19ab4615d607.png';
import {
  BookOpen,
  Map,
  Calendar,
  Mic,
  MessageCircle,
  LogIn,
  LogOut,
  Globe
} from 'lucide-react';
import { AuthUser } from '../types';
import { SITE_LANGUAGES, SiteLanguageCode, useLanguage } from '../context/LanguageContext';

interface NavigationProps {
  currentView: 'home' | 'map' | 'calendar' | 'contribute' | 'dashboard' | 'discovery';
  onNavigate: (
    view: 'home' | 'map' | 'calendar' | 'contribute' | 'dashboard' | 'discovery'
  ) => void;
  pendingCount?: number;
  routeCount?: number;
  onOpenAgent?: () => void;
  authUser?: AuthUser | null;
  onOpenAuth?: () => void;
  onSignOut?: () => void;
}

export function Navigation({
  currentView,
  onNavigate,
  pendingCount = 0,
  routeCount = 3,
  onOpenAgent,
  authUser,
  onOpenAuth,
  onSignOut
}: NavigationProps) {
  const { lang, setLang, t } = useLanguage();

  const navItems = [
    { id: 'home' as const, label: t('nav.diary', 'Diary'), icon: BookOpen },
    { id: 'map' as const, label: t('nav.atlas', 'Atlas'), icon: Map },
    { id: 'calendar' as const, label: t('nav.calendar', 'Calendar'), icon: Calendar },
    {
      id: 'contribute' as const,
      label: t('nav.contribute', 'Contribute'),
      icon: Mic,
      badge: pendingCount
    }
  ];

  return (
    <>
      <header className="cl-masthead">
        {/* Fine Linen Bookcloth Accent Line */}
        <div
          style={{
            height: '3px',
            background: 'linear-gradient(90deg, #24382F 0%, #A84A32 50%, #C4923E 100%)'
          }}
        />

        <div className="cl-masthead-inner">
          {/* Journal Title & Volume */}
          <div className="cl-brand" onClick={() => onNavigate('home')}>
            <div className="cl-brand-logo">
              <img
                src={image_820011786a311da6c5ee631c8b3a19ab4615d607}
                alt="CultureLens"
                style={{ width: '26px', height: '26px', objectFit: 'contain' }}
              />
            </div>
            <div>
              <span
                className="cl-brand-title"
                style={{
                  display: 'block',
                  fontSize: '25px',
                  fontWeight: 700,
                  color: '#2A231D',
                  lineHeight: 1.05
                }}
              >
                CultureLens
              </span>
              <span
                className="cl-mono"
                style={{
                  display: 'block',
                  fontSize: '9.5px',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#7D7062',
                  marginTop: '2px',
                  whiteSpace: 'nowrap'
                }}
              >
                {t('nav.journalSub', 'FIELD JOURNAL · VOL. IV')}
              </span>
            </div>
          </div>

          {/* Center 4 Core Tabs (Desktop) */}
          <nav className="cl-nav-dock cl-desktop-dock" aria-label="Main Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                currentView === item.id ||
                (item.id === 'map' && currentView === 'discovery') ||
                (item.id === 'contribute' && currentView === 'dashboard');
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`cl-nav-pill ${isActive ? 'active' : ''}`}
                >
                  <Icon
                    size={16}
                    strokeWidth={1.85}
                    style={{
                      color: isActive ? '#C4923E' : '#A84A32',
                      flexShrink: 0
                    }}
                  />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="cl-badge">{item.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Language Switcher + Sign In + Field Guide */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 9px',
                borderRadius: '8px',
                border: '1px solid #C2B29B',
                backgroundColor: '#FBF8F2'
              }}
              title="Translate website across Indian languages"
            >
              <Globe size={14} style={{ color: '#A84A32', flexShrink: 0 }} />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as SiteLanguageCode)}
                aria-label="Translate website language"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#24382F',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  outline: 'none',
                  paddingRight: '2px'
                }}
              >
                {SITE_LANGUAGES.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {authUser ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '4px 10px 4px 6px',
                  borderRadius: '999px',
                  border: '1px solid #C2B29B',
                  backgroundColor: '#EFE7D8'
                }}
              >
                <img
                  src={authUser.avatar}
                  alt={authUser.name}
                  style={{ width: '24px', height: '24px', borderRadius: '999px', objectFit: 'cover' }}
                />
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#24382F', whiteSpace: 'nowrap' }}>
                  {authUser.name.split(' ')[0]}
                </span>
                {onSignOut && (
                  <button
                    onClick={onSignOut}
                    aria-label="Sign out"
                    title="Sign out"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#A84A32',
                      display: 'inline-flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      padding: '2px'
                    }}
                  >
                    <LogOut size={13} />
                  </button>
                )}
              </div>
            ) : (
              onOpenAuth && (
                <button
                  onClick={onOpenAuth}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: '1px solid #C2B29B',
                    backgroundColor: '#EFE7D8',
                    color: '#24382F',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
                >
                  <LogIn size={14} style={{ color: '#A84A32', flexShrink: 0 }} />
                  <span>{t('nav.signIn', 'Sign In')}</span>
                </button>
              )
            )}

            {onOpenAgent && (
              <button
                onClick={onOpenAgent}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: '1px solid #24382F',
                  backgroundColor: '#24382F',
                  color: '#FBF8F2',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer'
                }}
                title="Open Cultural Field Guide"
              >
                <MessageCircle size={15} style={{ color: '#C4923E', flexShrink: 0 }} />
                <span>{t('nav.fieldGuide', 'Field Guide')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE BOTTOM CHAPTER BAR */}
      <nav
        className="cl-mobile-bar"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          backgroundColor: 'rgba(251, 248, 242, 0.98)',
          borderTop: '1px solid #D8CBB8',
          padding: '8px 10px',
          justifyContent: 'space-around',
          alignItems: 'center'
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            currentView === item.id ||
            (item.id === 'map' && currentView === 'discovery') ||
            (item.id === 'contribute' && currentView === 'dashboard');
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '3px',
                padding: '5px 9px',
                borderRadius: '8px',
                border: 'none',
                background: isActive ? '#EFE7D8' : 'transparent',
                color: isActive ? '#24382F' : '#7D7062',
                fontSize: '10.5px',
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer'
              }}
            >
              <Icon size={17} strokeWidth={1.85} style={{ color: isActive ? '#A84A32' : '#7D7062' }} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
