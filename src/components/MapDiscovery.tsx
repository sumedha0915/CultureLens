import { useEffect, useRef, useState, useMemo } from 'react';
import {
  MapPin,
  Calendar,
  Volume2,
  VolumeX,
  Navigation as NavigationIcon,
  Search,
  Crosshair,
  Radar,
  X,
  ArrowRight,
  PanelLeft,
  PanelRight
} from 'lucide-react';
import { Festival } from '../types';
import { getFestivalRating } from '../data/mockData';
import {
  calculateHaversineKm,
  encodeGeohash,
  checkGeofenceStatus,
  REFERENCE_HUBS
} from '../utils/algorithms';
import { compareIndicSoundex } from '../services/ai/indicNlp/indicSoundex';
import { romanizeIndicText } from '../services/ai/indicNlp/indicNlpProcessor';
import { useLanguage } from '../context/LanguageContext';
import { StarRating } from './StarRating';

declare global {
  interface Window {
    L: any;
  }
}

interface MapDiscoveryProps {
  festivals: Festival[];
  onSelectFestival: (festival: Festival) => void;
  focusedFestivalId?: string | null;
  bookmarkedIds: string[];
  onToggleBookmark: (festivalId: string) => void;
}

type MapTileStyle = 'heritage-atlas' | 'parchment-minimal' | 'terrain-relief' | 'satellite';

const TILE_LAYERS: Record<
  MapTileStyle,
  { name: string; url: string; attribution: string; className?: string }
> = {
  'heritage-atlas': {
    name: 'Heritage Atlas',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, USGS, NOAA',
    className: 'cl-map-heritage'
  },
  'parchment-minimal': {
    name: 'Parchment',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    className: 'cl-map-parchment'
  },
  'terrain-relief': {
    name: 'Terrain',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; National Geographic, Esri'
  },
  satellite: {
    name: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri'
  }
};

