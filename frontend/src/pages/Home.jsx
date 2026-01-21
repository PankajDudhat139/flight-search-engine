import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plane, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [searchParams, setSearchParams] = useState({
    origin: '',
    destination: '',
    departure_date: '',
    return_date: '',
    adults: 1,
  });

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchParams.origin || !searchParams.destination || !searchParams.departure_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (searchParams.origin === searchParams.destination) {
      toast.error('Origin and destination must be different');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/flights/search`, searchParams);
      
      // Navigate to results page with data
      navigate('/results', {
        state: {
          flights: response.data,
          searchParams,
        },
      });
    } catch (error) {
      console.error('Search error:', error);
      toast.error(error.response?.data?.detail || 'Failed to search flights');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div 
        className="relative h-[600px] flex items-center justify-center overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.pexels.com/photos/127905/pexels-photo-127905.jpeg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/70 via-slate-900/50 to-slate-900/70" />
        
        {/* Content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Plane className="w-12 h-12 text-white" />
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white tracking-tight">
                AeroFlow
              </h1>
            </div>
            <p className="text-xl md:text-2xl text-white/90 font-light max-w-2xl mx-auto">
              Find your perfect flight with intelligent search and real-time pricing
            </p>
          </div>

          {/* Search Card */}
          <Card className="backdrop-blur-md bg-white/95 border-white/20 shadow-2xl">
            <CardContent className="p-8">
              <form onSubmit={handleSearch} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Origin */}
                  <div className="space-y-2">
                    <Label htmlFor="origin" className="text-sm font-medium uppercase tracking-wide text-slate-700">
                      From
                    </Label>
                    <Input
                      id="origin"
                      data-testid="origin-input"
                      placeholder="JFK, LAX, LHR..."
                      value={searchParams.origin}
                      onChange={(e) => setSearchParams({ ...searchParams, origin: e.target.value.toUpperCase() })}
                      className="h-14 text-lg border-slate-200 focus:ring-2 focus:ring-primary/20 rounded-xl"
                      maxLength={3}
                    />
                  </div>

                  {/* Destination */}
                  <div className="space-y-2">
                    <Label htmlFor="destination" className="text-sm font-medium uppercase tracking-wide text-slate-700">
                      To
                    </Label>
                    <Input
                      id="destination"
                      data-testid="destination-input"
                      placeholder="CDG, FRA, AMS..."
                      value={searchParams.destination}
                      onChange={(e) => setSearchParams({ ...searchParams, destination: e.target.value.toUpperCase() })}
                      className="h-14 text-lg border-slate-200 focus:ring-2 focus:ring-primary/20 rounded-xl"
                      maxLength={3}
                    />
                  </div>

                  {/* Departure Date */}
                  <div className="space-y-2">
                    <Label htmlFor="departure" className="text-sm font-medium uppercase tracking-wide text-slate-700">
                      Departure
                    </Label>
                    <Input
                      id="departure"
                      data-testid="departure-date-input"
                      type="date"
                      value={searchParams.departure_date}
                      onChange={(e) => setSearchParams({ ...searchParams, departure_date: e.target.value })}
                      min={new Date().toISOString().split('T')[0]}
                      className="h-14 text-lg border-slate-200 focus:ring-2 focus:ring-primary/20 rounded-xl"
                    />
                  </div>

                  {/* Return Date */}
                  <div className="space-y-2">
                    <Label htmlFor="return" className="text-sm font-medium uppercase tracking-wide text-slate-700">
                      Return (Optional)
                    </Label>
                    <Input
                      id="return"
                      data-testid="return-date-input"
                      type="date"
                      value={searchParams.return_date}
                      onChange={(e) => setSearchParams({ ...searchParams, return_date: e.target.value })}
                      min={searchParams.departure_date || new Date().toISOString().split('T')[0]}
                      className="h-14 text-lg border-slate-200 focus:ring-2 focus:ring-primary/20 rounded-xl"
                    />
                  </div>
                </div>

                {/* Passengers */}
                <div className="space-y-2">
                  <Label htmlFor="adults" className="text-sm font-medium uppercase tracking-wide text-slate-700">
                    Passengers
                  </Label>
                  <Input
                    id="adults"
                    data-testid="passengers-input"
                    type="number"
                    min="1"
                    max="9"
                    value={searchParams.adults}
                    onChange={(e) => setSearchParams({ ...searchParams, adults: parseInt(e.target.value) })}
                    className="h-14 text-lg border-slate-200 focus:ring-2 focus:ring-primary/20 rounded-xl max-w-xs"
                  />
                </div>

                {/* Search Button */}
                <Button
                  type="submit"
                  data-testid="search-flights-btn"
                  disabled={loading}
                  className="w-full h-16 text-lg font-semibold rounded-full bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Searching...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Search className="w-5 h-5" />
                      Search Flights
                    </span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-accent flex items-center justify-center">
              <Search className="w-8 h-8 text-accent-foreground" />
            </div>
            <h3 className="text-xl font-semibold">Smart Search</h3>
            <p className="text-muted-foreground leading-relaxed">
              Find the best flights with our intelligent search algorithm
            </p>
          </div>
          
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-accent flex items-center justify-center">
              <svg className="w-8 h-8 text-accent-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold">Live Price Trends</h3>
            <p className="text-muted-foreground leading-relaxed">
              Track prices over time to find the best deals
            </p>
          </div>
          
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-accent flex items-center justify-center">
              <svg className="w-8 h-8 text-accent-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold">Advanced Filters</h3>
            <p className="text-muted-foreground leading-relaxed">
              Refine results by price, stops, airlines, and more
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}