# CultureLens Discovery Engine 🔍

## Overview
The Discovery Engine is a sophisticated search and filtering system that transforms CultureLens from a static festival list into a powerful, database-backed exploration tool.

## Architecture

### Three-Tier System
```
Frontend (React) → Server (Hono/Deno) → Database (Supabase KV Store)
```

### Components

#### 1. Backend API (`/supabase/functions/server/discovery.tsx`)
- **POST `/discovery/seed`** - Initialize database with festival data
- **POST `/discovery/reset`** - Clear all festival data
- **GET `/discovery/search`** - Search with filters (query, region, state, category, confidence, verified)
- **GET `/discovery/filters`** - Get available filter options
- **GET `/discovery/festival/:id`** - Get single festival by ID
- **GET `/discovery/nearby`** - Proximity search using Haversine formula

#### 2. Frontend UI (`/components/DiscoveryEngine.tsx`)
- Advanced search bar with debouncing
- Multi-dimensional filters:
  - **Text Search**: Festival name, description, location, cultural context
  - **Region Filter**: Northeast, South, North, West, East
  - **State Filter**: Assam, Kerala, Gujarat, Ladakh, etc.
  - **Category Filter**: Harvest Festival, Cultural Heritage, Ritual Performance, etc.
  - **AI Confidence Score**: Slider from 0-100%
  - **Verification Status**: Toggle for verified-only results
- Real-time results with loading states
- Responsive card grid layout
- Integration with festival details modal

#### 3. Navigation Integration
- New "Search" button in main navigation
- Prominent CTA on homepage
- Seamless switching between views

## Key Features

### 🔍 Full-Text Search
Searches across multiple fields:
- Festival name
- Description
- State/location
- Folk stories
- Historical importance
- Cultural context

### 📍 Geospatial Search
- Proximity-based discovery using Haversine formula
- Find festivals within X km radius
- Distance calculation in the backend

### 🎯 Advanced Filtering
- Multiple simultaneous filters
- Real-time filter application with debouncing
- Active filter count indicator
- One-click filter reset

### 💾 Database Architecture
Uses Supabase KV Store with optimized indexing:
- **Main storage**: `festivals:all` - All festival data
- **ID index**: `festival:{id}` - Individual festival lookup
- **Region index**: `festivals:region:{region}` - Festivals by region
- **State index**: `festivals:state:{state}` - Festivals by state
- **Category index**: `festivals:category:{category}` - Festivals by category

### ⚡ Performance Optimizations
- Debounced search (300ms delay)
- Client-side filtering for instant results
- Indexed database lookups
- Efficient text matching algorithms

## Usage Flow

1. **Initial Load**: 
   - App calls `/discovery/seed` to populate database
   - Loads filter options from `/discovery/filters`
   - Displays all festivals

2. **User Searches**:
   - Types in search bar → debounced API call to `/discovery/search`
   - Selects filters → immediate re-query with filter params
   - Results update in real-time

3. **Festival Selection**:
   - Clicks festival card → Opens detailed modal
   - Modal shows full cultural context, etiquette, phrases

## Data Schema

```typescript
interface Festival {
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
  culturalContext: {
    folkStory: string;
    historicalImportance: string;
    ritualSignificance: string;
    etiquette: string[];
    regionalPhrases: Array<{
      phrase: string;
      translation: string;
      pronunciation: string;
    }>;
  };
  audioGuideUrl: string;
}
```

## Future Enhancements

### Short-term
- [ ] Date range filtering
- [ ] Sort options (alphabetical, distance, confidence)
- [ ] Save favorite festivals
- [ ] Recent searches history

### Medium-term
- [ ] Full PostgreSQL migration with PostGIS
- [ ] Elasticsearch integration for fuzzy search
- [ ] Multi-language search support
- [ ] Advanced query syntax (AND/OR/NOT)

### Long-term
- [ ] Machine learning-based recommendations
- [ ] Collaborative filtering
- [ ] Seasonal festival predictions
- [ ] User-generated tags and annotations

## Technical Notes

- All API calls use Supabase public anon key for authentication
- Server handles CORS automatically
- Error logging throughout for debugging
- Graceful fallbacks if seeding fails
- Mobile-responsive design with collapsible filters
