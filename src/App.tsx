import { useState, useEffect, useRef, useCallback } from 'react';

// ============================================
// TYPES & INTERFACES
// ============================================
interface MatchResult {
  company_id: string;
  company_name: string;
  sector: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  material_type: string;
  material_label: string;
  quantity_kg: number;
  price_per_kg: number;
  emission_factor: number;
  confidence_score: number;
  verified: boolean;
  rating: number;
  distance_km: number;
}

interface ImpactData {
  co2_saved_kg: number;
  trees_equivalent: number;
  revenue_generated_inr: number;
  landfill_cost_saved_inr: number;
}

interface ChatMessage {
  sender: 'your-agent' | 'buyer-agent';
  text: string;
  delay: number;
}

// ============================================
// MOCK DATA
// ============================================
const MOCK_MATCHES: MatchResult[] = [
  {
    company_id: "C042",
    company_name: "Sunrise Packaging Pvt Ltd",
    sector: "Packaging Manufacturer",
    city: "Nagpur",
    state: "Maharashtra",
    lat: 21.1458,
    lng: 79.0882,
    material_type: "hdpe_pellets",
    material_label: "HDPE Plastic Pellets",
    quantity_kg: 180,
    price_per_kg: 62.0,
    emission_factor: 1.73,
    confidence_score: 91.3,
    verified: true,
    rating: 4.6,
    distance_km: 342.1
  },
  {
    company_id: "C018",
    company_name: "Bharat Recyclers Ltd",
    sector: "Plastic Moulding",
    city: "Pune",
    state: "Maharashtra",
    lat: 18.5204,
    lng: 73.8567,
    material_type: "hdpe_pellets",
    material_label: "HDPE Plastic Pellets",
    quantity_kg: 200,
    price_per_kg: 58.0,
    emission_factor: 1.73,
    confidence_score: 84.7,
    verified: true,
    rating: 4.2,
    distance_km: 147.8
  },
  {
    company_id: "C073",
    company_name: "Modern Polymers Corp",
    sector: "Plastic Moulding",
    city: "Ahmedabad",
    state: "Gujarat",
    lat: 23.0225,
    lng: 72.5714,
    material_type: "mixed_plastic",
    material_label: "Mixed Plastic Scrap",
    quantity_kg: 150,
    price_per_kg: 55.0,
    emission_factor: 1.50,
    confidence_score: 79.2,
    verified: false,
    rating: 3.9,
    distance_km: 529.3
  }
];

// City coordinates for distance calculation
const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'mumbai': { lat: 19.0760, lng: 72.8777 },
  'delhi': { lat: 28.6139, lng: 77.2090 },
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'hyderabad': { lat: 17.3850, lng: 78.4867 },
  'ahmedabad': { lat: 23.0225, lng: 72.5714 },
  'chennai': { lat: 13.0827, lng: 80.2707 },
  'kolkata': { lat: 22.5726, lng: 88.3639 },
  'pune': { lat: 18.5204, lng: 73.8567 },
  'jaipur': { lat: 26.9124, lng: 75.7873 },
  'lucknow': { lat: 26.8467, lng: 80.9462 },
  'kanpur': { lat: 26.4499, lng: 80.3319 },
  'nagpur': { lat: 21.1458, lng: 79.0882 },
  'indore': { lat: 22.7196, lng: 75.8577 },
  'thane': { lat: 19.2183, lng: 72.9781 },
  'bhopal': { lat: 23.2599, lng: 77.4126 },
  'visakhapatnam': { lat: 17.6868, lng: 83.2185 },
  'vadodara': { lat: 22.3072, lng: 73.1812 },
  'firozabad': { lat: 27.1591, lng: 78.3957 },
  'ludhiana': { lat: 30.9010, lng: 75.8573 },
  'rajkot': { lat: 22.3039, lng: 70.8022 },
  'agra': { lat: 27.1767, lng: 78.0081 },
  'siliguri': { lat: 26.7271, lng: 88.3953 },
  'durgapur': { lat: 23.5204, lng: 87.3119 },
  'chandigarh': { lat: 30.7333, lng: 76.7794 },
  'coimbatore': { lat: 11.0168, lng: 76.9558 },
  'jodhpur': { lat: 26.2389, lng: 73.0243 },
  'madurai': { lat: 9.9252, lng: 78.1198 },
  'raipur': { lat: 21.2514, lng: 81.6296 },
  'kochi': { lat: 9.9312, lng: 76.2673 },
  'guwahati': { lat: 26.1445, lng: 91.7362 },
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// Get coordinates for a city
function getCityCoordinates(cityName: string): { lat: number; lng: number } | null {
  const normalizedCity = cityName.toLowerCase().trim();
  for (const [city, coords] of Object.entries(CITY_COORDINATES)) {
    if (normalizedCity.includes(city)) {
      return coords;
    }
  }
  return null;
}

// Extract material type from description
function extractMaterialType(description: string): string {
  const lowerDesc = description.toLowerCase();
  if (lowerDesc.includes('hdpe')) return 'HDPE';
  if (lowerDesc.includes('ldpe')) return 'LDPE';
  if (lowerDesc.includes('pet')) return 'PET';
  if (lowerDesc.includes('pvc')) return 'PVC';
  if (lowerDesc.includes('plastic')) return 'Plastic';
  if (lowerDesc.includes('metal')) return 'Metal';
  if (lowerDesc.includes('paper')) return 'Paper';
  if (lowerDesc.includes('cardboard')) return 'Cardboard';
  if (lowerDesc.includes('glass')) return 'Glass';
  if (lowerDesc.includes('wood')) return 'Wood';
  if (lowerDesc.includes('rubber')) return 'Rubber';
  if (lowerDesc.includes('textile')) return 'Textile';
  return 'Mixed Material';
}

// Format currency
function formatCurrency(value: number): string {
  if (value >= 1000000) {
    return '₹' + (value / 1000000).toFixed(1) + 'M';
  }
  if (value >= 1000) {
    return '₹' + (value / 1000).toFixed(1) + 'K';
  }
  return '₹' + value.toFixed(0);
}

// ============================================
// API FUNCTIONS
// ============================================
const API_BASE = "https://circlex-2.onrender.com";

