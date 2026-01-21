from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import random

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Airlines data
AIRLINES = [
    {"code": "AA", "name": "American Airlines"},
    {"code": "BA", "name": "British Airways"},
    {"code": "LH", "name": "Lufthansa"},
    {"code": "AF", "name": "Air France"},
    {"code": "KL", "name": "KLM"},
    {"code": "UA", "name": "United Airlines"},
    {"code": "DL", "name": "Delta Air Lines"},
    {"code": "EK", "name": "Emirates"},
    {"code": "QR", "name": "Qatar Airways"},
    {"code": "IB", "name": "Iberia"},
]

# Airport data
AIRPORTS = {
    "JFK": {"name": "John F. Kennedy International", "city": "New York", "country": "USA"},
    "LAX": {"name": "Los Angeles International", "city": "Los Angeles", "country": "USA"},
    "LHR": {"name": "London Heathrow", "city": "London", "country": "UK"},
    "CDG": {"name": "Charles de Gaulle", "city": "Paris", "country": "France"},
    "FRA": {"name": "Frankfurt Airport", "city": "Frankfurt", "country": "Germany"},
    "AMS": {"name": "Amsterdam Schiphol", "city": "Amsterdam", "country": "Netherlands"},
    "DXB": {"name": "Dubai International", "city": "Dubai", "country": "UAE"},
    "SIN": {"name": "Singapore Changi", "city": "Singapore", "country": "Singapore"},
    "HND": {"name": "Tokyo Haneda", "city": "Tokyo", "country": "Japan"},
    "SYD": {"name": "Sydney Kingsford Smith", "city": "Sydney", "country": "Australia"},
    "MAD": {"name": "Adolfo Suárez Madrid-Barajas", "city": "Madrid", "country": "Spain"},
    "BCN": {"name": "Barcelona-El Prat", "city": "Barcelona", "country": "Spain"},
    "ORD": {"name": "O'Hare International", "city": "Chicago", "country": "USA"},
    "ATL": {"name": "Hartsfield-Jackson Atlanta", "city": "Atlanta", "country": "USA"},
    "DFW": {"name": "Dallas/Fort Worth", "city": "Dallas", "country": "USA"},
}

# Models
class FlightSearchRequest(BaseModel):
    origin: str
    destination: str
    departure_date: str
    return_date: Optional[str] = None
    adults: int = 1
    cabin_class: str = "economy"

class Segment(BaseModel):
    departure_airport: str
    arrival_airport: str
    departure_time: str
    arrival_time: str
    airline_code: str
    airline_name: str
    flight_number: str
    duration: str
    aircraft: str

class Itinerary(BaseModel):
    segments: List[Segment]
    total_duration: str
    stops: int

class Price(BaseModel):
    total: float
    currency: str
    base: float
    taxes: float

class FlightOffer(BaseModel):
    id: str
    itineraries: List[Itinerary]
    price: Price
    airline_code: str
    airline_name: str
    cabin_class: str
    available_seats: int

class FilterRequest(BaseModel):
    flights: List[FlightOffer]
    max_price: Optional[float] = None
    min_price: Optional[float] = None
    airlines: Optional[List[str]] = None
    max_stops: Optional[int] = None
    departure_time_range: Optional[List[int]] = None  # [start_hour, end_hour]
    arrival_time_range: Optional[List[int]] = None

class PriceTrend(BaseModel):
    date: str
    price: float

# Helper functions
def generate_flight_time(base_time: datetime, duration_hours: float) -> str:
    return (base_time + timedelta(hours=duration_hours)).strftime("%H:%M")

def calculate_duration(hours: float) -> str:
    h = int(hours)
    m = int((hours - h) * 60)
    return f"{h}h {m}m"

