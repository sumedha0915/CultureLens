import { Hono } from "npm:hono";
import * as kv from "./kv_store.tsx";
import { allFestivals } from "./festivalData.tsx";

const app = new Hono();

// Define the Festival interface for type safety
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

// Initialize/seed festivals data
app.post("/make-server-a8c183a3/discovery/seed", async (c) => {
  try {
    // Get existing festivals
    const existing = await kv.get("festivals:all");
    
    if (existing) {
      return c.json({ 
        success: false, 
        message: "Festivals already seeded. Use /reset to clear first." 
      });
    }

    // Use the imported festival data (now 25 festivals)
    const festivals = allFestivals;

    // Store all festivals
    await kv.set("festivals:all", festivals);

    // Create indexes for faster searching
    for (const festival of festivals) {
      // Index by ID
      await kv.set(`festival:${festival.id}`, festival);
      
      // Index by region
      const regionKey = `festivals:region:${festival.region}`;
      const regionFestivals = (await kv.get(regionKey)) || [];
      regionFestivals.push(festival.id);
      await kv.set(regionKey, regionFestivals);
      
      // Index by state
      const stateKey = `festivals:state:${festival.state}`;
      const stateFestivals = (await kv.get(stateKey)) || [];
      stateFestivals.push(festival.id);
      await kv.set(stateKey, stateFestivals);
      
      // Index by category
      const categoryKey = `festivals:category:${festival.category}`;
      const categoryFestivals = (await kv.get(categoryKey)) || [];
      categoryFestivals.push(festival.id);
      await kv.set(categoryKey, categoryFestivals);
    }

    return c.json({ 
      success: true, 
      message: `Seeded ${festivals.length} festivals successfully`,
      count: festivals.length 
    });
  } catch (error) {
    console.error("Error seeding festivals:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

// Reset/clear all festival data
app.post("/make-server-a8c183a3/discovery/reset", async (c) => {
  try {
    // Get all festivals to clean up indexes
    const festivals = (await kv.get("festivals:all")) || [];
    
    // Delete main list
    await kv.del("festivals:all");
    
    // Delete individual festival records and indexes
    for (const festival of festivals) {
      await kv.del(`festival:${festival.id}`);
    }
    
    return c.json({ 
      success: true, 
      message: "All festival data cleared" 
    });
  } catch (error) {
    console.error("Error resetting festivals:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

// Search festivals with filters
app.get("/make-server-a8c183a3/discovery/search", async (c) => {
  try {
    const query = c.req.query("q")?.toLowerCase() || "";
    const region = c.req.query("region") || "";
    const state = c.req.query("state") || "";
    const category = c.req.query("category") || "";
    const verified = c.req.query("verified") === "true";
    const minConfidence = parseInt(c.req.query("minConfidence") || "0");

    // Get all festivals
    let festivals: Festival[] = (await kv.get("festivals:all")) || [];

    // Apply filters
    let results = festivals;

    // Text search
    if (query) {
      results = results.filter(festival => 
        festival.name.toLowerCase().includes(query) ||
        festival.description.toLowerCase().includes(query) ||
        festival.state.toLowerCase().includes(query) ||
        festival.location.place.toLowerCase().includes(query) ||
        festival.culturalContext.folkStory.toLowerCase().includes(query) ||
        festival.culturalContext.historicalImportance.toLowerCase().includes(query)
      );
    }

    // Region filter
    if (region) {
      results = results.filter(festival => festival.region === region);
    }

    // State filter
    if (state) {
      results = results.filter(festival => festival.state === state);
    }

    // Category filter
    if (category) {
      results = results.filter(festival => festival.category === category);
    }

    // Verified filter
    if (verified) {
      results = results.filter(festival => festival.verified);
    }

    // Confidence filter
    if (minConfidence > 0) {
      results = results.filter(festival => festival.aiConfidence >= minConfidence);
    }

    return c.json({
      success: true,
      results,
      count: results.length,
      filters: { query, region, state, category, verified, minConfidence }
    });
  } catch (error) {
    console.error("Error searching festivals:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

// Get unique filter values
app.get("/make-server-a8c183a3/discovery/filters", async (c) => {
  try {
    const festivals: Festival[] = (await kv.get("festivals:all")) || [];

    const regions = [...new Set(festivals.map(f => f.region))].sort();
    const states = [...new Set(festivals.map(f => f.state))].sort();
    const categories = [...new Set(festivals.map(f => f.category))].sort();

    return c.json({
      success: true,
      filters: {
        regions,
        states,
        categories
      }
    });
  } catch (error) {
    console.error("Error getting filters:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

// Get festival by ID
app.get("/make-server-a8c183a3/discovery/festival/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const festival = await kv.get(`festival:${id}`);

    if (!festival) {
      return c.json({ 
        success: false, 
        error: "Festival not found" 
      }, 404);
    }

    return c.json({
      success: true,
      festival
    });
  } catch (error) {
    console.error("Error getting festival:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

// Proximity search (find festivals near coordinates)
app.get("/make-server-a8c183a3/discovery/nearby", async (c) => {
  try {
    const lat = parseFloat(c.req.query("lat") || "0");
    const lng = parseFloat(c.req.query("lng") || "0");
    const radius = parseFloat(c.req.query("radius") || "100"); // km

    if (!lat || !lng) {
      return c.json({ 
        success: false, 
        error: "Latitude and longitude are required" 
      }, 400);
    }

    const festivals: Festival[] = (await kv.get("festivals:all")) || [];

    // Calculate distance using Haversine formula
    const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
      const R = 6371; // Earth's radius in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    const nearby = festivals
      .map(festival => ({
        ...festival,
        distance: calculateDistance(lat, lng, festival.location.lat, festival.location.lng)
      }))
      .filter(festival => festival.distance <= radius)
      .sort((a, b) => a.distance - b.distance);

    return c.json({
      success: true,
      results: nearby,
      count: nearby.length,
      searchCenter: { lat, lng },
      radius
    });
  } catch (error) {
    console.error("Error in proximity search:", error);
    return c.json({ 
      success: false, 
      error: error.message 
    }, 500);
  }
});

export default app;