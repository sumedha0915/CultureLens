import { useEffect, useRef, useState, useMemo } from 'react';
import {
  MapPin,
  Calendar,
  Volume2,
  VolumeX,
  Navigation as NavigationIcon,
  Search,
  Crosshair,
  Radar
} from 'lucide-react';
import { Festival } from '../types';
import { getFestivalRating } from '../data/mockData';
import {
  calculateHaversineKm,
  encodeGeohash,
  checkGeofenceStatus,
  REFERENCE_HUBS
} from '../utils/algorithms';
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

type MapTileStyle = 'google-terrain' | 'google-roadmap' | 'google-hybrid';

const TILE_LAYERS: Record<
  MapTileStyle,
  { name: string; url: string; attribution: string }
> = {
  'google-terrain': {
    name: 'Atlas Map',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  },
  'google-roadmap': {
    name: 'Topographic',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri'
  },
  'google-hybrid': {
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

  const [selectedRegion, setSelectedRegion] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('google-terrain');
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
    label: string;
  } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(0);
  const [isLocating, setIsLocating] = useState(false);
  const [speakingFestivalId, setSpeakingFestivalId] = useState<string | null>(null);
  const [activeFestival, setActiveFestival] = useState<Festival | null>(null);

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
          return (
            f.name.toLowerCase().includes(q) ||
            f.state.toLowerCase().includes(q) ||
            f.location.place.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q) ||
            f.geohash.includes(q)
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

    L.control.zoom({ position: 'bottomright' }).addTo(map);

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
      const size = isSelected ? 34 : 26;

      const icon = L.divIcon({
        className: 'festival-pin',
        html: `
          <div style="
            width:${size}px;
            height:${size}px;
            border-radius:9999px;
            background:${isSelected ? '#1D352D' : '#B9573C'};
            border:2.5px solid ${isSelected ? '#C99A3B' : '#F7F2E8'};
            box-shadow:0 3px 10px rgba(29,53,45,0.3);
            display:flex;
            align-items:center;
            justify-content:center;
            color:#F7F2E8;
            font-size:10px;
          ">●</div>
        `,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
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
            THE CULTURAL ATLAS · HAVERSINE &amp; GEOHASH INDEX
          </span>
          <h1
            className="cl-serif"
            style={{ fontSize: '32px', fontWeight: 600, color: '#1D352D', margin: 0 }}
          >
            Interactive Heritage Map
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#FBF9F4',
              border: '1px solid #DDD3C2',
              borderRadius: '10px',
              padding: '7px 12px',
              width: '240px'
            }}
          >
            <Search size={15} style={{ color: '#7C7467' }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search festival, state, geohash..."
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: '12.5px',
                color: '#1D352D',
                outline: 'none',
                width: '100%'
              }}
            />
          </div>

          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="cl-btn-primary"
            style={{ padding: '8px 15px', fontSize: '12.5px', borderRadius: '10px' }}
          >
            <Crosshair size={15} />
            <span>{isLocating ? 'Locating...' : 'Near Me'}</span>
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
                {region}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', fontSize: '12px' }}>
          <span style={{ color: '#4E4940', display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 500 }}>
            <Radar size={15} style={{ color: '#B9573C' }} />
            Haversine Origin:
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
            <option value="none">All India (No Center)</option>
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

      {/* Zero-Overlap Split Workspace: Left Scrollable List + Right Interactive Map */}
      <div className="cl-atlas-split">
        {/* Left List */}
        <div className="cl-atlas-list">
          <div className="cl-atlas-list-scroll">
          {filteredFestivals.map((festival) => {
            const isSelected = activeFestival?.id === festival.id;
            const { stars, rating } = getFestivalRating(festival);
            return (
              <div
                key={festival.id}
                onClick={() => {
                  setActiveFestival(festival);
                  mapInstanceRef.current?.flyTo(
                    [festival.location.lat, festival.location.lng],
                    7,
                    { duration: 0.7 }
                  );
                }}
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? '#DFE6D8' : '#FBF9F4',
                  border: isSelected ? '1.5px solid #1D352D' : '1px solid #DDD3C2',
                  transition: 'all 150ms ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h3 className="cl-serif" style={{ fontSize: '18px', fontWeight: 600, color: '#1D352D', margin: 0 }}>
                        {festival.name}
                      </h3>
                      <span className="cl-mono" style={{ fontSize: '10px', color: '#7C7467' }}>
                        #{festival.geohash}
                      </span>
                    </div>
                    <p style={{ fontSize: '12px', color: '#7C7467', margin: '3px 0 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={13} style={{ color: '#B9573C' }} />
                      <span>{festival.location.place}</span>
                      {festival.distanceKm !== null && (
                        <span style={{ color: '#B9573C', fontWeight: 600 }}>
                          · {festival.distanceKm} km
                        </span>
                      )}
                    </p>
                  </div>
                  <StarRating stars={stars} rating={rating} />
                </div>

                {festival.geofence.insideGeofence && (
                  <div
                    style={{
                      margin: '8px 0',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      backgroundColor: '#1D352D',
                      color: '#F7F2E8',
                      fontSize: '11px',
                      fontWeight: 500
                    }}
                  >
                    {festival.geofence.zoneLabel}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#7C7467', marginBottom: '8px' }}>
                  <Calendar size={13} style={{ color: '#C99A3B' }} />
                  <span>{festival.dates}</span>
                </div>

                <p style={{ fontSize: '12.5px', color: '#4E4940', lineHeight: 1.5, margin: '0 0 12px 0' }}>
                  {festival.description}
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '10px',
                    borderTop: '1px solid #DDD3C2'
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      backgroundColor: '#EDE5D6',
                      color: '#1D352D',
                      fontWeight: 500
                    }}
                  >
                    {festival.category}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <button
                      onClick={() => speakNarrative(festival)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#B9573C',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: 0
                      }}
                    >
                      {speakingFestivalId === festival.id ? (
                        <>
                          <VolumeX size={14} /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 size={14} /> Listen
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => onSelectFestival(festival)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#1D352D',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      Open Story →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>

        {/* Right Map Box */}
        <div className="cl-atlas-map-box">
          <div
            style={{
              backgroundColor: '#1E2436',
              color: '#F7F2E8',
              padding: '10px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              borderBottom: '1px solid rgba(201,154,59,0.25)'
            }}
          >
            <span className="cl-mono" style={{ color: '#C99A3B' }}>
              ATLAS PROJECTION · WGS84 · {filteredFestivals.length} PINS ACTIVE
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {(['google-terrain', 'google-roadmap', 'google-hybrid'] as MapTileStyle[]).map(
                (style) => (
                  <button
                    key={style}
                    onClick={() => setTileStyle(style)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '11px',
                      backgroundColor: tileStyle === style ? '#B9573C' : 'transparent',
                      color: tileStyle === style ? '#F7F2E8' : '#EDE5D6'
                    }}
                  >
                    {TILE_LAYERS[style].name}
                  </button>
                )
              )}
            </div>
          </div>

          <div
            ref={mapContainerRef}
            style={{
              width: '100%',
              flex: 1,
              minHeight: '540px',
              borderRadius: '0 0 10px 10px',
              overflow: 'hidden',
              zIndex: 10
            }}
          />

          {activeFestival && (
            <div
              style={{
                position: 'absolute',
                bottom: '14px',
                left: '14px',
                right: '54px',
                zIndex: 400,
                backgroundColor: 'rgba(251, 249, 244, 0.96)',
                backdropFilter: 'blur(8px)',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '1px solid #DDD3C2',
                boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h4 className="cl-serif" style={{ fontSize: '16px', fontWeight: 600, color: '#1D352D', margin: 0 }}>
                    {activeFestival.name}
                  </h4>
                  <span
                    className="cl-mono"
                    style={{
                      fontSize: '10px',
                      backgroundColor: '#EDE5D6',
                      color: '#1D352D',
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}
                  >
                    #{encodeGeohash(activeFestival.location.lat, activeFestival.location.lng, 6)}
                  </span>
                </div>
                <p style={{ fontSize: '12px', color: '#7C7467', margin: '2px 0 0 0' }}>
                  {activeFestival.location.place} · {activeFestival.dates}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activeFestival.location.lat},${activeFestival.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '6px 11px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    border: '1px solid #DDD3C2',
                    color: '#1D352D',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: '#F7F2E8'
                  }}
                >
                  <NavigationIcon size={12} style={{ color: '#B9573C' }} />
                  <span>Directions</span>
                </a>
                <button
                  onClick={() => onSelectFestival(activeFestival)}
                  className="cl-btn-primary"
                  style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '8px' }}
                >
                  Story
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