async function fetchMatches(materialDescription: string, quantity: number, city: string): Promise<MatchResult[]> {
  try {
    const userCoords = getCityCoordinates(city) || { lat: 19.0760, lng: 72.8777 };
    
    const res = await fetch(`${API_BASE}/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        material_description: materialDescription,
        quantity_kg: quantity || 200,
        city: city || "Mumbai",
        lat: userCoords.lat,
        lng: userCoords.lng,
        top_k: 3
      })
    });
    
    if (!res.ok) throw new Error('API request failed');
    
    const data = await res.json();
    
    // Recalculate distances based on user's actual city
    if (data.matches && Array.isArray(data.matches)) {
      return data.matches.map((match: MatchResult) => ({
        ...match,
        distance_km: calculateDistance(
          userCoords.lat,
          userCoords.lng,
          match.lat,
          match.lng
        )
      }));
    }
    
    return data.matches || MOCK_MATCHES;
  } catch (error) {
    console.error('API Error:', error);
    // Return mock data with recalculated distances
    const userCoords = getCityCoordinates(city) || { lat: 19.0760, lng: 72.8777 };
    return MOCK_MATCHES.map(match => ({
      ...match,
      distance_km: calculateDistance(
        userCoords.lat,
        userCoords.lng,
        match.lat,
        match.lng
      )
    }));
  }
}

async function fetchImpact(match: MatchResult, price: number, qty: number): Promise<ImpactData> {
  try {
    const res = await fetch(`${API_BASE}/impact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        material_type: match.material_type,
        quantity_kg: qty,
        price_per_kg: price
      })
    });
    
    if (!res.ok) throw new Error('API request failed');
    
    return await res.json();
  } catch (error) {
    console.error('Impact API Error:', error);
    // Calculate inline as fallback
    const ef = match.emission_factor || 1.73;
    return {
      co2_saved_kg: Math.round(qty * ef),
      trees_equivalent: Math.round((qty * ef) / 21.77),
      revenue_generated_inr: price * qty,
      landfill_cost_saved_inr: Math.round(qty * 8.5)
    };
  }
}

// ============================================
// LANDING PAGE COMPONENTS
// ============================================

function Navbar({ onRunDemo }: { onRunDemo: () => void }) {
  return (
    <nav className="flex items-center justify-between py-6 px-6 lg:px-12">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-circlex-green animate-pulse"></span>
        <span className="font-sora font-bold text-xl text-white">CircleX</span>
      </div>
      <div className="flex items-center gap-8">
        <a href="#how-it-works" className="text-circlex-muted hover:text-white transition-colors text-sm font-sora hidden sm:block">
          How it Works
        </a>
        <a href="#about" className="text-circlex-muted hover:text-white transition-colors text-sm font-sora hidden sm:block">
          About
        </a>
        <button 
          onClick={onRunDemo}
          className="border border-circlex-green text-circlex-green px-5 py-2 rounded-xl text-sm font-sora font-medium hover:bg-circlex-green/10 transition-all"
        >
          Run Demo
        </button>
      </div>
    </nav>
  );
}

function HeroSection({ onRunDemo }: { onRunDemo: () => void }) {
  return (
    <section 
      className="min-h-[90vh] flex flex-col items-center justify-center px-6 relative"
      style={{
        background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(0,255,136,0.08) 0%, transparent 70%)'
      }}
    >
      <div className="max-w-3xl mx-auto text-center">
        <p className="font-mono text-xs text-circlex-green tracking-[0.2em] mb-6">
          AI-POWERED CIRCULAR ECONOMY
        </p>
        
        <h1 className="font-sora font-extrabold text-white leading-tight">
          <span className="block text-4xl sm:text-5xl lg:text-7xl">Turn Industrial</span>
          <span className="block text-4xl sm:text-5xl lg:text-7xl mt-2">
            <span className="relative inline-block">
              Waste
              <svg className="absolute -bottom-2 left-0 w-full" height="8" viewBox="0 0 200 8" fill="none">
                <path d="M2 6C50 2 150 2 198 6" stroke="#00FF88" strokeWidth="3" strokeLinecap="round"/>
              </svg>
            </span>
            {' '}Into
          </span>
          <span className="block text-4xl sm:text-5xl lg:text-7xl mt-2">Revenue.</span>
        </h1>
        
        <p className="font-sora text-circlex-muted text-base sm:text-lg max-w-xl mx-auto mt-8 leading-relaxed">
          One organization's scrap is another's raw material. CircleX's AI finds the match, 
          negotiates the deal, and arranges delivery — autonomously.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
          <button 
            onClick={onRunDemo}
            className="bg-circlex-green text-black font-sora font-bold px-8 py-4 rounded-xl text-lg hover:scale-105 transition-transform flex items-center gap-2"
          >
            <span>▶</span> Run Live Demo
          </button>
          <a 
            href="#how-it-works" 
            className="text-circlex-muted hover:text-white transition-colors font-sora underline underline-offset-4"
          >
            See how it works ↓
          </a>
        </div>
      </div>
    </section>
  );
}