export function MapDiscovery({
  festivals,
  onSelectFestival,
  focusedFestivalId
}: MapDiscoveryProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const radiusCircleRef = useRef<any>(null);

  const { t, tRegion, tCategory, tFestivalName, tState } = useLanguage();
  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('heritage-atlas');
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(0);
  const [isLocating, setIsLocating] = useState(false);
  const [speakingFestivalId, setSpeakingFestivalId] = useState<string | null>(null);
  const [activeFestival, setActiveFestival] = useState<Festival | null>(null);
  const [sidebarSide, setSidebarSide] = useState<'left' | 'right'>('right');

  const regions = ['All', 'Northeast', 'North', 'West', 'East', 'Central', 'South'];

  const filteredFestivals = useMemo(() => {
    return festivals
      .map((f) => {
        const distanceKm = userLocation
          ? calculateHaversineKm(
              userLocation.lat,
              userLocation.lng,
              f.location.lat,
              f.location.lng
            )
          : null;
        const geohash = encodeGeohash(f.location.lat, f.location.lng, 6);
        const geofence = checkGeofenceStatus(distanceKm);
        return {
          ...f,
          distanceKm,
          geohash,
          geofence
        };
      })
      .filter((f) => {
        if (selectedRegion !== 'All' && f.region !== selectedRegion) return false;
        if (userLocation && radiusKm > 0 && f.distanceKm !== null && f.distanceKm > radiusKm) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const romanQ = romanizeIndicText(searchQuery).toLowerCase();
          const haystack = `${f.name} ${f.state} ${f.location.place} ${f.category} ${f.geohash}`.toLowerCase();
          const soundexHit =
            q.length >= 4 &&
            f.name
              .toLowerCase()
              .split(/\s+/)
              .some((w) => compareIndicSoundex(romanQ || q, w) >= 1);
          return (
            haystack.includes(q) ||
            (romanQ.length >= 2 && haystack.includes(romanQ)) ||
            soundexHit
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return b.aiConfidence - a.aiConfidence;
      });
  }, [festivals, selectedRegion, searchQuery, userLocation, radiusKm]);

  const speakNarrative = (festival: Festival) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (speakingFestivalId === festival.id) {
      setSpeakingFestivalId(null);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      `${festival.name} in ${festival.location.place}. ${festival.description}`
    );
    utterance.rate = 0.98;
    utterance.onend = () => setSpeakingFestivalId(null);
    utterance.onerror = () => setSpeakingFestivalId(null);
    setSpeakingFestivalId(festival.id);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || !window.L || mapInstanceRef.current) return;

    const L = window.L;
    const map = L.map(mapContainerRef.current, {
      center: [22.9734, 78.6569],
      zoom: 5,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: false
    });

    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    tileLayerRef.current = L.tileLayer(TILE_LAYERS[tileStyle].url, {
      attribution: TILE_LAYERS[tileStyle].attribution,
      maxZoom: 19
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L) return;

    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(TILE_LAYERS[tileStyle].url, {
      attribution: TILE_LAYERS[tileStyle].attribution,
      maxZoom: 19
    }).addTo(map);
  }, [tileStyle]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = window.L;
    if (!map || !L || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }
    if (radiusCircleRef.current) {
      map.removeLayer(radiusCircleRef.current);
      radiusCircleRef.current = null;
    }

    if (userLocation) {
      const userIcon = L.divIcon({
        className: 'user-pin',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:#1E2436;border:3px solid #C99A3B;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: userIcon
      })
        .addTo(map)
        .bindTooltip(`Reference: ${userLocation.label}`, { direction: 'top' });

      if (radiusKm > 0) {
        radiusCircleRef.current = L.circle([userLocation.lat, userLocation.lng], {
          radius: radiusKm * 1000,
          color: '#B9573C',
          weight: 1.5,
          fillColor: '#C99A3B',
          fillOpacity: 0.12
        }).addTo(map);
      }
    }

    filteredFestivals.forEach((festival) => {
      const isSelected = activeFestival?.id === festival.id;
      const w = isSelected ? 34 : 26;
      const h = isSelected ? 42 : 34;

      const icon = L.divIcon({
        className: 'festival-pin',
        html: `
          <svg width="${w}" height="${h}" viewBox="0 0 28 36" fill="none" style="filter: drop-shadow(0 4px 8px rgba(29,53,45,0.32));">
            <path d="M14 2C7.92 2 3 6.92 3 13C3 21.2 14 34 14 34C14 34 25 21.2 25 13C25 6.92 20.08 2 14 2Z"
              fill="${isSelected ? '#24382F' : '#A84A32'}"
              stroke="${isSelected ? '#C4923E' : '#FBF8F2'}"
              stroke-width="2.2" />
            <circle cx="14" cy="13" r="4.5" fill="${isSelected ? '#C4923E' : '#FBF8F2'}" />
          </svg>
        `,
        iconSize: [w, h],
        iconAnchor: [w / 2, h - 2]
      });

      const marker = L.marker([festival.location.lat, festival.location.lng], { icon });
      const distLabel =
        festival.distanceKm !== null ? ` · ${festival.distanceKm} km` : '';
      marker.bindTooltip(
        `${festival.name} (${festival.state})${distLabel} [#${festival.geohash}]`,
        {
          direction: 'top',
          offset: [0, -10]
        }
      );

      marker.on('click', () => {
        setActiveFestival(festival);
        map.flyTo([festival.location.lat, festival.location.lng], 7, { duration: 0.7 });
      });

      marker.addTo(markersLayerRef.current);
    });
  }, [filteredFestivals, activeFestival, userLocation, radiusKm]);

  useEffect(() => {
    if (!focusedFestivalId) return;
    const found = festivals.find((f) => f.id === focusedFestivalId);
    if (found) {
      setActiveFestival(found);
      mapInstanceRef.current?.flyTo([found.location.lat, found.location.lng], 7, {
        duration: 0.8
      });
    }
  }, [focusedFestivalId, festivals]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
      if (activeFestival) {
        mapInstanceRef.current?.panTo(
          [activeFestival.location.lat, activeFestival.location.lng],
          { animate: true }
        );
      }
    }, 160);
    return () => window.clearTimeout(timer);
  }, [activeFestival, sidebarSide]);

  const handleLocateMe = () => {
    if (!('geolocation' in navigator)) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your GPS Location'
        };
        setUserLocation(coords);
        if (radiusKm === 0) setRadiusKm(500);
        setIsLocating(false);
        mapInstanceRef.current?.flyTo([coords.lat, coords.lng], 6, { duration: 0.9 });
      },
      () => {
        setIsLocating(false);
        const fallback = {
          lat: REFERENCE_HUBS.jaipur.lat,
          lng: REFERENCE_HUBS.jaipur.lng,
          label: REFERENCE_HUBS.jaipur.name
        };
        setUserLocation(fallback);
        if (radiusKm === 0) setRadiusKm(500);
        mapInstanceRef.current?.flyTo([fallback.lat, fallback.lng], 6, { duration: 0.9 });
      }
    );
  };

  const handleSelectReferenceHub = (hubKey: string) => {
    if (hubKey === 'none') {
      setUserLocation(null);
      setRadiusKm(0);
      mapInstanceRef.current?.flyTo([22.9734, 78.6569], 5, { duration: 0.7 });
      return;
    }
    const hub = REFERENCE_HUBS[hubKey];
    if (hub) {
      setUserLocation({ lat: hub.lat, lng: hub.lng, label: hub.name });
      if (radiusKm === 0) setRadiusKm(500);
      mapInstanceRef.current?.flyTo([hub.lat, hub.lng], 6, { duration: 0.8 });
    }
  };

  return (
    <div className="cl-container">
      {/* Header & Search */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '20px'
        }}
      >
        <div>
          <span
            style={{
              fontSize: '11px',
              letterSpacing: '0.18em',
              color: '#B9573C',
              fontWeight: 600,
              display: 'block',
              marginBottom: '4px'
            }}
          >
            {t('atlas.kicker', 'THE CULTURAL ATLAS · HAVERSINE & GEOHASH INDEX')}
          </span>
          <h1
            className="cl-serif"
            style={{ fontSize: '32px', fontWeight: 600, color: '#1D352D', margin: 0 }}
          >
            {t('atlas.title', 'Interactive Heritage Map')}
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', position: 'relative' }}>
          <div style={{ position: 'relative' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: '#FBF9F4',
                border: '1px solid #DDD3C2',
                borderRadius: '10px',
                padding: '7px 12px',
                width: '260px'
              }}
            >
              <Search size={15} style={{ color: '#7C7467' }} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('atlas.searchPlaceholder', 'Search place, festival, geohash...')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '13px',
                  color: '#1D352D',
                  outline: 'none',
                  width: '100%'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#7C7467',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex'
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {searchQuery.trim().length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '6px',
                  zIndex: 520,
                  backgroundColor: '#FBF8F2',
                  border: '1.5px solid #C2B29B',
                  borderRadius: '12px',
                  boxShadow: '0 14px 30px rgba(29, 53, 45, 0.18)',
                  maxHeight: '280px',
                  overflowY: 'auto'
                }}
              >
                {filteredFestivals.length > 0 ? (
                  filteredFestivals.slice(0, 6).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setActiveFestival(f);
                        setSearchQuery('');
                        mapInstanceRef.current?.flyTo([f.location.lat, f.location.lng], 7, {
                          duration: 0.7
                        });
                      }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '10px 12px',
                        border: 'none',
                        borderBottom: '1px solid #EFE7D8',
                        backgroundColor: 'transparent',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px'
                      }}
                    >
                      <div>
                        <span
                          className="cl-editorial-title"
                          style={{ display: 'block', fontSize: '17px', color: '#1D352D' }}
                        >
                          {tFestivalName(f.name)}
                        </span>
                        <span style={{ fontSize: '12px', color: '#7C7467' }}>
                          {f.location.place}
                        </span>
                      </div>
                      <ArrowRight size={14} style={{ color: '#A84A32', flexShrink: 0 }} />
                    </button>
                  ))
                ) : (
                  <div style={{ padding: '12px', fontSize: '12.5px', color: '#7C7467' }}>
                    No matching locations found.
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="cl-btn-primary"
            style={{ padding: '8px 15px', fontSize: '12.5px', borderRadius: '10px' }}
          >
            <Crosshair size={15} />
            <span>{isLocating ? 'Locating...' : t('atlas.nearMe', 'Near Me')}</span>
          </button>
        </div>
      </div>

      {/* Control Bar: Regions + Reference City + Haversine Radius */}
      <div
        style={{
          backgroundColor: '#EDE5D6',
          border: '1px solid #DDD3C2',
          borderRadius: '14px',
          padding: '12px 16px',
          marginBottom: '22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {regions.map((region) => {
            const active = selectedRegion === region;
            return (
              <button
                key={region}
                onClick={() => setSelectedRegion(region)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: 'none',
                  backgroundColor: active ? '#1D352D' : '#FBF9F4',
                  color: active ? '#F7F2E8' : '#4E4940'
                }}
              >
                {tRegion(region)}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
          <span style={{ color: '#4E4940', display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
            <Radar size={15} style={{ color: '#B9573C' }} />
            {t('atlas.haversineOrigin', 'Haversine Origin:')}
          </span>
          <select
            value={
              userLocation
                ? Object.entries(REFERENCE_HUBS).find(
                    ([, h]) => h.name === userLocation.label
                  )?.[0] || 'custom'
                : 'none'
            }
            onChange={(e) => handleSelectReferenceHub(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: '8px',
              border: '1px solid #DDD3C2',
              backgroundColor: '#FBF9F4',
              fontSize: '12px',
              color: '#1D352D'
            }}
          >
            <option value="none">{t('atlas.allIndia', 'All India (No Center)')}</option>
            {Object.entries(REFERENCE_HUBS).map(([key, hub]) => (
              <option key={key} value={key}>
                {hub.name}
              </option>
            ))}
            {userLocation &&
              !Object.values(REFERENCE_HUBS).some((h) => h.name === userLocation.label) && (
                <option value="custom">{userLocation.label}</option>
              )}
          </select>

          {userLocation && (
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid #B9573C',
                backgroundColor: '#FBF9F4',
                fontSize: '12px',
                color: '#B9573C',
                fontWeight: 600
              }}
            >
              <option value={0}>Radius: Any Distance</option>
              <option value={250}>Within 250 km</option>
              <option value={500}>Within 500 km</option>
              <option value={800}>Within 800 km</option>
            </select>
          )}
        </div>
      </div>

      {/* Full-Width Map when idle -> Minimized Map + Focused Side Panel when a festival pin is clicked */}
      <div
        className={
          activeFestival
            ? `cl-atlas-focus-workspace ${sidebarSide === 'left' ? 'sidebar-left' : ''}`
            : ''
        }
      >
        <div
          className={`cl-atlas-full-stage cl-atlas-map-panel ${TILE_LAYERS[tileStyle].className || ''}`}
        >
          <div
            style={{
              backgroundColor: '#24382F',
              color: '#FBF8F2',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              fontSize: '11px',
              borderBottom: '1px solid rgba(196, 146, 62, 0.3)'
            }}
          >
            <span className="cl-mono" style={{ color: '#D5A64B', fontWeight: 700 }}>
              {activeFestival
                ? `${t('atlas.focused', 'FOCUSED')}: ${tFestivalName(activeFestival.name).toUpperCase()} (${filteredFestivals.length} ${t('atlas.pinsActive', 'PINS')})`
                : `${t('atlas.styleHeritage', 'HERITAGE ATLAS').toUpperCase()} · ${filteredFestivals.length} ${t('atlas.pinsActive', 'PINS')}`}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
              {(
                ['heritage-atlas', 'parchment-minimal', 'terrain-relief', 'satellite'] as MapTileStyle[]
              ).map((style) => {
                const styleLabel =
                  style === 'heritage-atlas'
                    ? t('atlas.styleHeritage', 'Heritage Atlas')
                    : style === 'parchment-minimal'
                    ? t('atlas.styleParchment', 'Parchment')
                    : style === 'terrain-relief'
                    ? t('atlas.styleTerrain', 'Terrain')
                    : t('atlas.styleSatellite', 'Satellite');
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setTileStyle(style)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      backgroundColor: tileStyle === style ? '#A84A32' : 'transparent',
                      color: tileStyle === style ? '#FBF8F2' : '#E3E8DD'
                    }}
                  >
                    {styleLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={mapContainerRef}
            style={{
              width: '100%',
              flex: 1,
              minHeight: '550px',
              borderRadius: '0 0 10px 10px',
              overflow: 'hidden',
              zIndex: 10
            }}
          />
        </div>

        {/* Focused Side Tab (Left or Right Dockable) Paired with Minimized Map */}
        {activeFestival && (() => {
          const { stars, rating } = getFestivalRating(activeFestival);
          const geohash = encodeGeohash(activeFestival.location.lat, activeFestival.location.lng, 6);
          const activeDistKm = userLocation
            ? calculateHaversineKm(
                userLocation.lat,
                userLocation.lng,
                activeFestival.location.lat,
                activeFestival.location.lng
              )
            : null;
          const activeGeofence = checkGeofenceStatus(activeDistKm);
          const phrase = activeFestival.culturalContext.regionalPhrases[0];
          const nearbySites = festivals
            .filter((f) => f.id !== activeFestival.id)
            .map((f) => ({
              festival: f,
              distKm: calculateHaversineKm(
                activeFestival.location.lat,
                activeFestival.location.lng,
                f.location.lat,
                f.location.lng
              )
            }))
            .sort((a, b) => a.distKm - b.distKm)
            .slice(0, 3);

          return (
            <aside className="cl-atlas-side-card" aria-label={`${activeFestival.name} location sidebar`}>
              <div style={{ position: 'relative', height: '190px', overflow: 'hidden' }}>
                <img
                  src={activeFestival.imageUrl}
                  alt={activeFestival.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(24, 36, 30, 0.72), transparent 55%)'
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '12px',
                    left: '12px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(251, 248, 242, 0.94)',
                    color: '#24382F',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    border: '1px solid #C2B29B'
                  }}
                >
                  {tRegion(activeFestival.region)} · {tState(activeFestival.state)}
                </span>

                <div
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSidebarSide((prev) => (prev === 'right' ? 'left' : 'right'))}
                    title={sidebarSide === 'right' ? 'Move sidebar to Left' : 'Move sidebar to Right'}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '999px',
                      border: '1px solid #C2B29B',
                      backgroundColor: 'rgba(251, 248, 242, 0.95)',
                      color: '#24382F',
                      fontSize: '11px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    {sidebarSide === 'right' ? <PanelLeft size={13} /> : <PanelRight size={13} />}
                    <span>
                      {sidebarSide === 'right'
                        ? t('atlas.dockLeft', 'Dock Left')
                        : t('atlas.dockRight', 'Dock Right')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveFestival(null)}
                    aria-label="Close location sidebar"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '999px',
                      border: '1px solid #C2B29B',
                      backgroundColor: 'rgba(251, 248, 242, 0.95)',
                      color: '#1D352D',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>

                <span
                  className="cl-mono"
                  style={{
                    position: 'absolute',
                    bottom: '10px',
                    left: '12px',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(36, 56, 47, 0.9)',
                    color: '#FBF8F2',
                    fontSize: '10.5px',
                    fontWeight: 700
                  }}
                >
                  #{geohash} · {activeFestival.aiConfidence}% {t('atlas.verified', 'Verified')}
                </span>
              </div>

              <div style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#EFE7D8',
                      color: '#A84A32',
                      fontSize: '11.5px',
                      fontWeight: 700
                    }}
                  >
                    {tCategory(activeFestival.category)}
                  </span>
                  <StarRating stars={stars} rating={rating} />
                </div>

                <h3
                  className="cl-editorial-title"
                  style={{
                    fontSize: '32px',
                    color: '#1D352D',
                    margin: '0 0 8px 0'
                  }}
                >
                  {tFestivalName(activeFestival.name)}
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px', fontSize: '13.5px', color: '#5C5044' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={14} style={{ color: '#B9573C', flexShrink: 0 }} />
                    <span>
                      {activeFestival.location.place}
                      {activeDistKm !== null && (
                        <strong style={{ color: '#A84A32' }}> · {activeDistKm} km away</strong>
                      )}
                    </span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Calendar size={14} style={{ color: '#C99A3B', flexShrink: 0 }} />
                    <span>{activeFestival.dates}</span>
                  </span>
                </div>

                {activeGeofence.insideGeofence && (
                  <div
                    style={{
                      marginBottom: '12px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#24382F',
                      color: '#FBF8F2',
                      fontSize: '11.5px',
                      fontWeight: 600
                    }}
                  >
                    {activeGeofence.zoneLabel}
                  </div>
                )}

                {phrase && (
                  <p
                    className="cl-hand-caveat"
                    style={{
                      fontSize: '21px',
                      color: '#7A3E2C',
                      borderLeft: '2.5px solid #A84A32',
                      paddingLeft: '10px',
                      margin: '0 0 12px 0'
                    }}
                  >
                    “{phrase.phrase}” — {phrase.translation}
                  </p>
                )}

                <p style={{ fontSize: '14.5px', color: '#4E4940', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  {activeFestival.description}
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                    paddingBottom: '16px',
                    borderBottom: '1px dashed #D8CBB8'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => speakNarrative(activeFestival)}
                    className="cl-btn-secondary"
                    style={{ padding: '7px 12px', fontSize: '12.5px' }}
                  >
                    {speakingFestivalId === activeFestival.id ? (
                      <>
                        <VolumeX size={14} />
                        <span>{t('atlas.stop', 'Stop')}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 size={14} style={{ color: '#B9573C' }} />
                        <span>{t('atlas.listen', 'Listen')}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeFestival.location.lat},${activeFestival.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cl-btn-secondary"
                    style={{ padding: '7px 12px', fontSize: '12.5px', textDecoration: 'none' }}
                  >
                    <NavigationIcon size={13} style={{ color: '#B9573C' }} />
                    <span>{t('atlas.directions', 'Directions')}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onSelectFestival(activeFestival)}
                    className="cl-btn-primary"
                    style={{ padding: '8px 14px', fontSize: '12.5px', marginLeft: 'auto' }}
                  >
                    <span>{t('atlas.openStory', 'Open Story')}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                {/* Nearby Cultural Places */}
                <div style={{ paddingTop: '14px' }}>
                  <span
                    className="cl-mono"
                    style={{
                      display: 'block',
                      fontSize: '10.5px',
                      letterSpacing: '0.12em',
                      color: '#7C7467',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      marginBottom: '8px'
                    }}
                  >
                    {t('atlas.nearbySites', 'Nearby Cultural Sites')}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {nearbySites.map(({ festival: near, distKm }) => (
                      <button
                        key={near.id}
                        type="button"
                        onClick={() => {
                          setActiveFestival(near);
                          mapInstanceRef.current?.flyTo([near.location.lat, near.location.lng], 7, {
                            duration: 0.7
                          });
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '9px 11px',
                          borderRadius: '10px',
                          border: '1px solid #DFD5C5',
                          backgroundColor: '#F6F1E7',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <span
                            className="cl-editorial-title"
                            style={{ display: 'block', fontSize: '16px', color: '#1D352D' }}
                          >
                            {near.name}
                          </span>
                          <span style={{ fontSize: '11.5px', color: '#7C7467' }}>
                            {near.location.place}
                          </span>
                        </div>
                        <span
                          className="cl-mono"
                          style={{ fontSize: '11px', fontWeight: 700, color: '#A84A32', flexShrink: 0 }}
                        >
                          {distKm} km
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          );
        })()}
      </div>
    </div>
  );
}
