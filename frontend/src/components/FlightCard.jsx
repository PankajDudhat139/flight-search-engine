import { useState } from 'react';
import { Plane, Clock, ArrowRight, Info } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';

export default function FlightCard({ flight }) {
  const [expanded, setExpanded] = useState(false);
  const itinerary = flight.itineraries[0];
  const firstSegment = itinerary.segments[0];
  const lastSegment = itinerary.segments[itinerary.segments.length - 1];

  const formatTime = (dateTimeStr) => {
    const date = new Date(dateTimeStr);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const formatDate = (dateTimeStr) => {
    const date = new Date(dateTimeStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getStopsText = () => {
    if (itinerary.stops === 0) return 'Nonstop';
    if (itinerary.stops === 1) return '1 Stop';
    return `${itinerary.stops} Stops`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="group hover:shadow-lg transition-all duration-300 border-slate-200 overflow-hidden" data-testid="flight-card">
        <CardContent className="p-6">
          <div className="flex items-start gap-6">
            {/* Flight Info */}
            <div className="flex-1 grid md:grid-cols-[2fr_1fr_2fr_auto] gap-6 items-center">
              {/* Departure */}
              <div>
                <div className="text-3xl font-bold font-mono">{formatTime(firstSegment.departure_time)}</div>
                <div className="text-sm text-muted-foreground mt-1">{firstSegment.departure_airport}</div>
                <div className="text-xs text-muted-foreground">{formatDate(firstSegment.departure_time)}</div>
              </div>

              {/* Duration & Stops */}
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-slate-300" />
                  <div className="flex-1 border-t-2 border-dashed border-slate-300 relative">
                    <Plane className="w-4 h-4 text-slate-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white" />
                  </div>
                  <div className="w-2 h-2 rounded-full bg-slate-300" />
                </div>
                <div className="text-xs text-muted-foreground font-medium">{itinerary.total_duration}</div>
                <div className="text-xs text-muted-foreground mt-1">{getStopsText()}</div>
              </div>

              {/* Arrival */}
              <div>
                <div className="text-3xl font-bold font-mono">{formatTime(lastSegment.arrival_time)}</div>
                <div className="text-sm text-muted-foreground mt-1">{lastSegment.arrival_airport}</div>
                <div className="text-xs text-muted-foreground">{formatDate(lastSegment.arrival_time)}</div>
              </div>

              {/* Airline & Price */}
              <div className="text-right">
                <div className="text-sm text-muted-foreground mb-2">{flight.airline_name}</div>
                <div className="text-3xl font-bold font-mono text-accent-foreground">${flight.price.total}</div>
                <div className="text-xs text-muted-foreground mt-1">per person</div>
              </div>
            </div>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-2 mt-4">
            <Badge variant="outline" className="rounded-full">
              {flight.cabin_class}
            </Badge>
            {itinerary.stops === 0 && (
              <Badge className="rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                Nonstop
              </Badge>
            )}
            {flight.available_seats <= 3 && (
              <Badge variant="destructive" className="rounded-full">
                Only {flight.available_seats} seats left
              </Badge>
            )}
          </div>

          {/* Expandable Details */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="mt-6 pt-6 border-t border-slate-200 space-y-4">
                  {itinerary.segments.map((segment, idx) => (
                    <div key={idx} className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 rounded-full border-2 border-accent-foreground" />
                        {idx < itinerary.segments.length - 1 && (
                          <div className="w-0.5 h-12 bg-slate-200" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-semibold">{formatTime(segment.departure_time)} - {formatTime(segment.arrival_time)}</div>
                            <div className="text-sm text-muted-foreground">
                              {segment.departure_airport} → {segment.arrival_airport}
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">{segment.duration}</div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {segment.airline_name} {segment.flight_number} • {segment.aircraft}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>

        <CardFooter className="bg-slate-50 px-6 py-4 flex items-center justify-between border-t border-slate-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="rounded-full text-accent-foreground hover:text-accent-foreground"
            data-testid="flight-details-toggle-btn"
          >
            <Info className="w-4 h-4 mr-2" />
            {expanded ? 'Hide' : 'Show'} Details
          </Button>
          <Button
            className="rounded-full bg-primary hover:bg-primary/90 shadow-sm hover:shadow-md transition-all"
            data-testid="select-flight-btn"
          >
            Select Flight
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}