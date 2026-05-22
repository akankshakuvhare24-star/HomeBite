/**
 * Delivery Partner Simulation Engine
 * 
 * Generates simulated delivery partner movement along a smooth curve
 * from kitchen to customer location for the live tracking map.
 */

// Delivery partner names pool (Indian names)
const PARTNER_NAMES = [
  "Ravi Kumar", "Suresh Yadav", "Amit Sharma", "Deepak Singh",
  "Vijay Patil", "Rahul Verma", "Manoj Gupta", "Sandeep Joshi",
  "Kiran Thakur", "Pradeep Nair"
];

const PARTNER_PHONES = [
  "+91 98765 43210", "+91 87654 32109", "+91 76543 21098",
  "+91 95432 10987", "+91 84321 09876", "+91 93210 98765",
  "+91 82109 87654", "+91 91098 76543", "+91 80987 65432",
  "+91 99876 54321"
];

export interface DeliveryPartner {
  name: string;
  phone: string;
  avatarUrl: string;
  vehicleType: "bike" | "scooter";
  rating: number;
}

export interface SimulatedPosition {
  lat: number;
  lng: number;
  bearing: number; // degrees, 0 = north
  progress: number; // 0-1
}

/**
 * Generate a random delivery partner
 */
export function generateDeliveryPartner(): DeliveryPartner {
  const idx = Math.floor(Math.random() * PARTNER_NAMES.length);
  return {
    name: PARTNER_NAMES[idx],
    phone: PARTNER_PHONES[idx],
    avatarUrl: `https://i.pravatar.cc/80?img=${20 + idx}`,
    vehicleType: Math.random() > 0.5 ? "bike" : "scooter",
    rating: 4.2 + Math.random() * 0.7,
  };
}

/**
 * Generate intermediate GPS positions along a bezier curve from origin to destination.
 * The curve adds a slight arc for visual realism (real roads aren't straight lines).
 */
export function generateRoute(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  numPoints: number = 60
): SimulatedPosition[] {
  const positions: SimulatedPosition[] = [];

  // Control point for quadratic bezier (offset perpendicular to the line)
  const midLat = (originLat + destLat) / 2;
  const midLng = (originLng + destLng) / 2;
  const perpOffset = 0.003; // ~300m perpendicular offset for curve
  const controlLat = midLat + perpOffset;
  const controlLng = midLng - perpOffset;

  for (let i = 0; i <= numPoints; i++) {
    const t = i / numPoints;
    
    // Quadratic bezier interpolation
    const lat = (1 - t) * (1 - t) * originLat + 2 * (1 - t) * t * controlLat + t * t * destLat;
    const lng = (1 - t) * (1 - t) * originLng + 2 * (1 - t) * t * controlLng + t * t * destLng;

    // Calculate bearing to next point
    let bearing = 0;
    if (i < numPoints) {
      const nextT = (i + 1) / numPoints;
      const nextLat = (1 - nextT) * (1 - nextT) * originLat + 2 * (1 - nextT) * nextT * controlLat + nextT * nextT * destLat;
      const nextLng = (1 - nextT) * (1 - nextT) * originLng + 2 * (1 - nextT) * nextT * controlLng + nextT * nextT * destLng;
      bearing = calculateBearing(lat, lng, nextLat, nextLng);
    }

    positions.push({ lat, lng, bearing, progress: t });
  }

  return positions;
}

/**
 * Calculate bearing between two points in degrees
 */
function calculateBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const y = Math.sin(dLng) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
            Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLng);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

/**
 * Calculate estimated delivery time in minutes based on status and distance
 */
export function calculateETA(
  status: string,
  prepTimeMin: number = 25,
  distanceKm: number = 3
): number {
  const deliveryTimeMin = Math.max(8, distanceKm * 4); // ~15km/h avg speed in city
  
  switch (status) {
    case "pending": return prepTimeMin + deliveryTimeMin + 5;
    case "accepted": return prepTimeMin + deliveryTimeMin;
    case "preparing": return Math.max(5, prepTimeMin - 10) + deliveryTimeMin;
    case "ready": return deliveryTimeMin + 2;
    case "picked_up": return deliveryTimeMin;
    case "delivered": return 0;
    default: return prepTimeMin + deliveryTimeMin;
  }
}

/**
 * Calculate distance between two GPS coordinates in km (Haversine formula)
 */
export function calculateDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Default coordinates (Mumbai center area) for demo
export const DEFAULT_KITCHEN_COORDS = { lat: 19.0760, lng: 72.8777 };
export const DEFAULT_CUSTOMER_COORDS = { lat: 19.0890, lng: 72.8900 };
