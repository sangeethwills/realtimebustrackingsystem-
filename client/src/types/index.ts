export interface Route {
  id: string;
  route_number: string;
  route_name: string;
  start_location: string;
  end_location: string;
  is_active: boolean;
  created_at: string;
}

export interface Stop {
  id: string;
  stop_name: string;
  latitude: number;
  longitude: number;
  stop_order: number;
  route_id: string;
  created_at: string;
}

export interface Bus {
  id: string;
  bus_number: string;
  license_plate: string;
  capacity: number;
  route_id: string | null;
  is_active: boolean;
  created_at: string;
  route?: Route;
}

export interface BusLocation {
  id: string;
  bus_id: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
  created_at: string;
}

export interface EstimatedArrival {
  id: string;
  bus_id: string;
  stop_id: string;
  estimated_time: string;
  actual_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusWithLocation extends Bus {
  location: BusLocation | null;
}
