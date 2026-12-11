import { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  MapPin,
  Calendar,
  Star,
  X,
  Compass,
  Route,
  Sparkles
} from 'lucide-react';
import { Festival } from '../types';
import {
  expandSemanticQuery,
  getPersonalizedRecommendations
} from '../utils/algorithms';
import { useCulturalSearch } from '../hooks/useCulturalSearch';

interface DiscoveryEngineProps {
  festivals: Festival[];
  onSelectFestival: (festival: Festival) => void;
  onLocateOnMap?: (festival: Festival) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (festivalId: string) => void;
}

const QUICK_TAGS = [
  'Tribal dance festivals in Rajasthan',
  'Harvest Festival',
  'Northeast',
  'Sacred Grove',
  'Mountain Monastery',
  'Classical Dance',
  'Desert'
];

export function DiscoveryEngine({
  festivals,
  onSelectFestival,
  onLocateOnMap,
  bookmarkedIds,
  onToggleBookmark
}: DiscoveryEngineProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [minConfidence, setMinConfidence] = useState(0);
  const [sortBy, setSortBy] = useState<'relevance' | 'confidence' | 'name' | 'state'>('relevance');
  const [showFilters, setShowFilters] = useState(false);

  const filters = useMemo(() => {
    const regions = Array.from(new Set(festivals.map((f) => f.region))).sort();
    const states = Array.from(new Set(festivals.map((f) => f.state))).sort();
    const categories = Array.from(new Set(festivals.map((f) => f.category))).sort();
    return { regions, states, categories };
  }, [festivals]);

  const queryExpansion = useMemo(() => {
    if (!searchQuery.trim()) return { coreTokens: [], expandedTokens: [] };
    return expandSemanticQuery(searchQuery);
  }, [searchQuery]);

  const preFilteredFestivals = useMemo(() => {
    return festivals.filter((festival) => {
      if (selectedRegion && festival.region !== selectedRegion) return false;
      if (selectedState && festival.state !== selectedState) return false;
      if (selectedCategory && festival.category !== selectedCategory) return false;
      if (verifiedOnly && !festival.verified) return false;
      if (minConfidence > 0 && festival.aiConfidence < minConfidence) return false;
      return true;
    });
  }, [festivals, selectedRegion, selectedState, selectedCategory, verifiedOnly, minConfidence]);

  const { results: hybridRanked, retrievalMode, isSearchingSemantic } = useCulturalSearch({
    festivals: preFilteredFestivals,
    query: searchQuery,
    region: selectedRegion,
    category: selectedCategory
  });

  const rankedResults = useMemo(() => {
    return [...hybridRanked].sort((a, b) => {
      if (sortBy === 'relevance') {
        return retrievalMode === 'hybrid_rrf'
          ? b.hybridRrfScore - a.hybridRrfScore
          : b.multiCriteriaScore - a.multiCriteriaScore;
      }
      if (sortBy === 'confidence') return b.festival.aiConfidence - a.festival.aiConfidence;
      if (sortBy === 'state') return a.festival.state.localeCompare(b.festival.state);
      return a.festival.name.localeCompare(b.festival.name);
    });
  }, [hybridRanked, retrievalMode, sortBy]);

  const recommendations = useMemo(() => {
    return getPersonalizedRecommendations(festivals, bookmarkedIds, 3);
  }, [festivals, bookmarkedIds]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedRegion('');
    setSelectedState('');
    setSelectedCategory('');
    setVerifiedOnly(false);
    setMinConfidence(0);
  };

  const activeFilterCount = [
    searchQuery,
    selectedRegion,
    selectedState,
    selectedCategory,
    verifiedOnly,
    minConfidence > 0
  ].filter(Boolean).length;

  return (
    <div style={{ padding: '28px 0 64px' }}>
      <div className="cl-container">
        {/* Editorial Header */}
        <div style={{ marginBottom: '24px' }}>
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
            CULTURAL ARCHIVE · BM25 &amp; SEMANTIC SEARCH
          </span>
          <h1
            className="cl-serif"
            style={{
              fontSize: '42px',
              fontWeight: 400,
              color: '#1D352D',
              margin: '0 0 6px 0'
            }}
          >
            Discover Living Traditions
          </h1>
          <p style={{ fontSize: '16.5px', color: '#564E43', margin: 0 }}>
            Search across {festivals.length} verified festivals, indigenous rituals, and regional lexicons with cultural synonym expansion
          </p>
        </div>

        {/* Search & Multi-Criteria Ranking Box */}
        <div
          style={{
            backgroundColor: '#EDE5D6',
            border: '1px solid #DFD5C5',
            borderRadius: '18px',
            padding: '20px',
            marginBottom: '24px'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <div
              style={{
                flex: '1 1 320px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: '#FBF9F4',
                border: '1px solid #DFD5C5',
                borderRadius: '12px',
                padding: '0 14px',
                height: '46px'
              }}
            >
              <Search size={18} style={{ color: '#B9573C', flexShrink: 0 }} />
              <input
                type="text"
                placeholder='Try "tribal dance festivals in Rajasthan" or "indigenous harvest"...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  width: '100%',
                  fontSize: '14px',
                  color: '#1D352D'
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#7C7467',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                style={{
                  height: '46px',
                  padding: '0 14px',
                  borderRadius: '12px',
                  border: '1px solid #DFD5C5',
                  backgroundColor: '#FBF9F4',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#1D352D',
                  outline: 'none'
                }}
              >
                <option value="relevance">
                  {retrievalMode === 'hybrid_rrf'
                    ? 'Sort: Hybrid Semantic + BM25 Rank'
                    : isSearchingSemantic
                    ? 'Sort: Searching Vector + BM25...'
                    : 'Sort: Multi-Criteria BM25 Rank'}
                </option>
                <option value="confidence">Sort: AI Confidence</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="state">Sort: State</option>
              </select>

              <button
                onClick={() => setShowFilters(!showFilters)}
                style={{
                  height: '46px',
                  padding: '0 16px',
                  borderRadius: '12px',
                  border: showFilters ? '1px solid #1D352D' : '1px solid #DFD5C5',
                  backgroundColor: showFilters ? '#1D352D' : '#FBF9F4',
                  color: showFilters ? '#F7F2E8' : '#1D352D',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <Filter size={15} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: '999px',
                      backgroundColor: '#B9573C',
                      color: '#F7F2E8',
                      fontSize: '10px',
                      fontWeight: 700
                    }}
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Semantic Synonym Expansion Strip */}
          {searchQuery.trim() && queryExpansion.expandedTokens.length > 0 && (
            <div
              style={{
                marginTop: '12px',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: '#FBF9F4',
                border: '1px solid #C99A3B',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px'
              }}
            >
              <span style={{ fontWeight: 700, color: '#B9573C' }}>
                Semantic Synonym Expansion:
              </span>
              {queryExpansion.expandedTokens.slice(0, 8).map((syn) => (
                <span
                  key={syn}
                  style={{
                    padding: '2px 9px',
                    borderRadius: '999px',
                    backgroundColor: '#EDE5D6',
                    color: '#1D352D',
                    fontSize: '11px',
                    fontWeight: 600
                  }}
                >
                  +{syn}
                </span>
              ))}
            </div>
          )}

          {/* Quick Semantic Query Tags */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px',
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid #DFD5C5'
            }}
          >
            <span style={{ fontSize: '12px', color: '#7C7467', fontWeight: 600 }}>
              Explore semantic queries:
            </span>
            {QUICK_TAGS.map((tag) => {
              const active = searchQuery.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  onClick={() =>
                    setSearchQuery((prev) => (prev.toLowerCase() === tag.toLowerCase() ? '' : tag))
                  }
                  className={`cl-chip ${active ? 'active' : ''}`}
                  style={{ padding: '5px 12px', fontSize: '11px' }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {showFilters && (
          <div
            style={{
              backgroundColor: '#FBF9F4',
              border: '1px solid #DFD5C5',
              borderRadius: '18px',
              padding: '20px',
              marginBottom: '24px'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px'
              }}
            >
              <h3 className="cl-serif" style={{ fontSize: '18px', fontWeight: 700, color: '#1D352D', margin: 0 }}>
                Atlas Facet Filters
              </h3>
              <button
                onClick={clearFilters}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#B9573C',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <X size={14} />
                Clear All
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px'
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}>
                  Region
                </label>
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#F7F2E8',
                    fontSize: '12px',
                    color: '#1D352D'
                  }}
                >
                  <option value="">All Regions ({filters.regions.length})</option>
                  {filters.regions.map((region) => (
                    <option key={region} value={region}>
                      {region} India
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}>
                  State / UT
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#F7F2E8',
                    fontSize: '12px',
                    color: '#1D352D'
                  }}
                >
                  <option value="">All States ({filters.states.length})</option>
                  {filters.states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}>
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #DFD5C5',
                    backgroundColor: '#F7F2E8',
                    fontSize: '12px',
                    color: '#1D352D'
                  }}
                >
                  <option value="">All Categories ({filters.categories.length})</option>
                  {filters.categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1D352D', marginBottom: '6px' }}>
                  Min Confidence: <strong style={{ color: '#B9573C' }}>{minConfidence}%</strong>
                </label>
                <input
                  type="range"
                  min="0"
                  max="95"
                  step="5"
                  value={minConfidence}
                  onChange={(e) => setMinConfidence(parseInt(e.target.value, 10))}
                  style={{ width: '100%', accentColor: '#B9573C', marginTop: '6px' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Personalized Content-Based Recommendations Strip */}
        {!searchQuery.trim() && recommendations.length > 0 && (
          <div
            style={{
              backgroundColor: '#EDE5D6',
              border: '1px solid #DFD5C5',
              borderRadius: '18px',
              padding: '16px 20px',
              marginBottom: '24px'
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
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: '#1D352D',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Sparkles size={14} style={{ color: '#B9573C' }} />
                Curated for Your Cultural Route (Content-Based Recommendation)
              </span>
              <span style={{ fontSize: '11px', color: '#7C7467' }}>
                Matched from {bookmarkedIds.length} saved traditions
              </span>
            </div>

            <div className="cl-grid-3" style={{ gap: '12px' }}>
              {recommendations.map(({ festival, matchReason, matchScore }) => (
                <div
                  key={festival.id}
                  onClick={() => onSelectFestival(festival)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: '#FBF9F4',
                    border: '1px solid #DFD5C5',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <h4
                      className="cl-serif"
                      style={{
                        fontSize: '16px',
                        fontWeight: 700,
                        color: '#1D352D',
                        margin: '0 0 2px 0'
                      }}
                    >
                      {festival.name}
                    </h4>
                    <p style={{ fontSize: '11px', color: '#7C7467', margin: 0 }}>{matchReason}</p>
                  </div>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '999px',
                      backgroundColor: '#DFE6D8',
                      color: '#1D352D',
                      fontSize: '11px',
                      fontWeight: 700,
                      flexShrink: 0
                    }}
                  >
                    {matchScore}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results Count */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#564E43' }}>
            Showing {rankedResults.length} of {festivals.length} Cultural Stories
          </span>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#B9573C',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Reset {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
            </button>
          )}
        </div>

        {/* Results Grid */}
        <div className="cl-grid-3">
          {rankedResults.map(({ festival, multiCriteriaScore, semanticMatches }) => {
            const isBookmarked = bookmarkedIds.includes(festival.id);
            const phrase = festival.culturalContext.regionalPhrases[0];
            return (
              <article
                key={festival.id}
                onClick={() => onSelectFestival(festival)}
                className="cl-story-card"
              >
                <div className="cl-story-img-wrap">
                  <img
                    src={festival.imageUrl}
                    alt={festival.name}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = '1';
                        img.src =
                          'https://images.unsplash.com/photo-1590906424086-3dbc808fd54b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080';
                      }
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      display: 'flex',
                      gap: '6px'
                    }}
                  >
                    {searchQuery.trim() && (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '8px',
                          backgroundColor: '#B9573C',
                          color: '#F7F2E8',
                          fontSize: '11px',
                          fontWeight: 700
                        }}
                      >
                        Rank {multiCriteriaScore}
                      </span>
                    )}
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(247, 242, 232, 0.94)',
                        color: '#1D352D',
                        fontSize: '11px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Star size={11} style={{ fill: '#C99A3B', color: '#C99A3B' }} />
                      {festival.aiConfidence}%
                    </span>
                  </div>
                  <div style={{ position: 'absolute', bottom: '12px', left: '12px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(30, 36, 54, 0.9)',
                        color: '#F7F2E8',
                        fontSize: '11px',
                        fontWeight: 600
                      }}
                    >
                      {festival.region} · {festival.state}
                    </span>
                  </div>
                </div>

                <div className="cl-story-body">
                  {phrase && (
                    <p
                      className="cl-hand-caveat"
                      style={{
                        fontSize: '19px',
                        color: '#B9573C',
                        margin: '0 0 6px 0'
                      }}
                    >
                      “{phrase.phrase}” — {phrase.translation}
                    </p>
                  )}

                  <h3
                    className="cl-serif"
                    style={{
                      fontSize: '25px',
                      fontWeight: 400,
                      color: '#1D352D',
                      margin: '0 0 8px 0'
                    }}
                  >
                    {festival.name}
                  </h3>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '14px',
                      color: '#7C7467',
                      marginBottom: '4px'
                    }}
                  >
                    <MapPin size={14} style={{ color: '#B9573C', flexShrink: 0 }} />
                    <span>{festival.location.place}</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '14px',
                      color: '#7C7467',
                      marginBottom: '10px'
                    }}
                  >
                    <Calendar size={14} style={{ color: '#C99A3B', flexShrink: 0 }} />
                    <span>{festival.dates}</span>
                  </div>

                  <p
                    style={{
                      fontSize: '15.5px',
                      color: '#564E43',
                      lineHeight: 1.6,
                      margin: '0 0 12px 0',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}
                  >
                    {festival.description}
                  </p>

                  {searchQuery.trim() && semanticMatches.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '4px',
                        marginBottom: '12px'
                      }}
                    >
                      <span style={{ fontSize: '10px', color: '#7C7467' }}>Semantic match:</span>
                      {semanticMatches.map((m) => (
                        <span
                          key={m}
                          style={{
                            fontSize: '10px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#EDE5D6',
                            color: '#1D352D',
                            fontWeight: 600
                          }}
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className="cl-story-footer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: '6px',
                        backgroundColor: '#EDE5D6',
                        color: '#1D352D',
                        fontSize: '11px',
                        fontWeight: 600
                      }}
                    >
                      {festival.category}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {onLocateOnMap && (
                        <button
                          onClick={() => onLocateOnMap(festival)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: '8px',
                            border: '1px solid #DFD5C5',
                            backgroundColor: '#F7F2E8',
                            color: '#1D352D',
                            fontSize: '11px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          <Compass size={12} style={{ color: '#B9573C' }} />
                          Map
                        </button>
                      )}
                      <button
                        onClick={() => onToggleBookmark(festival.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '8px',
                          border: isBookmarked ? '1px solid #1D352D' : '1px solid #DFD5C5',
                          backgroundColor: isBookmarked ? '#1D352D' : '#F7F2E8',
                          color: isBookmarked ? '#F7F2E8' : '#564E43',
                          fontSize: '11px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          cursor: 'pointer'
                        }}
                      >
                        <Route size={12} />
                        {isBookmarked ? 'Saved' : '+ Route'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
