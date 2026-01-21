import requests
import sys
import json
from datetime import datetime, timedelta

class FlightSearchAPITester:
    def __init__(self, base_url="https://skyquery.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": name,
            "status": "PASS" if success else "FAIL",
            "details": details
        }
        self.test_results.append(result)
        
        status_icon = "✅" if success else "❌"
        print(f"{status_icon} {name}: {details}")
        return success

    def test_root_endpoint(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'N/A')}"
            return self.log_test("API Root Endpoint", success, details)
        except Exception as e:
            return self.log_test("API Root Endpoint", False, f"Error: {str(e)}")

    def test_flight_search(self):
        """Test flight search endpoint with valid data"""
        search_data = {
            "origin": "JFK",
            "destination": "LAX", 
            "departure_date": (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d"),
            "adults": 1,
            "cabin_class": "economy"
        }
        
        try:
            response = requests.post(f"{self.api_url}/flights/search", json=search_data, timeout=15)
            success = response.status_code == 200
            
            if success:
                flights = response.json()
                details = f"Status: {response.status_code}, Found {len(flights)} flights"
                
                # Validate flight structure
                if flights and len(flights) > 0:
                    flight = flights[0]
                    required_fields = ['id', 'itineraries', 'price', 'airline_code', 'airline_name']
                    missing_fields = [field for field in required_fields if field not in flight]
                    if missing_fields:
                        details += f", Missing fields: {missing_fields}"
                        success = False
                    else:
                        details += f", Valid flight structure"
                else:
                    details += ", No flights returned"
                    success = False
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
                
            return self.log_test("Flight Search - Valid Request", success, details)
        except Exception as e:
            return self.log_test("Flight Search - Valid Request", False, f"Error: {str(e)}")

    def test_flight_search_invalid_airport(self):
        """Test flight search with invalid airport codes"""
        search_data = {
            "origin": "XXX",
            "destination": "YYY",
            "departure_date": (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d"),
            "adults": 1
        }
        
        try:
            response = requests.post(f"{self.api_url}/flights/search", json=search_data, timeout=10)
            success = response.status_code == 400
            details = f"Status: {response.status_code}"
            if success:
                error_data = response.json()
                details += f", Error: {error_data.get('detail', 'N/A')}"
            return self.log_test("Flight Search - Invalid Airport", success, details)
        except Exception as e:
            return self.log_test("Flight Search - Invalid Airport", False, f"Error: {str(e)}")

    def test_flight_filter(self):
        """Test flight filtering endpoint"""
        # First get some flights
        search_data = {
            "origin": "JFK",
            "destination": "LHR",
            "departure_date": (datetime.now() + timedelta(days=10)).strftime("%Y-%m-%d"),
            "adults": 1
        }
        
        try:
            # Get flights first
            search_response = requests.post(f"{self.api_url}/flights/search", json=search_data, timeout=15)
            if search_response.status_code != 200:
                return self.log_test("Flight Filter", False, "Failed to get flights for filtering")
            
            flights = search_response.json()
            if not flights:
                return self.log_test("Flight Filter", False, "No flights to filter")
            
            # Test filtering
            filter_data = {
                "flights": flights,
                "max_price": 500,
                "max_stops": 1,
                "airlines": ["AA", "BA"]
            }
            
            response = requests.post(f"{self.api_url}/flights/filter", json=filter_data, timeout=10)
            success = response.status_code == 200
            
            if success:
                filtered_flights = response.json()
                details = f"Status: {response.status_code}, Filtered from {len(flights)} to {len(filtered_flights)} flights"
                
                # Validate filtering worked
                if filtered_flights:
                    for flight in filtered_flights[:3]:  # Check first 3
                        if flight['price']['total'] > 500:
                            details += f", Price filter failed: ${flight['price']['total']}"
                            success = False
                            break
                        if flight['itineraries'][0]['stops'] > 1:
                            details += f", Stops filter failed: {flight['itineraries'][0]['stops']} stops"
                            success = False
                            break
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
                
            return self.log_test("Flight Filter", success, details)
        except Exception as e:
            return self.log_test("Flight Filter", False, f"Error: {str(e)}")

    def test_price_trends(self):
        """Test price trends endpoint"""
        try:
            params = {
                "origin": "JFK",
                "destination": "LAX",
                "departure_date": (datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d")
            }
            
            response = requests.get(f"{self.api_url}/flights/price-trends", params=params, timeout=10)
            success = response.status_code == 200
            
            if success:
                trends = response.json()
                details = f"Status: {response.status_code}, Got {len(trends)} price points"
                
                # Validate trend structure
                if trends and len(trends) > 0:
                    trend = trends[0]
                    if 'date' in trend and 'price' in trend:
                        details += f", Valid trend structure"
                    else:
                        details += f", Invalid trend structure"
                        success = False
                else:
                    details += ", No trends returned"
                    success = False
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
                
            return self.log_test("Price Trends", success, details)
        except Exception as e:
            return self.log_test("Price Trends", False, f"Error: {str(e)}")

    def test_airport_search(self):
        """Test airport search endpoint"""
        try:
            params = {"keyword": "new"}
            response = requests.get(f"{self.api_url}/airports/search", params=params, timeout=10)
            success = response.status_code == 200
            
            if success:
                airports = response.json()
                details = f"Status: {response.status_code}, Found {len(airports)} airports"
                
                # Validate airport structure
                if airports and len(airports) > 0:
                    airport = airports[0]
                    required_fields = ['code', 'name', 'city', 'country']
                    missing_fields = [field for field in required_fields if field not in airport]
                    if missing_fields:
                        details += f", Missing fields: {missing_fields}"
                        success = False
                    else:
                        details += f", Valid airport structure"
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
                
            return self.log_test("Airport Search", success, details)
        except Exception as e:
            return self.log_test("Airport Search", False, f"Error: {str(e)}")

    def test_airlines_endpoint(self):
        """Test airlines endpoint"""
        try:
            response = requests.get(f"{self.api_url}/airlines", timeout=10)
            success = response.status_code == 200
            
            if success:
                airlines = response.json()
                details = f"Status: {response.status_code}, Got {len(airlines)} airlines"
                
                # Validate airline structure
                if airlines and len(airlines) > 0:
                    airline = airlines[0]
                    if 'code' in airline and 'name' in airline:
                        details += f", Valid airline structure"
                    else:
                        details += f", Invalid airline structure"
                        success = False
            else:
                details = f"Status: {response.status_code}, Error: {response.text}"
                
            return self.log_test("Airlines Endpoint", success, details)
        except Exception as e:
            return self.log_test("Airlines Endpoint", False, f"Error: {str(e)}")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Flight Search API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Run all tests
        self.test_root_endpoint()
        self.test_flight_search()
        self.test_flight_search_invalid_airport()
        self.test_flight_filter()
        self.test_price_trends()
        self.test_airport_search()
        self.test_airlines_endpoint()
        
        # Print summary
        print("=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            print("⚠️  Some backend tests failed")
            failed_tests = [r for r in self.test_results if r['status'] == 'FAIL']
            for test in failed_tests:
                print(f"   - {test['test']}: {test['details']}")
            return False

def main():
    tester = FlightSearchAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())