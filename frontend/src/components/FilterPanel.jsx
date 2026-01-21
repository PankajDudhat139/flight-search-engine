import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function FilterPanel({ filters, setFilters, airlines, priceRange }) {
  const [localPriceRange, setLocalPriceRange] = useState([priceRange.min, priceRange.max]);

  useEffect(() => {
    setLocalPriceRange([priceRange.min, priceRange.max]);
  }, [priceRange]);

  const handlePriceChange = (values) => {
    setLocalPriceRange(values);
    setFilters({
      ...filters,
      minPrice: values[0],
      maxPrice: values[1],
    });
  };

  const handleAirlineToggle = (airlineCode) => {
    const newAirlines = filters.airlines.includes(airlineCode)
      ? filters.airlines.filter(a => a !== airlineCode)
      : [...filters.airlines, airlineCode];
    setFilters({ ...filters, airlines: newAirlines });
  };

  const handleStopsChange = (maxStops) => {
    setFilters({ ...filters, maxStops: filters.maxStops === maxStops ? null : maxStops });
  };

  const clearAllFilters = () => {
    setFilters({
      maxPrice: null,
      minPrice: null,
      airlines: [],
      maxStops: null,
      departureTimeRange: null,
      arrivalTimeRange: null,
    });
    setLocalPriceRange([priceRange.min, priceRange.max]);
  };

  const activeFilterCount = [
    filters.airlines.length > 0,
    filters.maxStops !== null,
    filters.minPrice !== null || filters.maxPrice !== null,
  ].filter(Boolean).length;

  return (
    <Card className="border-slate-200 shadow-sm" data-testid="filter-panel">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Filters</CardTitle>
          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-8 rounded-full text-xs"
              data-testid="clear-filters-btn"
            >
              <X className="w-3 h-3 mr-1" />
              Clear ({activeFilterCount})
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Price Range */}
        <div className="space-y-4">
          <Label className="text-sm font-semibold uppercase tracking-wide">Price Range</Label>
          <div className="px-2">
            <Slider
              data-testid="price-range-slider"
              min={priceRange.min}
              max={priceRange.max}
              step={10}
              value={localPriceRange}
              onValueChange={handlePriceChange}
              className="w-full"
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-mono text-muted-foreground">${Math.round(localPriceRange[0])}</span>
            <span className="font-mono text-muted-foreground">${Math.round(localPriceRange[1])}</span>
          </div>
        </div>

        {/* Stops */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold uppercase tracking-wide">Stops</Label>
          <div className="space-y-2">
            {[0, 1, 2].map((stops) => (
              <div key={stops} className="flex items-center space-x-2">
                <Checkbox
                  id={`stops-${stops}`}
                  data-testid={`stops-filter-${stops}`}
                  checked={filters.maxStops === stops}
                  onCheckedChange={() => handleStopsChange(stops)}
                />
                <label
                  htmlFor={`stops-${stops}`}
                  className="text-sm cursor-pointer flex-1"
                >
                  {stops === 0 ? 'Nonstop' : stops === 1 ? '1 Stop' : '2+ Stops'}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Airlines */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold uppercase tracking-wide">Airlines</Label>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {airlines.map((airline) => (
              <div key={airline.code} className="flex items-center space-x-2">
                <Checkbox
                  id={`airline-${airline.code}`}
                  data-testid={`airline-filter-${airline.code}`}
                  checked={filters.airlines.includes(airline.code)}
                  onCheckedChange={() => handleAirlineToggle(airline.code)}
                />
                <label
                  htmlFor={`airline-${airline.code}`}
                  className="text-sm cursor-pointer flex-1"
                >
                  {airline.name}
                </label>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}