def generate_mock_flight(origin: str, destination: str, departure_date: str, flight_index: int) -> FlightOffer:
    airline = random.choice(AIRLINES)
    
    # Parse departure date
    dep_date = datetime.strptime(departure_date, "%Y-%m-%d")
    
    # Random departure time
    dep_hour = random.randint(6, 22)
    dep_minute = random.choice([0, 15, 30, 45])
    departure_datetime = dep_date.replace(hour=dep_hour, minute=dep_minute)
    
    # Flight duration based on route
    base_duration = random.uniform(1.5, 12.0)
    
    # Number of stops
    stops = random.choices([0, 1, 2], weights=[0.5, 0.35, 0.15])[0]
    
    segments = []
    current_origin = origin
    current_time = departure_datetime
    
    if stops == 0:
        # Direct flight
        duration = base_duration
        arrival_time = current_time + timedelta(hours=duration)
        
        segment = Segment(
            departure_airport=origin,
            arrival_airport=destination,
            departure_time=current_time.strftime("%Y-%m-%dT%H:%M:%S"),
            arrival_time=arrival_time.strftime("%Y-%m-%dT%H:%M:%S"),
            airline_code=airline["code"],
            airline_name=airline["name"],
            flight_number=f"{airline['code']}{random.randint(100, 9999)}",
            duration=calculate_duration(duration),
            aircraft=random.choice(["Boeing 737", "Airbus A320", "Boeing 787", "Airbus A350"])
        )
        segments.append(segment)
    else:
        # Flights with stops
        layover_cities = [code for code in AIRPORTS.keys() if code not in [origin, destination]]
        layover_stops = random.sample(layover_cities, stops)
        
        all_stops = [origin] + layover_stops + [destination]
        segment_duration = base_duration / (stops + 1)
        
        for i in range(len(all_stops) - 1):
            departure_time = current_time
            arrival_time = current_time + timedelta(hours=segment_duration)
            
            segment = Segment(
                departure_airport=all_stops[i],
                arrival_airport=all_stops[i + 1],
                departure_time=departure_time.strftime("%Y-%m-%dT%H:%M:%S"),
                arrival_time=arrival_time.strftime("%Y-%m-%dT%H:%M:%S"),
                airline_code=airline["code"],
                airline_name=airline["name"],
                flight_number=f"{airline['code']}{random.randint(100, 9999)}",
                duration=calculate_duration(segment_duration),
                aircraft=random.choice(["Boeing 737", "Airbus A320", "Boeing 787"])
            )
            segments.append(segment)
            
            # Add layover time
            current_time = arrival_time + timedelta(hours=random.uniform(1, 3))
    
    # Calculate total duration
    total_duration = (datetime.fromisoformat(segments[-1].arrival_time) - 
                     datetime.fromisoformat(segments[0].departure_time)).total_seconds() / 3600
    
    # Price calculation (base + stops penalty)
    base_price = random.uniform(150, 800)
    stops_penalty = stops * random.uniform(20, 50)
    total_price = base_price + stops_penalty
    
    itinerary = Itinerary(
        segments=segments,
        total_duration=calculate_duration(total_duration),
        stops=stops
    )
    
    price = Price(
        total=round(total_price, 2),
        currency="USD",
        base=round(total_price * 0.85, 2),
        taxes=round(total_price * 0.15, 2)
    )
    
    return FlightOffer(
        id=str(uuid.uuid4()),
        itineraries=[itinerary],
        price=price,
        airline_code=airline["code"],
        airline_name=airline["name"],
        cabin_class="economy",
        available_seats=random.randint(1, 9)
    )

# Endpoints
@api_router.get("/")
async def root():
    return {"message": "Flight Search API"}

@api_router.post("/flights/search", response_model=List[FlightOffer])
async def search_flights(request: FlightSearchRequest):
    # Validate airport codes
    if request.origin not in AIRPORTS:
        raise HTTPException(status_code=400, detail=f"Invalid origin airport code: {request.origin}")
    if request.destination not in AIRPORTS:
        raise HTTPException(status_code=400, detail=f"Invalid destination airport code: {request.destination}")
    
    # Generate mock flights
    num_flights = random.randint(15, 25)
    flights = []
    
    for i in range(num_flights):
        flight = generate_mock_flight(request.origin, request.destination, request.departure_date, i)
        flights.append(flight)
    
    # Sort by price
    flights.sort(key=lambda x: x.price.total)
    
    # Store search in database
    search_record = {
        "origin": request.origin,
        "destination": request.destination,
        "departure_date": request.departure_date,
        "adults": request.adults,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "results_count": len(flights)
    }
    await db.flight_searches.insert_one(search_record)
    
    return flights

@api_router.post("/flights/filter", response_model=List[FlightOffer])
async def filter_flights(request: FilterRequest):
    filtered = request.flights
    
    # Price filter
    if request.min_price is not None:
        filtered = [f for f in filtered if f.price.total >= request.min_price]
    if request.max_price is not None:
        filtered = [f for f in filtered if f.price.total <= request.max_price]
    
    # Airlines filter
    if request.airlines and len(request.airlines) > 0:
        filtered = [f for f in filtered if f.airline_code in request.airlines]
    
    # Stops filter
    if request.max_stops is not None:
        filtered = [f for f in filtered if f.itineraries[0].stops <= request.max_stops]
    
    # Departure time filter
    if request.departure_time_range:
        start_hour, end_hour = request.departure_time_range
        filtered = [
            f for f in filtered
            if start_hour <= datetime.fromisoformat(f.itineraries[0].segments[0].departure_time).hour <= end_hour
        ]
    
    # Arrival time filter
    if request.arrival_time_range:
        start_hour, end_hour = request.arrival_time_range
        filtered = [
            f for f in filtered
            if start_hour <= datetime.fromisoformat(f.itineraries[0].segments[-1].arrival_time).hour <= end_hour
        ]
    
    return filtered

@api_router.get("/flights/price-trends")
async def get_price_trends(origin: str, destination: str, departure_date: str):
    # Generate mock price trends for 30 days around departure date
    dep_date = datetime.strptime(departure_date, "%Y-%m-%d")
    
    trends = []
    base_price = random.uniform(200, 500)
    
    for i in range(-15, 16):
        date = dep_date + timedelta(days=i)
        # Add some variation to prices
        variation = random.uniform(-0.2, 0.2)
        # Weekend premium
        weekend_premium = 1.15 if date.weekday() in [4, 5, 6] else 1.0
        price = base_price * (1 + variation) * weekend_premium
        
        trends.append({
            "date": date.strftime("%Y-%m-%d"),
            "price": round(price, 2)
        })
    
    return trends

@api_router.get("/airports/search")
async def search_airports(keyword: str):
    keyword = keyword.upper()
    results = []
    
    for code, info in AIRPORTS.items():
        if keyword in code or keyword in info["city"].upper() or keyword in info["name"].upper():
            results.append({
                "code": code,
                "name": info["name"],
                "city": info["city"],
                "country": info["country"]
            })
    
    return results[:10]

@api_router.get("/airlines")
async def get_airlines():
    return AIRLINES

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()