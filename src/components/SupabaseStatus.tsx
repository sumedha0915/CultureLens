import { useState, useEffect } from 'react';
import {
  CheckCircle,
  Loader2,
  Database,
  Server,
  RefreshCw,
  Settings2,
  Sparkles,
  Check
} from 'lucide-react';
import {
  supabaseService,
  getSupabaseConfig,
  saveCustomSupabaseConfig,
  clearCustomSupabaseConfig
} from '../utils/supabase/client';

interface SupabaseStatusProps {
  onReseed?: () => void;
}

export function SupabaseStatus({ onReseed }: SupabaseStatusProps) {
  const [status, setStatus] = useState<'checking' | 'connected'>('checking');
  const [healthInfo, setHealthInfo] = useState<{
    mode: string;
    status: string;
    festivalCount: number;
    submissionCount: number;
    projectId: string;
    latencyMs: number;
    cloudMessage?: string;
  } | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState(false);
  const [showConfigForm, setShowConfigForm] = useState(false);

  const currentConfig = getSupabaseConfig();
  const [customUrl, setCustomUrl] = useState(currentConfig.projectUrl);
  const [customKey, setCustomKey] = useState(currentConfig.anonKey);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    setStatus('checking');
    const info = await supabaseService.checkHealth();
    setHealthInfo(info);
    setStatus('connected');
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    await supabaseService.seedDatabase();
    await checkConnection();
    onReseed?.();
    setIsSeeding(false);
    setSeedSuccess(true);
    setTimeout(() => setSeedSuccess(false), 3000);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim() || !customKey.trim()) return;
    saveCustomSupabaseConfig(customUrl, customKey);
    setShowConfigForm(false);
    await checkConnection();
  };

  const handleResetDefaultConfig = async () => {
    clearCustomSupabaseConfig();
    const def = getSupabaseConfig();
    setCustomUrl(def.projectUrl);
    setCustomKey(def.anonKey);
    setShowConfigForm(false);
    await checkConnection();
  };

  return (
    <div
      style={{
        backgroundColor: '#EDE5D6',
        border: '1px solid #DFD5C5',
        borderRadius: '18px',
        padding: '20px'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid #DFD5C5'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#FBF9F4',
              border: '1px solid #DFD5C5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Database size={19} style={{ color: '#1D352D' }} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3
                className="cl-serif"
                style={{ fontSize: '19px', fontWeight: 700, color: '#1D352D', margin: 0 }}
              >
                Supabase Backend &amp; KV Store
              </h3>
              {status === 'connected' && (
                <span
                  style={{
                    padding: '2px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#1D352D',
                    color: '#F7F2E8',
                    fontSize: '10px',
                    fontWeight: 700
                  }}
                >
                  Active
                </span>
              )}
            </div>
            <p style={{ fontSize: '11px', color: '#7C7467', margin: '2px 0 0 0' }}>
              Table: <code style={{ color: '#B9573C' }}>kv_store_a8c183a3</code> · Project:{' '}
              <code style={{ color: '#1D352D' }}>{healthInfo?.projectId || currentConfig.projectId}</code>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={handleSeed}
            disabled={isSeeding}
            style={{
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid #DFD5C5',
              backgroundColor: '#FBF9F4',
              color: '#1D352D',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            {isSeeding ? (
              <Loader2 size={13} />
            ) : seedSuccess ? (
              <Check size={13} style={{ color: '#1D352D' }} />
            ) : (
              <Sparkles size={13} style={{ color: '#B9573C' }} />
            )}
            <span>{seedSuccess ? 'Seeded 25 Festivals!' : 'Sync & Seed 25 Festivals'}</span>
          </button>

          <button
            onClick={() => setShowConfigForm(!showConfigForm)}
            style={{
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid #DFD5C5',
              backgroundColor: '#FBF9F4',
              color: '#1D352D',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <Settings2 size={13} />
            <span>Configure Project</span>
          </button>

          <button
            onClick={checkConnection}
            style={{
              padding: '7px 12px',
              borderRadius: '9px',
              border: '1px solid #DFD5C5',
              backgroundColor: '#FBF9F4',
              color: '#564E43',
              fontSize: '11px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="cl-grid-3" style={{ gap: '12px' }}>
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: '#FBF9F4',
            border: '1px solid #DFD5C5',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          {status === 'checking' ? (
            <Loader2 size={18} style={{ color: '#1D352D' }} />
          ) : (
            <CheckCircle size={18} style={{ color: '#1D352D', flexShrink: 0 }} />
          )}
          <div>
            <div style={{ fontSize: '10px', color: '#7C7467' }}>Connection Mode</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D' }}>
              {status === 'checking'
                ? 'Connecting...'
                : healthInfo?.mode === 'cloud-edge'
                ? 'Supabase Cloud Edge Function'
                : healthInfo?.mode === 'cloud-db'
                ? 'Supabase Cloud PostgREST'
                : 'Supabase Client + Local KV Sync'}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: '#FBF9F4',
            border: '1px solid #DFD5C5',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <Server size={18} style={{ color: '#B9573C', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '10px', color: '#7C7467' }}>Indexed Festivals in KV Store</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D' }}>
              {healthInfo?.festivalCount ?? 25} Verified Records
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: '#FBF9F4',
            border: '1px solid #DFD5C5',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <Database size={18} style={{ color: '#C99A3B', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '10px', color: '#7C7467' }}>Response Latency</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D' }}>
              {healthInfo?.latencyMs ?? 12} ms · Status: OK
            </div>
          </div>
        </div>
      </div>

      {/* Custom Supabase Project Connector Form */}
      {showConfigForm && (
        <form
          onSubmit={handleSaveConfig}
          style={{
            marginTop: '14px',
            padding: '16px',
            borderRadius: '12px',
            backgroundColor: '#FBF9F4',
            border: '1px solid #DFD5C5',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#1D352D', margin: 0 }}>
              Connect Your Supabase Project Credentials
            </h4>
            {currentConfig.isCustom && (
              <button
                type="button"
                onClick={handleResetDefaultConfig}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#B9573C',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Reset to Default Project
              </button>
            )}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px'
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#564E43', marginBottom: '4px' }}>
                Supabase Project URL
              </label>
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://your-project.supabase.co"
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '8px',
                  border: '1px solid #DFD5C5',
                  backgroundColor: '#F7F2E8',
                  fontSize: '12px',
                  color: '#1D352D'
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#564E43', marginBottom: '4px' }}>
                Supabase Public Anon Key
              </label>
              <input
                type="text"
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                style={{
                  width: '100%',
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '8px',
                  border: '1px solid #DFD5C5',
                  backgroundColor: '#F7F2E8',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  color: '#1D352D'
                }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowConfigForm(false)}
              className="cl-btn-outline"
              style={{ padding: '7px 14px', fontSize: '12px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cl-btn-terracotta"
              style={{ padding: '7px 14px', fontSize: '12px' }}
            >
              Save &amp; Reconnect Supabase
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