function StatsBar() {
  const stats = [
    { value: '847', label: 'Tonnes CO₂ Saved' },
    { value: '2,847', label: 'Matches Made' },
    { value: '₹12.4M', label: 'Revenue Generated' },
    { value: '156', label: 'Companies Active' },
  ];

  return (
    <section className="border-y border-circlex-border py-8 px-6">
      <div className="max-w-5xl mx-auto flex flex-wrap justify-evenly gap-8">
        {stats.map((stat, index) => (
          <div key={index} className="text-center">
            <div className="font-mono text-3xl sm:text-4xl text-circlex-green font-semibold">
              {stat.value}
            </div>
            <div className="font-sora text-xs sm:text-sm text-circlex-muted mt-1">
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      icon: '🧠',
      title: 'Smart Detection',
      description: 'Upload or describe waste. AI identifies material type and grade instantly.'
    },
    {
      icon: '🔍',
      title: 'AI Matching',
      description: 'Semantic search finds the best buyers from our network of 156+ companies.'
    },
    {
      icon: '⚖️',
      title: 'Auto Negotiation',
      description: 'AI agents negotiate price and terms on your behalf in real-time.'
    },
    {
      icon: '📄',
      title: 'Contract Generation',
      description: 'Legally valid transfer agreement auto-generated in seconds.'
    },
    {
      icon: '🚛',
      title: 'Logistics Planning',
      description: 'Optimal route and carrier selected. Delivery arranged automatically.'
    },
    {
      icon: '🌱',
      title: 'Impact Tracking',
      description: 'CO₂ savings, revenue, and waste metrics tracked and reported.'
    }
  ];

  return (
    <section id="how-it-works" className="py-20 px-6">
      <div className="max-w-5xl mx-auto">
        <h2 className="font-sora font-bold text-3xl sm:text-4xl text-white text-center">
          From Waste to Revenue in 60 Seconds
        </h2>
        <p className="font-sora text-circlex-muted text-center mt-3">
          Watch the AI handle the entire workflow
        </p>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-12">
          {steps.map((step, index) => (
            <div 
              key={index}
              className="bg-circlex-card border border-circlex-border rounded-2xl p-6 hover:border-circlex-green/30 transition-all group"
            >
              <p className="font-mono text-[11px] text-circlex-green mb-3">
                STEP {String(index + 1).padStart(2, '0')}
              </p>
              <div className="text-2xl mb-3">{step.icon}</div>
              <h3 className="font-sora font-semibold text-white text-base">
                {step.title}
              </h3>
              <p className="font-sora text-circlex-muted text-sm mt-2 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCTA({ onRunDemo }: { onRunDemo: () => void }) {
  return (
    <section className="py-20 px-6 text-center">
      <h2 className="font-sora font-bold text-3xl sm:text-4xl text-white">
        Ready to close your first deal?
      </h2>
      <button 
        onClick={onRunDemo}
        className="bg-circlex-green text-black font-sora font-bold px-8 py-4 rounded-xl text-lg hover:scale-105 transition-transform flex items-center gap-2 mx-auto mt-8"
      >
        <span>▶</span> Run Live Demo
      </button>
    </section>
  );
}

// ============================================
// DEMO FLOW COMPONENTS
// ============================================

function DemoHeader({ 
  currentStep, 
  onBack 
}: { 
  currentStep: number; 
  onBack: () => void;
}) {
  return (
    <>
      <header className="sticky top-0 bg-circlex-bg/90 backdrop-blur-md border-b border-circlex-border z-50">
        <div className="flex items-center justify-between px-6 py-4">
          <button 
            onClick={onBack}
            className="text-circlex-muted hover:text-white transition-colors font-sora text-sm flex items-center gap-1"
          >
            ← Back
          </button>
          <span className="font-sora text-white text-base">CircleX Demo</span>
          <span className="font-mono text-circlex-muted text-sm">
            Step {currentStep} of 7
          </span>
        </div>
      </header>
      
      {/* Progress Bar */}
      <div className="w-full h-[2px] bg-circlex-border">
        <div 
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${(currentStep / 7) * 100}%`,
            background: 'linear-gradient(90deg, #00FF88, #0088FF)'
          }}
        />
      </div>
    </>
  );
}

// Step 1: Material Input
function Step1MaterialInput({
  materialDescription,
  setMaterialDescription,
  quantity,
  setQuantity,
  city,
  setCity,
  onNext
}: {
  materialDescription: string;
  setMaterialDescription: (v: string) => void;
  quantity: string;
  setQuantity: (v: string) => void;
  city: string;
  setCity: (v: string) => void;
  onNext: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Create a preview URL for the image
      const imageUrl = URL.createObjectURL(file);
      setUploadedImage(imageUrl);
      
      // Auto-fill material description based on file name (simulated AI detection)
      const fileName = file.name.toLowerCase();
      let detectedMaterial = '';
      
      if (fileName.includes('plastic') || fileName.includes('hdpe') || fileName.includes('pet')) {
        detectedMaterial = 'HDPE plastic scrap identified from image';
      } else if (fileName.includes('metal') || fileName.includes('steel') || fileName.includes('aluminum')) {
        detectedMaterial = 'Metal scrap identified from image';
      } else if (fileName.includes('paper') || fileName.includes('cardboard')) {
        detectedMaterial = 'Paper/cardboard waste identified from image';
      } else if (fileName.includes('wood')) {
        detectedMaterial = 'Wood waste identified from image';
      } else if (fileName.includes('glass')) {
        detectedMaterial = 'Glass waste identified from image';
      } else {
        detectedMaterial = 'Mixed material waste identified from image analysis';
      }
      
      if (!materialDescription.trim()) {
        setMaterialDescription(detectedMaterial + ', mixed grade');
      }
    }
  };

  const handleRemoveImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    setError('');
    
    if (!materialDescription.trim()) {
      setError('Please describe your waste material or upload an image');
      return;
    }
    if (!quantity || parseFloat(quantity) <= 0) {
      setError('Please enter a valid quantity');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your city');
      return;
    }
    
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    setIsLoading(false);
    onNext();
  };

  return (
    <div className="max-w-2xl mx-auto py-16 sm:py-20 px-6">
      <h2 className="font-sora font-bold text-3xl sm:text-4xl text-white text-center">
        What waste do you have?
      </h2>
      <p className="font-sora text-circlex-muted text-center mt-2">
        Describe it or upload an image — our AI will do the rest.
      </p>

      <div className="bg-circlex-card border border-circlex-border rounded-2xl p-6 sm:p-8 mt-10">
        <textarea
          value={materialDescription}
          onChange={(e) => setMaterialDescription(e.target.value)}
          placeholder='e.g. "HDPE plastic scrap, mixed grade, approx 200kg from packaging operations"'
          className="w-full h-28 bg-circlex-bg border border-circlex-border rounded-xl p-4 text-white font-sora text-[15px] placeholder:text-circlex-muted/50 focus:border-circlex-green focus:outline-none resize-none transition-colors"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Quantity (kg)"
            className="w-full bg-circlex-bg border border-circlex-border rounded-xl p-4 text-white font-sora text-[15px] placeholder:text-circlex-muted/50 focus:border-circlex-green focus:outline-none transition-colors"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Your city"
            className="w-full bg-circlex-bg border border-circlex-border rounded-xl p-4 text-white font-sora text-[15px] placeholder:text-circlex-muted/50 focus:border-circlex-green focus:outline-none transition-colors"
          />
        </div>

        {/* Image Upload Section */}
        <div className="mt-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            onChange={handleFileChange}
            className="hidden"
          />
          
          {!uploadedImage ? (
            <div className="flex flex-wrap items-center gap-3">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="border border-circlex-border text-circlex-muted rounded-xl px-4 py-2 text-sm font-sora hover:border-circlex-muted hover:text-white transition-colors flex items-center gap-2"
              >
                <span>📎</span> Upload Image
              </button>
              <span className="text-circlex-muted text-xs font-sora">
                Supports JPG, PNG — AI will identify the material
              </span>
            </div>
          ) : (
            <div className="relative inline-block">
              <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-circlex-border">
                <img 
                  src={uploadedImage} 
                  alt="Uploaded waste material" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-circlex-green/20 flex items-center justify-center">
                  <span className="text-circlex-green text-xs font-sora bg-black/60 px-2 py-1 rounded">✓ Analyzed</span>
                </div>
              </div>
              <button
                onClick={handleRemoveImage}
                className="absolute -top-2 -right-2 w-6 h-6 bg-circlex-card border border-circlex-border rounded-full text-circlex-muted hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
              <p className="text-circlex-green text-xs font-sora mt-2">
                ✓ AI detected material from image
              </p>
            </div>
          )}
        </div>

        {error && (
          <p className="text-red-400 text-sm font-sora mt-4">{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full bg-circlex-green text-black font-sora font-bold py-4 rounded-xl text-lg hover:scale-[1.02] transition-transform mt-6 flex items-center justify-center gap-2 disabled:opacity-70"
        >
          {isLoading ? (
            <span className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full animate-spin" />
          ) : (
            <>Find Matches <span>→</span></>
          )}
        </button>
      </div>
    </div>
  );
}

// Step 2: AI Thinking Animation
function Step2AIThinking({ 
  materialDescription, 
  quantity,
  city,
  onComplete,
  onMatchesLoaded
}: { 
  materialDescription: string; 
  quantity: string;
  city: string;
  onComplete: () => void;
  onMatchesLoaded: (matches: MatchResult[]) => void;
}) {
  const [visibleLogs, setVisibleLogs] = useState<number[]>([]);
  const materialType = extractMaterialType(materialDescription);
  
  const logs = [
    { text: "🧠  Perception Agent    initializing...", color: "text-circlex-green", delay: 600 },
    { text: `✓   Material detected: ${materialType} (confidence: 89%)`, color: "text-white", delay: 1300 },
    { text: "🧩  Knowledge Agent     searching 156 companies...", color: "text-circlex-blue", delay: 2000 },
    { text: "✓   Found 23 potential buyers in your region", color: "text-white", delay: 2700 },
    { text: "🔮  Prediction Agent    analyzing demand signals...", color: "text-circlex-yellow", delay: 3300 },
    { text: "✓   Demand: HIGH ↑18% this quarter in target sector", color: "text-white", delay: 4000 },
    { text: "⚖️   Matching Agent      running optimization...", color: "text-circlex-orange", delay: 4600 },
    { text: "✓   Top 3 matches identified — Confidence: 91%", color: "text-white", delay: 5200 },
    { text: "🎯  Match complete. Preparing results...", color: "text-circlex-green", delay: 5600 },
  ];

  // Fetch matches in parallel with animation
  useEffect(() => {
    const fetchData = async () => {
      // Use actual values from form
      const qtyNum = parseFloat(quantity) || 200;
      const cityName = city || 'Mumbai';
      
      // Fetch matches in background
      const matches = await fetchMatches(materialDescription, qtyNum, cityName);
      onMatchesLoaded(matches);
    };
    
    fetchData();
  }, [materialDescription, quantity, city, onMatchesLoaded]);

  useEffect(() => {
    logs.forEach((log, index) => {
      setTimeout(() => {
        setVisibleLogs(prev => [...prev, index]);
      }, log.delay);
    });

    const completeTimer = setTimeout(() => {
      onComplete();
    }, 6200);

    return () => clearTimeout(completeTimer);
  }, [onComplete]);

  return (
    <div className="max-w-2xl mx-auto py-16 sm:py-20 px-6">
      <h2 className="font-sora font-bold text-2xl sm:text-3xl text-white text-center animate-pulse-subtle">
        AI Agents Working...
      </h2>

      <div className="bg-[#060608] border border-circlex-border rounded-2xl p-6 sm:p-8 mt-8 font-mono">
        {/* Terminal Header */}
        <div className="flex items-center gap-2 mb-6">
          <div className="flex gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
          </div>
          <span className="text-circlex-muted text-xs ml-2">circlex-agent-swarm</span>
        </div>

        {/* Log Lines */}
        <div className="space-y-2">
          {logs.map((log, index) => (
            <div
              key={index}
              className={`${log.color} text-sm ${visibleLogs.includes(index) ? 'animate-fade-in-up' : 'opacity-0'}`}
            >
              {log.text}
            </div>
          ))}
          {visibleLogs.length === logs.length && (
            <div className="text-circlex-green text-sm cursor-blink mt-2">
              _
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Step 3: Match Results
function Step3MatchResults({
  matches,
  onSelectMatch
}: {
  matches: MatchResult[];
  onSelectMatch: (match: MatchResult) => void;
}) {
  if (matches.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-6 text-center">
        <div className="w-12 h-12 border-2 border-circlex-green/30 border-t-circlex-green rounded-full animate-spin mx-auto" />
        <p className="font-sora text-circlex-muted mt-4">Loading matches...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-12 sm:py-16 px-6">
      <h2 className="font-sora font-bold text-2xl sm:text-4xl text-white">
        {matches.length} Matches Found
      </h2>
      <p className="font-sora text-circlex-muted mt-2">
        AI ranked by compatibility score, proximity, and demand signals.
      </p>

      <div className="flex flex-col gap-5 mt-8 sm:mt-10">
        {matches.map((match, index) => (
          <div 
            key={match.company_id}
            className={`bg-circlex-card rounded-2xl p-5 sm:p-6 border ${
              index === 0 
                ? 'border-circlex-green/50' 
                : 'border-circlex-border'
            } animate-fade-in-up`}
            style={{ animationDelay: `${index * 150}ms` }}
          >
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-sora font-bold text-white text-lg sm:text-xl">
                  {match.company_name}
                </h3>
                <p className="font-sora text-circlex-muted text-sm">{match.sector}</p>
              </div>
              {index === 0 && (
                <span className="bg-circlex-green/10 text-circlex-green border border-circlex-green/30 rounded-full px-3 py-1 text-xs font-sora font-medium">
                  ⭐ BEST MATCH
                </span>
              )}
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div>
                <p className="text-circlex-muted text-xs font-sora mb-1">📍 Location</p>
                <p className="text-white text-sm font-sora">{match.city}, {match.state}</p>
                <p className="text-circlex-muted text-xs font-sora">{match.distance_km.toFixed(1)} km away</p>
              </div>
              <div>
                <p className="text-circlex-muted text-xs font-sora mb-1">📦 Material</p>
                <p className="text-white text-sm font-sora">{match.material_label}</p>
                <p className="text-circlex-muted text-xs font-sora">{match.quantity_kg}kg available</p>
              </div>
              <div>
                <p className="text-circlex-muted text-xs font-sora mb-1">💰 Offers</p>
                <p className="font-mono text-circlex-green text-xl font-bold">
                  ₹{match.price_per_kg}/kg
                </p>
              </div>
            </div>

            {/* Score Bar */}
            <div className="mt-5">
              <div className="flex justify-between text-xs mb-2">
                <span className="text-circlex-muted font-sora">Match Score</span>
                <span className="text-circlex-green font-mono">{match.confidence_score.toFixed(1)}%</span>
              </div>
              <div className="bg-circlex-border h-2 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-circlex-green to-circlex-blue transition-all duration-1000"
                  style={{ width: `${match.confidence_score}%` }}
                />
              </div>
            </div>

            {/* Impact Preview */}
            <div className="flex flex-wrap gap-4 sm:gap-6 mt-4 text-sm">
              <span className="text-circlex-muted font-sora">
                🌱 ~{Math.round(match.quantity_kg * match.emission_factor)} kg CO₂ saved
              </span>
              <span className={`font-sora ${match.verified ? 'text-circlex-green' : 'text-circlex-orange'}`}>
                {match.verified ? '✓ Verified' : '⚠ Unverified'}
              </span>
              <span className="text-circlex-muted font-sora">
                ⭐ {match.rating}/5.0
              </span>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 mt-5">
              {index === 0 && (
                <button
                  onClick={() => onSelectMatch(match)}
                  className="bg-circlex-green text-black font-sora font-bold rounded-xl px-5 py-3 hover:scale-105 transition-transform"
                >
                  Accept & Negotiate →
                </button>
              )}
              <button className="border border-circlex-border text-circlex-muted font-sora rounded-xl px-5 py-3 hover:border-circlex-muted transition-colors">
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Step 4: Negotiation
function Step4Negotiation({
  selectedMatch,
  onComplete
}: {
  selectedMatch: MatchResult;
  onComplete: (finalPrice: number, finalQty: number, totalValue: number) => void;
}) {
  const [visibleMessages, setVisibleMessages] = useState<number[]>([]);
  const [showDealBanner, setShowDealBanner] = useState(false);
  const [showButton, setShowButton] = useState(false);

  const finalPrice = selectedMatch.price_per_kg - 2;
  const finalQty = selectedMatch.quantity_kg - 20;
  const totalValue = finalPrice * finalQty;

  const messages: ChatMessage[] = [
    {
      sender: 'your-agent',
      text: `Initiating offer: ₹${selectedMatch.price_per_kg}/kg for ${selectedMatch.quantity_kg}kg of ${selectedMatch.material_label}.`,
      delay: 500
    },
    {
      sender: 'buyer-agent',
      text: `Counter offer: ₹${(selectedMatch.price_per_kg - 4).toFixed(0)}/kg. Material shows mixed grade composition.`,
      delay: 3000
    },
    {
      sender: 'your-agent',
      text: `Revised offer: ₹${(selectedMatch.price_per_kg - 2).toFixed(0)}/kg with third-party quality certification included.`,
      delay: 5500
    },
    {
      sender: 'buyer-agent',
      text: `Accepted. ₹${(selectedMatch.price_per_kg - 2).toFixed(0)}/kg for ${selectedMatch.quantity_kg - 20}kg. Ready to proceed.`,
      delay: 8000
    }
  ];

  useEffect(() => {
    messages.forEach((_, index) => {
      setTimeout(() => {
        setVisibleMessages(prev => [...prev, index]);
      }, messages[index].delay);
    });

    setTimeout(() => setShowDealBanner(true), 9000);
    setTimeout(() => setShowButton(true), 9500);
  }, []);

  return (
    <div className="max-w-2xl mx-auto py-12 sm:py-16 px-6">
      <h2 className="font-sora font-bold text-2xl sm:text-3xl text-white">
        AI Negotiation
      </h2>
      <p className="font-sora text-circlex-muted mt-2">
        Your AI agent is negotiating the best deal on your behalf.
      </p>

      {/* Company Context */}
      <div className="bg-circlex-card border border-circlex-border rounded-xl p-4 flex flex-wrap justify-between items-center gap-3 mt-6">
        <div className="flex items-center gap-2">
          <span>🏭</span>
          <span className="font-sora text-white text-sm">
            {selectedMatch.company_name} · {selectedMatch.city}
          </span>
        </div>
        <span className="font-mono text-circlex-green">
          ₹{selectedMatch.price_per_kg}/kg offered
        </span>
      </div>

      {/* Chat Window */}
      <div className="bg-[#060608] border border-circlex-border rounded-2xl p-4 sm:p-6 mt-6 min-h-[320px]">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            visibleMessages.includes(index) && (
              <div 
                key={index}
                className={`flex ${msg.sender === 'your-agent' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}
              >
                <div 
                  className={`max-w-[85%] sm:max-w-xs p-4 rounded-2xl ${
                    msg.sender === 'your-agent' 
                      ? 'bg-circlex-green/10 border border-circlex-green/20 rounded-tr-sm ml-auto' 
                      : 'bg-circlex-card border border-circlex-border rounded-tl-sm'
                  }`}
                >
                  <div className={`text-xs mb-2 ${msg.sender === 'your-agent' ? 'text-circlex-green' : 'text-circlex-muted'}`}>
                    {msg.sender === 'your-agent' ? '🤖 Your Agent' : `🏭 ${selectedMatch.company_name}`}
                  </div>
                  <p className="font-sora text-white text-sm">{msg.text}</p>
                </div>
              </div>
            )
          ))}
        </div>
      </div>

      {/* Deal Banner */}
      {showDealBanner && (
        <div className="bg-circlex-green/10 border border-circlex-green/30 rounded-xl p-5 mt-4 text-center animate-slide-up">
          <p className="text-circlex-green font-sora font-bold text-xl">✅ Deal Struck</p>
          <p className="font-mono text-white text-lg mt-1">
            ₹{finalPrice}/kg · {finalQty}kg · Total: ₹{totalValue.toLocaleString()}
          </p>
        </div>
      )}

      {/* Next Button */}
      {showButton && (
        <button
          onClick={() => onComplete(finalPrice, finalQty, totalValue)}
          className="w-full bg-circlex-green text-black font-sora font-bold rounded-xl py-4 mt-6 hover:scale-[1.02] transition-transform animate-fade-in-up"
        >
          Next: Generate Contract →
        </button>
      )}
    </div>
  );
}

// Step 5: Contract
function Step5Contract({
  selectedMatch,
  finalPrice,
  finalQty,
  totalValue,
  userCity,
  onNext
}: {
  selectedMatch: MatchResult;
  finalPrice: number;
  finalQty: number;
  totalValue: number;
  userCity: string;
  onNext: () => void;
}) {
  const [showModal, setShowModal] = useState(false);
  const contractRef = useRef<HTMLDivElement>(null);
  const contractRefNumber = `CX-${Math.floor(100000 + Math.random() * 900000)}`;

  const handleDownload = () => {
    window.print();
  };

  return (
    <div className="max-w-3xl mx-auto py-12 sm:py-16 px-6">
      <h2 className="font-sora font-bold text-2xl sm:text-3xl text-white">
        Contract Generated
      </h2>
      <p className="font-sora text-circlex-muted mt-2">
        AI-drafted transfer agreement — ready for signature.
      </p>

      {/* Contract Document */}
      <div 
        ref={contractRef}
        id="contract-document"
        className="bg-white rounded-2xl p-6 sm:p-8 text-[#111] mt-8"
      >
        <h3 className="text-center font-bold text-xl font-sora">
          MATERIAL TRANSFER AGREEMENT
        </h3>
        <p className="text-center text-gray-400 text-sm mt-1 font-sora">
          CircleX Platform · Ref: {contractRefNumber}
        </p>
        
        <div className="border-t border-gray-200 mt-4"></div>

        <div className="mt-6 space-y-4 text-sm text-gray-700 font-sora">
          <div>
            <p className="font-semibold text-gray-900">PARTIES</p>
            <p><span className="text-gray-500">Seller:</span> {userCity || 'Your Organization'}-based company</p>
            <p><span className="text-gray-500">Buyer:</span> {selectedMatch.company_name}, {selectedMatch.city}, {selectedMatch.state}</p>
          </div>

          <div>
            <p className="font-semibold text-gray-900">MATERIAL DETAILS</p>
            <p><span className="text-gray-500">Description:</span> {selectedMatch.material_label}</p>
            <p><span className="text-gray-500">Quantity:</span> {finalQty} kg</p>
            <p><span className="text-gray-500">Grade:</span> Commercial Grade B</p>
            <p><span className="text-gray-500">Inspection:</span> Third-party QC required</p>
          </div>

          <div>
            <p className="font-semibold text-gray-900">FINANCIAL TERMS</p>
            <p><span className="text-gray-500">Unit Price:</span> ₹{finalPrice}/kg</p>
            <p><span className="text-gray-500">Total Value:</span> ₹{totalValue.toLocaleString()}</p>
            <p><span className="text-gray-500">Payment:</span> 50% advance, 50% on delivery</p>
          </div>

          <div>
            <p className="font-semibold text-gray-900">LOGISTICS</p>
            <p><span className="text-gray-500">Delivery Timeline:</span> Within 5 business days</p>
            <p><span className="text-gray-500">Mode:</span> Road freight, covered vehicle</p>
            <p><span className="text-gray-500">Risk Transfer:</span> On delivery at buyer's gate</p>
          </div>

          <div>
            <p className="font-semibold text-gray-900">COMPLIANCE</p>
            <p><span className="text-gray-500">Applicable Standards:</span> IS 14534:2016, E-Waste Rules 2022</p>
            <p><span className="text-gray-500">Environmental Declaration:</span> Attached</p>
          </div>
        </div>

        <div className="border-t border-gray-200 mt-8 pt-6 flex justify-between">
          <div>
            <p className="text-sm text-gray-500 font-sora">Seller Signature</p>
            <p className="text-gray-300 mt-2">___________</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 font-sora">Buyer Signature</p>
            <p className="text-gray-300 mt-2">___________</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 mt-6">
        <button
          onClick={handleDownload}
          className="bg-circlex-green text-black font-sora font-bold rounded-xl px-6 py-3 hover:scale-105 transition-transform flex items-center gap-2"
        >
          <span>📥</span> Download PDF
        </button>
        <button
          onClick={() => setShowModal(true)}
          className="border border-circlex-border text-circlex-muted font-sora rounded-xl px-6 py-3 hover:border-circlex-muted transition-colors"
        >
          ✍ E-Sign
        </button>
        <button
          onClick={onNext}
          className="bg-circlex-blue text-white font-sora font-bold rounded-xl px-6 py-3 hover:scale-105 transition-transform ml-auto"
        >
          Next: Logistics →
        </button>
      </div>

      {/* E-Sign Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6">
          <div className="bg-circlex-card border border-circlex-border rounded-2xl p-6 max-w-sm w-full">
            <h3 className="font-sora font-bold text-white text-xl">Coming Soon</h3>
            <p className="font-sora text-circlex-muted mt-2">
              E-Sign integration is coming soon. For now, please download and sign manually.
            </p>
            <button
              onClick={() => setShowModal(false)}
              className="w-full bg-circlex-green text-black font-sora font-bold rounded-xl py-3 mt-4"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Step 6: Logistics
function Step6Logistics({
  selectedMatch,
  userCity,
  onNext
}: {
  selectedMatch: MatchResult;
  userCity: string;
  onNext: () => void;
}) {
  const freightCost = Math.round(selectedMatch.distance_km * 4.2);
  const deliveryDays = selectedMatch.distance_km > 500 ? '3 days' : '2 days';

  return (
    <div className="max-w-3xl mx-auto py-12 sm:py-16 px-6">
      <h2 className="font-sora font-bold text-2xl sm:text-3xl text-white">
        Logistics Plan
      </h2>
      <p className="font-sora text-circlex-muted mt-2">
        AI selected the optimal carrier and route.
      </p>

      {/* Map Embed - OpenStreetMap */}
      <div className="rounded-2xl overflow-hidden h-[280px] mt-8 border border-circlex-border bg-circlex-card relative">
        <iframe
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(getCityCoordinates(userCity || 'mumbai')?.lng || 72.8777, selectedMatch.lng - 1)},${Math.min(getCityCoordinates(userCity || 'mumbai')?.lat || 19.0760, selectedMatch.lat - 1)},${Math.max(getCityCoordinates(userCity || 'mumbai')?.lng || 72.8777, selectedMatch.lng + 1)},${Math.max(getCityCoordinates(userCity || 'mumbai')?.lat || 19.0760, selectedMatch.lat + 1)}&layer=mapnik&marker=${selectedMatch.lat},${selectedMatch.lng}`}
          style={{ width: '100%', height: '100%', border: 0, filter: 'grayscale(0.3) contrast(1.1)' }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Route Map"
        />
        {/* Route overlay info */}
        <div className="absolute bottom-4 left-4 bg-circlex-bg/90 backdrop-blur-sm border border-circlex-border rounded-xl px-4 py-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full bg-circlex-green"></span>
            <span className="text-white font-sora">{userCity || 'Mumbai'}</span>
            <span className="text-circlex-muted">→</span>
            <span className="w-2 h-2 rounded-full bg-circlex-blue"></span>
            <span className="text-white font-sora">{selectedMatch.city}</span>
          </div>
        </div>
      </div>

      {/* Logistics Details */}
      <div className="bg-circlex-card border border-circlex-border rounded-2xl p-6 mt-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <p className="text-circlex-muted text-sm font-sora mb-1">📦 Carrier Selected</p>
            <p className="text-white font-semibold font-sora">Shree Roadways Pvt Ltd</p>
            <p className="text-circlex-muted text-sm font-sora">Rating: ⭐ 4.7 · 1,240+ deliveries</p>
          </div>
          <div>
            <p className="text-circlex-muted text-sm font-sora mb-1">🛣️ Route</p>
            <p className="text-white font-semibold font-sora">{userCity || 'Mumbai'} → {selectedMatch.city}</p>
            <p className="text-circlex-muted text-sm font-sora">Est. {selectedMatch.distance_km.toFixed(0)} km · ~{deliveryDays}</p>
          </div>
          <div>
            <p className="text-circlex-muted text-sm font-sora mb-1">💰 Freight Cost</p>
            <p className="font-mono text-circlex-green text-xl font-bold">₹{freightCost} estimated</p>
            <p className="text-circlex-muted text-sm font-sora">AI-optimized · saved ~18% vs market</p>
          </div>
          <div>
            <p className="text-circlex-muted text-sm font-sora mb-1">🌡️ Conditions</p>
            <p className="text-white font-semibold font-sora">Covered vehicle, ambient temp</p>
            <p className="text-circlex-muted text-sm font-sora">GPS tracked · Insured</p>
          </div>
        </div>
      </div>

      <button
        onClick={onNext}
        className="w-full bg-circlex-green text-black font-sora font-bold rounded-xl py-4 mt-6 hover:scale-[1.02] transition-transform"
      >
        Next: View Impact →
      </button>
    </div>
  );
}

// Step 7: Impact Dashboard
function Step7ImpactDashboard({
  selectedMatch,
  finalPrice,
  finalQty,
  totalValue,
  onReset
}: {
  selectedMatch: MatchResult;
  finalPrice: number;
  finalQty: number;
  totalValue: number;
  onReset: () => void;
}) {
  const [impactData, setImpactData] = useState<ImpactData | null>(null);
  const [animatedValues, setAnimatedValues] = useState({
    revenue: 0,
    co2: 0,
    waste: 0,
    landfill: 0
  });
  const [confettiPieces, setConfettiPieces] = useState<Array<{ id: number; color: string; left: string; delay: number }>>([]);

  // Generate confetti
  useEffect(() => {
    const colors = ['#00FF88', '#0088FF', '#FF6B35', '#FFD700', '#E8E8F0'];
    const pieces = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      color: colors[Math.floor(Math.random() * colors.length)],
      left: `${Math.random() * 100}%`,
      delay: Math.random() * 0.5
    }));
    setConfettiPieces(pieces);
  }, []);

  // Fetch impact data
  useEffect(() => {
    const fetchData = async () => {
      const data = await fetchImpact(selectedMatch, finalPrice, finalQty);
      setImpactData(data);
    };
    fetchData();
  }, [selectedMatch, finalPrice, finalQty]);

  // Animate count up
  useEffect(() => {
    if (!impactData) return;

    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;

    const targets = {
      revenue: totalValue,
      co2: impactData.co2_saved_kg,
      waste: finalQty,
      landfill: impactData.landfill_cost_saved_inr
    };

    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const easeOut = 1 - Math.pow(1 - progress, 3);
      
      setAnimatedValues({
        revenue: Math.round(targets.revenue * easeOut),
        co2: Math.round(targets.co2 * easeOut),
        waste: Math.round(targets.waste * easeOut),
        landfill: Math.round(targets.landfill * easeOut)
      });

      if (step >= steps) clearInterval(timer);
    }, interval);

    return () => clearInterval(timer);
  }, [impactData, totalValue, finalQty]);

  if (!impactData) {
    return (
      <div className="py-16 px-6 text-center">
        <div className="w-12 h-12 border-2 border-circlex-green/30 border-t-circlex-green rounded-full animate-spin mx-auto" />
        <p className="font-sora text-circlex-muted mt-4">Calculating impact...</p>
      </div>
    );
  }

  const metrics = [
    {
      icon: '💰',
      value: formatCurrency(animatedValues.revenue),
      label: 'Revenue Generated',
      sub: 'Instead of ₹0 from landfill disposal',
      borderColor: 'border-circlex-green/30'
    },
    {
      icon: '🌱',
      value: `${animatedValues.co2} kg CO₂`,
      label: 'Carbon Emission Saved',
      sub: `= ${impactData.trees_equivalent} trees for a year`,
      borderColor: 'border-circlex-blue/30'
    },
    {
      icon: '♻️',
      value: `${animatedValues.waste} kg`,
      label: 'Industrial Waste Recycled',
      sub: 'Zero landfill. Full circular loop.',
      borderColor: 'border-circlex-orange/30'
    },
    {
      icon: '🏭',
      value: formatCurrency(animatedValues.landfill),
      label: 'Landfill Cost Avoided',
      sub: 'At ₹8.5/kg standard tipping fee',
      borderColor: 'border-circlex-yellow/30'
    }
  ];

  return (
    <div className="py-12 sm:py-16 px-6 relative overflow-hidden">
      {/* Confetti */}
      {confettiPieces.map((piece) => (
        <div
          key={piece.id}
          className="fixed w-2 h-2 rounded-full animate-confetti pointer-events-none z-50"
          style={{
            backgroundColor: piece.color,
            left: piece.left,
            top: '-10px',
            animationDelay: `${piece.delay}s`
          }}
        />
      ))}

      <div className="max-w-3xl mx-auto text-center relative z-10">
        <h2 className="font-sora font-bold text-3xl sm:text-4xl text-white">
          Deal Complete. Here's Your Impact.
        </h2>
        <p className="font-sora text-circlex-muted mt-2">
          This transaction just made a measurable difference.
        </p>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mt-10 sm:mt-12">
          {metrics.map((metric, index) => (
            <div 
              key={index}
              className={`bg-circlex-card border ${metric.borderColor} rounded-2xl p-6 sm:p-8 text-center animate-count-up`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-3xl sm:text-4xl mb-3">{metric.icon}</div>
              <div className="font-mono text-circlex-green text-2xl sm:text-3xl font-bold">
                {metric.value}
              </div>
              <div className="font-sora text-white font-medium mt-2">{metric.label}</div>
              <div className="font-sora text-circlex-muted text-xs mt-1">{metric.sub}</div>
            </div>
          ))}
        </div>

        {/* Platform Totals */}
        <div className="bg-circlex-card border border-circlex-border rounded-2xl p-6 mt-8 sm:mt-10">
          <p className="text-circlex-muted text-xs uppercase tracking-widest font-sora">
            Platform Total Impact
          </p>
          <div className="flex flex-wrap justify-evenly gap-6 mt-4">
            <div className="text-center">
              <div className="font-mono text-circlex-green text-xl sm:text-2xl font-bold">2,848</div>
              <div className="text-circlex-muted text-xs font-sora">Matches</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-circlex-green text-xl sm:text-2xl font-bold">1.2M kg</div>
              <div className="text-circlex-muted text-xs font-sora">Recycled</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-circlex-green text-xl sm:text-2xl font-bold">847T</div>
              <div className="text-circlex-muted text-xs font-sora">CO₂ Saved</div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-center gap-4 mt-8 sm:mt-10">
          <button
            onClick={onReset}
            className="bg-circlex-green text-black font-sora font-bold rounded-xl px-6 sm:px-8 py-4 hover:scale-105 transition-transform flex items-center gap-2"
          >
            <span>▶</span> Run Another Demo
          </button>
          <button
            onClick={() => alert('Share feature coming soon!')}
            className="border border-circlex-border text-circlex-muted font-sora rounded-xl px-6 sm:px-8 py-4 hover:border-circlex-muted transition-colors"
          >
            Share Results
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// MAIN APP COMPONENT
// ============================================

function App() {
  const [currentView, setCurrentView] = useState<'landing' | 'demo'>('landing');
  const [demoStep, setDemoStep] = useState(1);
  
  // Form state
  const [materialDescription, setMaterialDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [city, setCity] = useState('');
  
  // Demo state
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<MatchResult | null>(null);
  const [finalPrice, setFinalPrice] = useState(0);
  const [finalQty, setFinalQty] = useState(0);

  // Handlers
  const handleRunDemo = useCallback(() => {
    setCurrentView('demo');
    setDemoStep(1);
    // Reset demo state
    setMaterialDescription('');
    setQuantity('');
    setCity('');
    setMatchResults([]);
    setSelectedMatch(null);
    setFinalPrice(0);
    setFinalQty(0);
  }, []);

  const handleBackToLanding = useCallback(() => {
    setCurrentView('landing');
    setDemoStep(1);
  }, []);

  const handleNextStep = useCallback(() => {
    setDemoStep(prev => Math.min(prev + 1, 7));
  }, []);

  const handleResetDemo = useCallback(() => {
    setDemoStep(1);
    setMaterialDescription('');
    setQuantity('');
    setCity('');
    setMatchResults([]);
    setSelectedMatch(null);
    setFinalPrice(0);
    setFinalQty(0);
  }, []);

  const handleSelectMatch = useCallback((match: MatchResult) => {
    setSelectedMatch(match);
    handleNextStep();
  }, [handleNextStep]);

  const handleNegotiationComplete = useCallback((price: number, qty: number, _totalValue: number) => {
    setFinalPrice(price);
    setFinalQty(qty);
    handleNextStep();
  }, [handleNextStep]);

  const handleMatchesLoaded = useCallback((matches: MatchResult[]) => {
    setMatchResults(matches);
  }, []);

  // Render Landing Page
  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-circlex-bg">
        <Navbar onRunDemo={handleRunDemo} />
        <HeroSection onRunDemo={handleRunDemo} />
        <StatsBar />
        <HowItWorksSection />
        <FinalCTA onRunDemo={handleRunDemo} />
        
        {/* Footer */}
        <footer className="border-t border-circlex-border py-8 px-6">
          <div className="max-w-5xl mx-auto flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-circlex-green"></span>
              <span className="font-sora font-bold text-white">CircleX</span>
            </div>
            <p className="font-sora text-circlex-muted text-sm">
              © 2024 CircleX. AI-Powered Circular Economy.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  // Render Demo Flow
  return (
    <div className="min-h-screen bg-circlex-bg">
      <DemoHeader 
        currentStep={demoStep} 
        onBack={demoStep === 1 ? handleBackToLanding : () => setDemoStep(prev => prev - 1)} 
      />
      
      <main className="pb-12">
        {demoStep === 1 && (
          <Step1MaterialInput
            materialDescription={materialDescription}
            setMaterialDescription={setMaterialDescription}
            quantity={quantity}
            setQuantity={setQuantity}
            city={city}
            setCity={setCity}
            onNext={handleNextStep}
          />
        )}
        
        {demoStep === 2 && (
          <Step2AIThinking
            materialDescription={materialDescription}
            quantity={quantity}
            city={city}
            onComplete={handleNextStep}
            onMatchesLoaded={handleMatchesLoaded}
          />
        )}
        
        {demoStep === 3 && (
          <Step3MatchResults
            matches={matchResults}
            onSelectMatch={handleSelectMatch}
          />
        )}
        
        {demoStep === 4 && selectedMatch && (
          <Step4Negotiation
            selectedMatch={selectedMatch}
            onComplete={handleNegotiationComplete}
          />
        )}
        
        {demoStep === 5 && selectedMatch && (
          <Step5Contract
            selectedMatch={selectedMatch}
            finalPrice={finalPrice}
            finalQty={finalQty}
            totalValue={finalPrice * finalQty}
            userCity={city}
            onNext={handleNextStep}
          />
        )}
        
        {demoStep === 6 && selectedMatch && (
          <Step6Logistics
            selectedMatch={selectedMatch}
            userCity={city}
            onNext={handleNextStep}
          />
        )}
        
        {demoStep === 7 && selectedMatch && (
          <Step7ImpactDashboard
            selectedMatch={selectedMatch}
            finalPrice={finalPrice}
            finalQty={finalQty}
            totalValue={finalPrice * finalQty}
            onReset={handleResetDemo}
          />
        )}
      </main>
    </div>
  );
}

export default App;
