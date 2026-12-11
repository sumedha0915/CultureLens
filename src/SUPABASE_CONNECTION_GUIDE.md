# CultureLens - Supabase Connection Guide 🔗

## Current Status

✅ **Connected to Supabase**
- Backend server deployed at: `https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3`
- Database: Supabase KV Store
- **Dataset: 25 Festivals across India**
- Environment: Production-ready

## What's Been Set Up

### 1. Backend Server (`/supabase/functions/server/`)

**Main Server (`index.tsx`):**
- Hono web framework running on Deno
- CORS enabled for all origins
- Request logging enabled
- Discovery routes mounted

**Discovery API (`discovery.tsx`):**
```
POST /discovery/seed          - Initialize database with 6 festival records
POST /discovery/reset         - Clear all festival data
GET  /discovery/search        - Search with filters (query, region, state, category, confidence, verified)
GET  /discovery/filters       - Get available filter options (regions, states, categories)
GET  /discovery/festival/:id  - Get single festival by ID
GET  /discovery/nearby        - Proximity search (lat, lng, radius in km)
GET  /health                  - Server health check
```

**KV Store (`kv_store.tsx`):**
- Pre-configured utility for database operations
- Functions: get, set, del, mget, mset, mdel, getByPrefix

### 2. Database Schema

**Main Storage:**
- `festivals:all` - Array of all festival objects
- `festival:{id}` - Individual festival by ID
- `festivals:region:{region}` - Festival IDs by region
- `festivals:state:{state}` - Festival IDs by state
- `festivals:category:{category}` - Festival IDs by category

**Festival Object Structure:**
```typescript
{
  id: string;
  name: string;
  region: 'Northeast' | 'South' | 'North' | 'West' | 'East';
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
  aiConfidence: number (0-100);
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

### 3. Frontend Components

**Discovery Engine (`/components/DiscoveryEngine.tsx`):**
- Advanced search with debouncing
- Multi-filter system (region, state, category, confidence, verified)
- Real-time results display
- Responsive card grid

**Supabase Status (`/components/SupabaseStatus.tsx`):**
- Connection health monitoring
- Server status display
- Festival count tracker
- API endpoint listing
- Error logging

**Integration Points:**
- Navigation: "Search" button
- Homepage: "Search Festivals" CTA
- Dashboard: Connection status panel

## How to Test the Connection

### 1. Check Dashboard
1. Navigate to **Dashboard** in the main menu
2. View the "Supabase Connection Status" panel at the top
3. Check for:
   - ✅ Green checkmark = Connected
   - Server status: "ok"
   - Festival count: Should show 6 after seeding

### 2. Try the Discovery Engine
1. Click **"Search"** in the navigation or **"Search Now"** on homepage
2. Wait for auto-seeding (happens on first load)
3. Try searches:
   - Search "harvest" → Should find Bihu, Wangala
   - Search "Kerala" → Should find Theyyam
   - Filter by Region: "Northeast" → Should find 3 festivals
   - Filter by Category: "Harvest Festival" → Should find 2 festivals

### 3. Test Proximity Search
Open browser console and run:
```javascript
// Find festivals near Guwahati, Assam (within 100km)
fetch('https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/nearby?lat=26.2006&lng=92.9376&radius=100', {
  headers: { 'Authorization': 'Bearer {publicAnonKey}' }
}).then(r => r.json()).then(console.log);
```

## Current Festival Data (25 Festivals Across India)

### Northeast (4 festivals)
1. **Bihu** - Harvest Festival, Assam
2. **Hornbill Festival** - Cultural Heritage, Nagaland
6. **Wangala Festival** - Harvest Festival, Meghalaya
12. **Ziro Festival of Music** - Music Festival, Arunachal Pradesh

### South (4 festivals)
3. **Theyyam** - Ritual Performance, Kerala
9. **Hampi Utsav** - Heritage Festival, Karnataka
14. **Onam** - Harvest Festival, Kerala
21. **Pongal** - Harvest Festival, Tamil Nadu

### North (5 festivals)
5. **Losar** - New Year Festival, Ladakh
10. **Hemis Festival** - Buddhist Festival, Ladakh
13. **Hola Mohalla** - Martial Festival, Punjab
17. **Kumbh Mela** - Religious Gathering, Uttar Pradesh
19. **Baisakhi** - Harvest Festival, Punjab

### West (6 festivals)
4. **Rann Utsav** - Desert Festival, Gujarat
8. **Pushkar Camel Fair** - Cultural Fair, Rajasthan
16. **Ganesh Chaturthi** - Religious Festival, Maharashtra
18. **Goa Carnival** - Cultural Carnival, Goa
23. **Mewar Festival** - Cultural Festival, Rajasthan
24. **Camel Festival Bikaner** - Cultural Fair, Rajasthan

### East (5 festivals)
7. **Durga Puja** - Religious Festival, West Bengal
15. **Konark Dance Festival** - Art Festival, Odisha
20. **Chhath Puja** - Religious Festival, Bihar
22. **Rath Yatra** - Religious Festival, Odisha
25. **Sonepur Mela** - Cattle Fair, Bihar

### Central (1 festival)
11. **Khajuraho Dance Festival** - Art Festival, Madhya Pradesh

## API Testing Examples

### Search All Festivals
```bash
curl -H "Authorization: Bearer {publicAnonKey}" \
  "https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/search"
```

### Search by Region
```bash
curl -H "Authorization: Bearer {publicAnonKey}" \
  "https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/search?region=Northeast"
```

### Search by Text Query
```bash
curl -H "Authorization: Bearer {publicAnonKey}" \
  "https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/search?q=dance"
```

### Get Available Filters
```bash
curl -H "Authorization: Bearer {publicAnonKey}" \
  "https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/filters"
```

### Get Festival by ID
```bash
curl -H "Authorization: Bearer {publicAnonKey}" \
  "https://{projectId}.supabase.co/functions/v1/make-server-a8c183a3/discovery/festival/1"
```

## Troubleshooting

### Connection Issues
1. Check browser console for errors
2. Verify project ID in `/utils/supabase/info.tsx`
3. Ensure server is deployed (check Supabase dashboard)
4. Try refreshing the connection status

### No Search Results
1. Check if data is seeded (view festival count in status panel)
2. Try clearing filters
3. Check browser console for API errors
4. Manually re-seed by calling POST /discovery/seed

### Server Errors
1. Check server logs in Supabase dashboard
2. Verify CORS headers are enabled
3. Ensure all routes have proper error handling
4. Check that KV store is accessible

## Next Steps for Production

### Scaling Considerations
- [ ] Migrate from KV Store to PostgreSQL for better query performance
- [ ] Add full-text search indexes
- [ ] Implement caching layer (Redis)
- [ ] Add rate limiting
- [ ] Set up monitoring and alerts

### Data Expansion
- [ ] Bulk import script for 1,000+ festivals
- [ ] CSV upload interface
- [ ] API for external data sources
- [ ] Automated data validation pipeline

### Search Enhancement
- [ ] Fuzzy matching for typos
- [ ] Multi-language search support
- [ ] Autocomplete suggestions
- [ ] Search analytics tracking
- [ ] Saved searches per user

## Security Notes

⚠️ **Important**: 
- The `publicAnonKey` is safe to expose in frontend code
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to frontend
- All sensitive operations must go through server endpoints
- Server validates requests before database access

## Support

For issues or questions:
1. Check browser console for detailed error messages
2. Review server logs in Supabase dashboard
3. Refer to `/DISCOVERY_ENGINE_README.md` for architecture details
4. Check the Supabase Status component for real-time diagnostics