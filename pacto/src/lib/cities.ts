// Top travel destinations — canonical city names used for matching
export const CITIES: string[] = [
  'Amsterdam', 'Athens', 'Bangkok', 'Barcelona', 'Beijing', 'Berlin', 'Bern',
  'Bogotá', 'Brussels', 'Budapest', 'Buenos Aires', 'Bali', 'Bucharest',
  'Cairo', 'Cape Town', 'Cartagena', 'Chiang Mai', 'Chicago', 'Copenhagen',
  'Cusco', 'Delhi', 'Doha', 'Dubai', 'Dublin', 'Edinburgh', 'Florence',
  'Frankfurt', 'Hanoi', 'Havana', 'Helsinki', 'Ho Chi Minh City', 'Hong Kong',
  'Istanbul', 'Jakarta', 'Johannesburg', 'Kathmandu', 'Krakow', 'Kuala Lumpur',
  'Lagos', 'Lima', 'Lisbon', 'Ljubljana', 'London', 'Los Angeles', 'Luang Prabang',
  'Madrid', 'Marrakech', 'Medellín', 'Mexico City', 'Miami', 'Milan', 'Montreal',
  'Moscow', 'Mumbai', 'Munich', 'Nairobi', 'Naples', 'New York', 'Nice',
  'Oslo', 'Paros', 'Paris', 'Phnom Penh', 'Phuket', 'Porto', 'Prague',
  'Reykjavik', 'Rio de Janeiro', 'Rome', 'Saint Petersburg', 'San Francisco',
  'Santiago', 'Santorini', 'São Paulo', 'Sarajevo', 'Seoul', 'Seville',
  'Shanghai', 'Singapore', 'Sofia', 'Stockholm', 'Sydney', 'Taipei',
  'Tallinn', 'Tel Aviv', 'Thessaloniki', 'Tokyo', 'Toronto', 'Tulum',
  'Valencia', 'Vancouver', 'Venice', 'Vienna', 'Vilnius', 'Warsaw', 'Yangon',
  'Zagreb', 'Zurich',
  // Southeast Asia
  'Bali', 'Seminyak', 'Ubud', 'Canggu', 'Koh Samui', 'Koh Tao', 'Koh Phangan',
  'Siem Reap', 'Hoi An', 'Da Nang', 'Nha Trang',
  // Islands & beaches
  'Mykonos', 'Ibiza', 'Tenerife', 'Fuerteventura', 'Canary Islands',
  'Maldives', 'Zanzibar', 'Mauritius', 'Bora Bora', 'Palawan',
  // Latin America
  'Oaxaca', 'Cancun', 'Antigua', 'Quito', 'Montevideo', 'Asunción',
  'La Paz', 'Sucre', 'Arequipa', 'Bariloche', 'Mendoza',
  // Eastern Europe & Balkans
  'Riga', 'Vilnius', 'Tbilisi', 'Yerevan', 'Baku', 'Tashkent',
  'Kotor', 'Dubrovnik', 'Split', 'Mostar', 'Podgorica', 'Ohrid', 'Skopje',
  // Africa
  'Marrakech', 'Fez', 'Casablanca', 'Tunis', 'Accra', 'Dakar', 'Kampala',
  'Addis Ababa', 'Dar es Salaam',
  // Middle East
  'Amman', 'Beirut', 'Muscat', 'Abu Dhabi', 'Riyadh',
  // North America
  'New Orleans', 'Austin', 'Nashville', 'Seattle', 'Portland', 'Denver',
  'Boston', 'Washington DC', 'Las Vegas', 'Havana', 'Quebec City', 'Calgary',
]

// Remove duplicates and sort
const seen = new Set<string>()
export const CITIES_SORTED = CITIES.filter(c => {
  if (seen.has(c)) return false
  seen.add(c)
  return true
}).sort((a, b) => a.localeCompare(b))

export function searchCities(query: string): string[] {
  if (!query.trim()) return []
  const q = query.toLowerCase()
  return CITIES_SORTED.filter(c => c.toLowerCase().startsWith(q)).slice(0, 8)
}
