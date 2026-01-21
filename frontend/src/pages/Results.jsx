import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FlightCard from '@/components/FlightCard';
import FilterPanel from '@/components/FilterPanel';
import PriceGraph from '@/components/PriceGraph';
import { toast } from 'sonner';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Results() {
  const location = useLocation();
  const navigate = useNavigate();
  const { flights: initialFlights, searchParams } = location.state || {};

  const [allFlights] = useState(initialFlights || []);
  const [filteredFlights, setFilteredFlights] = useState(initialFlights || []);
  const [priceTrends, setPriceTrends] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [filters, setFilters] = useState({
    maxPrice: null,
    minPrice: null,
    airlines: [],
    maxStops: null,
    departureTimeRange: null,
    arrivalTimeRange: null,
  });

  useEffect(() => {
    if (!initialFlights) {
      navigate('/');
      return;
    }

    // Fetch price trends
    fetchPriceTrends();
  }, []);

  const fetchPriceTrends = async () => {
    try {
      const response = await axios.get(`${API}/flights/price-trends`, {
        params: {
          origin: searchParams.origin,
          destination: searchParams.destination,
          departure_date: searchParams.departure_date,
        },
      });
      setPriceTrends(response.data);
    } catch (error) {
      console.error('Failed to fetch price trends:', error);
    }
  };

  // Apply filters whenever they change
  useEffect(() => {
    applyFilters();
  }, [filters]);

  const applyFilters = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/flights/filter`, {
        flights: allFlights,
        max_price: filters.maxPrice,
        min_price: filters.minPrice,
        airlines: filters.airlines.length > 0 ? filters.airlines : null,
        max_stops: filters.maxStops,
        departure_time_range: filters.departureTimeRange,
        arrival_time_range: filters.arrivalTimeRange,
      });
      setFilteredFlights(response.data);
    } catch (error) {
      console.error('Filter error:', error);
      toast.error('Failed to apply filters');
      setFilteredFlights(allFlights);
    } finally {
      setLoading(false);
    }
  };

  // Calculate price stats for graph
  const priceStats = useMemo(() => {
    if (filteredFlights.length === 0) return { min: 0, max: 0, avg: 0 };
    
    const prices = filteredFlights.map(f => f.price.total);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.reduce((a, b) => a + b, 0) / prices.length,
    };
  }, [filteredFlights]);

  // Get unique airlines from all flights
  const availableAirlines = useMemo(() => {
    const airlines = new Set();
    allFlights.forEach(flight => {
      airlines.add(JSON.stringify({ code: flight.airline_code, name: flight.airline_name }));
    });
    return Array.from(airlines).map(a => JSON.parse(a));
  }, [allFlights]);

  if (!initialFlights) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/')}
                className="rounded-full"
                data-testid="back-to-search-btn"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Search
              </Button>
              <div className="text-sm">
                <span className="font-semibold">{searchParams.origin}</span>
                <span className="mx-2 text-muted-foreground">→</span>
                <span className="font-semibold">{searchParams.destination}</span>
                <span className="mx-2 text-muted-foreground">•</span>
                <span className="text-muted-foreground">{searchParams.departure_date}</span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              {filteredFlights.length} of {allFlights.length} flights
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Price Graph */}
        <div className="mb-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <TrendingUp className="w-5 h-5 text-accent-foreground" />
              <h2 className="text-xl font-semibold">Price Trends</h2>
              <div className="ml-auto flex items-center gap-6 text-sm">
                <div>
                  <span className="text-muted-foreground">Current Avg:</span>
                  <span className="ml-2 font-mono font-semibold text-accent-foreground">${priceStats.avg.toFixed(0)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Min:</span>
                  <span className="ml-2 font-mono font-semibold text-emerald-600">${priceStats.min.toFixed(0)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Max:</span>
                  <span className="ml-2 font-mono font-semibold text-slate-600">${priceStats.max.toFixed(0)}</span>
                </div>
              </div>
            </div>
            <PriceGraph data={priceTrends} currentDate={searchParams.departure_date} />
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-[300px_1fr] gap-8">
          {/* Filters */}
          <div className="lg:sticky lg:top-24 h-fit">
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              airlines={availableAirlines}
              priceRange={{ min: Math.min(...allFlights.map(f => f.price.total)), max: Math.max(...allFlights.map(f => f.price.total)) }}
            />
          </div>

          {/* Flight Results */}
          <div>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            ) : filteredFlights.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-lg text-muted-foreground">No flights match your filters</p>
                <Button
                  variant="outline"
                  onClick={() => setFilters({
                    maxPrice: null,
                    minPrice: null,
                    airlines: [],
                    maxStops: null,
                    departureTimeRange: null,
                    arrivalTimeRange: null,
                  })}
                  className="mt-4 rounded-full"
                >
                  Clear All Filters
                </Button>
              </div>
            ) : (
              <div className="space-y-4" data-testid="flight-results-list">
                {filteredFlights.map((flight) => (
                  <FlightCard key={flight.id} flight={flight} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}