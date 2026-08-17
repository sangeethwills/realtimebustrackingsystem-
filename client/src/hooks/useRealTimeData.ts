import { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Bus, Route, Stop, BusLocation, EstimatedArrival, BusWithLocation } from '../types';

// Mock data for Tamil Nadu bus tracking system
const mockBuses: Bus[] = [
  {
    id: '1',
    bus_number: 'TN-101',
    license_plate: 'TN-01-AB-1234',
    capacity: 50,
    route_id: 'route-1',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    bus_number: 'TN-102',
    license_plate: 'TN-01-CD-5678',
    capacity: 45,
    route_id: 'route-2',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    bus_number: 'TN-201',
    license_plate: 'TN-02-EF-9012',
    capacity: 40,
    route_id: 'route-1',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '4',
    bus_number: 'TN-301',
    license_plate: 'TN-03-GH-3456',
    capacity: 55,
    route_id: 'route-3',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '5',
    bus_number: 'TN-401',
    license_plate: 'TN-04-IJ-7890',
    capacity: 48,
    route_id: 'route-4',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '6',
    bus_number: 'TN-501',
    license_plate: 'TN-05-KL-2468',
    capacity: 42,
    route_id: 'route-5',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '7',
    bus_number: 'TN-601',
    license_plate: 'TN-06-MN-1357',
    capacity: 60,
    route_id: 'route-6',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: '8',
    bus_number: 'TN-202',
    license_plate: 'TN-02-OP-9753',
    capacity: 38,
    route_id: 'route-2',
    is_active: true,
    created_at: new Date().toISOString()
  }
];

const mockRoutes: Route[] = [
  {
    id: 'route-1',
    route_number: '1A',
    route_name: 'Chennai Central to Airport Express',
    start_location: 'Chennai Central Railway Station',
    end_location: 'Chennai International Airport',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'route-2',
    route_number: '2B',
    route_name: 'Madurai Heritage Circuit',
    start_location: 'Madurai Junction',
    end_location: 'Meenakshi Temple',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'route-3',
    route_number: '3C',
    route_name: 'Coimbatore Tech Corridor',
    start_location: 'Coimbatore Railway Station',
    end_location: 'Coimbatore Airport',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'route-4',
    route_number: '4D',
    route_name: 'Trichy Temple Tour',
    start_location: 'Trichy Railway Station',
    end_location: 'Srirangam Temple',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'route-5',
    route_number: '5E',
    route_name: 'Salem Industrial Route',
    start_location: 'Salem Bus Stand',
    end_location: 'Salem Railway Station',
    is_active: true,
    created_at: new Date().toISOString()
  },
  {
    id: 'route-6',
    route_number: '6F',
    route_name: 'Tirunelveli Coastal Express',
    start_location: 'Tirunelveli Junction',
    end_location: 'Kanyakumari',
    is_active: true,
    created_at: new Date().toISOString()
  }
];

const mockStops: Stop[] = [
  // Route 1: Chennai Central to Airport Express
  {
    id: 'stop-1',
    stop_name: 'Chennai Central',
    latitude: 13.0827,
    longitude: 80.2707,
    stop_order: 1,
    route_id: 'route-1',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-2',
    stop_name: 'Egmore',
    latitude: 13.0760,
    longitude: 80.2600,
    stop_order: 2,
    route_id: 'route-1',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-3',
    stop_name: 'T. Nagar',
    latitude: 13.0418,
    longitude: 80.2341,
    stop_order: 3,
    route_id: 'route-1',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-4',
    stop_name: 'Guindy',
    latitude: 13.0067,
    longitude: 80.2206,
    stop_order: 4,
    route_id: 'route-1',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-5',
    stop_name: 'Chennai Airport',
    latitude: 12.9941,
    longitude: 80.1709,
    stop_order: 5,
    route_id: 'route-1',
    created_at: new Date().toISOString()
  },
  // Route 2: Madurai Heritage Circuit
  {
    id: 'stop-6',
    stop_name: 'Madurai Junction',
    latitude: 9.9252,
    longitude: 78.1198,
    stop_order: 1,
    route_id: 'route-2',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-7',
    stop_name: 'Madurai Bus Stand',
    latitude: 9.9200,
    longitude: 78.1150,
    stop_order: 2,
    route_id: 'route-2',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-8',
    stop_name: 'Meenakshi Temple',
    latitude: 9.9197,
    longitude: 78.1194,
    stop_order: 3,
    route_id: 'route-2',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-9',
    stop_name: 'Thirumalai Nayak Palace',
    latitude: 9.9150,
    longitude: 78.1250,
    stop_order: 4,
    route_id: 'route-2',
    created_at: new Date().toISOString()
  },
  // Route 3: Coimbatore Tech Corridor
  {
    id: 'stop-10',
    stop_name: 'Coimbatore Railway Station',
    latitude: 11.0168,
    longitude: 76.9558,
    stop_order: 1,
    route_id: 'route-3',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-11',
    stop_name: 'Coimbatore Bus Stand',
    latitude: 11.0200,
    longitude: 76.9600,
    stop_order: 2,
    route_id: 'route-3',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-12',
    stop_name: 'Coimbatore Airport',
    latitude: 11.0300,
    longitude: 77.0434,
    stop_order: 3,
    route_id: 'route-3',
    created_at: new Date().toISOString()
  },
  // Route 4: Trichy Temple Tour
  {
    id: 'stop-13',
    stop_name: 'Trichy Railway Station',
    latitude: 10.7905,
    longitude: 78.7047,
    stop_order: 1,
    route_id: 'route-4',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-14',
    stop_name: 'Rock Fort Temple',
    latitude: 10.8269,
    longitude: 78.6928,
    stop_order: 2,
    route_id: 'route-4',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-15',
    stop_name: 'Srirangam Temple',
    latitude: 10.8628,
    longitude: 78.6915,
    stop_order: 3,
    route_id: 'route-4',
    created_at: new Date().toISOString()
  },
  // Route 5: Salem Industrial Route
  {
    id: 'stop-16',
    stop_name: 'Salem Bus Stand',
    latitude: 11.6643,
    longitude: 78.1460,
    stop_order: 1,
    route_id: 'route-5',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-17',
    stop_name: 'Salem Railway Station',
    latitude: 11.6643,
    longitude: 78.1460,
    stop_order: 2,
    route_id: 'route-5',
    created_at: new Date().toISOString()
  },
  // Route 6: Tirunelveli Coastal Express
  {
    id: 'stop-18',
    stop_name: 'Tirunelveli Junction',
    latitude: 8.7139,
    longitude: 77.7567,
    stop_order: 1,
    route_id: 'route-6',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-19',
    stop_name: 'Nagercoil',
    latitude: 8.1773,
    longitude: 77.4343,
    stop_order: 2,
    route_id: 'route-6',
    created_at: new Date().toISOString()
  },
  {
    id: 'stop-20',
    stop_name: 'Kanyakumari',
    latitude: 8.0883,
    longitude: 77.5385,
    stop_order: 3,
    route_id: 'route-6',
    created_at: new Date().toISOString()
  }
];

const mockBusLocations: BusLocation[] = [
  {
    id: 'loc-1',
    bus_id: '1',
    latitude: 13.0418, // Between Chennai Central and T. Nagar
    longitude: 80.2341,
    speed: 35.5,
    heading: 180,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-2',
    bus_id: '2',
    latitude: 9.9200, // Between Madurai Junction and Bus Stand
    longitude: 78.1150,
    speed: 28.0,
    heading: 90,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-3',
    bus_id: '3',
    latitude: 13.0067, // At Guindy stop
    longitude: 80.2206,
    speed: 0.0,
    heading: 0,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-4',
    bus_id: '4',
    latitude: 11.0200, // Between Railway Station and Bus Stand
    longitude: 76.9600,
    speed: 42.3,
    heading: 270,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-5',
    bus_id: '5',
    latitude: 10.8269, // At Rock Fort Temple
    longitude: 78.6928,
    speed: 0.0,
    heading: 0,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-6',
    bus_id: '6',
    latitude: 11.6643, // At Salem Bus Stand
    longitude: 78.1460,
    speed: 0.0,
    heading: 0,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-7',
    bus_id: '7',
    latitude: 8.1773, // At Nagercoil
    longitude: 77.4343,
    speed: 0.0,
    heading: 0,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: 'loc-8',
    bus_id: '8',
    latitude: 9.9197, // At Meenakshi Temple
    longitude: 78.1194,
    speed: 0.0,
    heading: 0,
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  }
];

export function useRealTimeData() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [busLocations, setBusLocations] = useState<BusLocation[]>([]);
  const [estimatedArrivals, setEstimatedArrivals] = useState<EstimatedArrival[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper function to generate unique IDs
  const generateId = () => Math.random().toString(36).substr(2, 9);

  useEffect(() => {
    // Check if Firebase is available (not using demo credentials)
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    const isFirebaseAvailable = db && !isDemoMode;

    if (!isFirebaseAvailable) {
      // Use mock data for development
      console.log('Using mock data for development - Firebase not available');
      setBuses(mockBuses);
      setRoutes(mockRoutes);
      setStops(mockStops);
      setBusLocations(mockBusLocations);
      setEstimatedArrivals([]);
      setLoading(false);
      return;
    }

    // Set up real-time listeners for all collections
    try {
      if (!db) throw new Error('Database not available');
      
      const busesQuery = query(collection(db, 'buses'), orderBy('bus_number'));
      const routesQuery = query(collection(db, 'routes'), orderBy('route_number'));
      const stopsQuery = query(collection(db, 'stops'), orderBy('stop_order'));
      const locationsQuery = query(collection(db, 'bus_locations'), orderBy('timestamp', 'desc'));
      const arrivalsQuery = query(collection(db, 'estimated_arrivals'), orderBy('estimated_time'));

      const unsubscribeBuses = onSnapshot(busesQuery, (snapshot) => {
        const busesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Bus[];
        setBuses(busesData);
        setLoading(false);
      });

      const unsubscribeRoutes = onSnapshot(routesQuery, (snapshot) => {
        const routesData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Route[];
        setRoutes(routesData);
      });

      const unsubscribeStops = onSnapshot(stopsQuery, (snapshot) => {
        const stopsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Stop[];
        setStops(stopsData);
      });

      const unsubscribeLocations = onSnapshot(locationsQuery, (snapshot) => {
        const locationsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as BusLocation[];
        setBusLocations(locationsData);
      });

      const unsubscribeArrivals = onSnapshot(arrivalsQuery, (snapshot) => {
        const arrivalsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as EstimatedArrival[];
        setEstimatedArrivals(arrivalsData);
      });

      return () => {
        unsubscribeBuses();
        unsubscribeRoutes();
        unsubscribeStops();
        unsubscribeLocations();
        unsubscribeArrivals();
      };
    } catch (error) {
      console.warn('Firebase connection failed, using mock data:', error);
      // Fallback to mock data
      setBuses(mockBuses);
      setRoutes(mockRoutes);
      setStops(mockStops);
      setBusLocations(mockBusLocations);
      setEstimatedArrivals([]);
      setLoading(false);
    }
  }, []);

  const getBusesWithLocations = (): BusWithLocation[] => {
    return buses.map(bus => {
      const latestLocation = busLocations
        .filter(loc => loc.bus_id === bus.id)
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

      return {
        ...bus,
        location: latestLocation || null
      };
    });
  };

  const addBus = async (bus: Partial<Bus>) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Adding bus:', bus);
      const newBus: Bus = {
        id: generateId(),
        bus_number: bus.bus_number || '',
        license_plate: bus.license_plate || '',
        capacity: bus.capacity || 50,
        route_id: bus.route_id || '',
        is_active: bus.is_active ?? true,
        created_at: new Date().toISOString()
      };
      setBuses(prev => [...prev, newBus]);
      return;
    }
    try {
      await addDoc(collection(db, 'buses'), {
        ...bus,
        created_at: serverTimestamp()
      });
    } catch (error) {
      console.error('Error adding bus:', error);
    }
  };

  const updateBus = async (id: string, updates: Partial<Bus>) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Updating bus:', id, updates);
      setBuses(prev => prev.map(bus => 
        bus.id === id ? { ...bus, ...updates } : bus
      ));
      return;
    }
    try {
      const busRef = doc(db, 'buses', id);
      await updateDoc(busRef, updates);
    } catch (error) {
      console.error('Error updating bus:', error);
    }
  };

  const deleteBus = async (id: string) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Deleting bus:', id);
      setBuses(prev => prev.filter(bus => bus.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'buses', id));
    } catch (error) {
      console.error('Error deleting bus:', error);
    }
  };

  const addRoute = async (route: Partial<Route>) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Adding route:', route);
      const newRoute: Route = {
        id: generateId(),
        route_number: route.route_number || '',
        route_name: route.route_name || '',
        start_location: route.start_location || '',
        end_location: route.end_location || '',
        is_active: route.is_active ?? true,
        created_at: new Date().toISOString()
      };
      setRoutes(prev => [...prev, newRoute]);
      return;
    }
    try {
      await addDoc(collection(db, 'routes'), {
        ...route,
        created_at: serverTimestamp()
      });
    } catch (error) {
      console.error('Error adding route:', error);
    }
  };

  const addStop = async (stop: Partial<Stop>) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Adding stop:', stop);
      const newStop: Stop = {
        id: generateId(),
        stop_name: stop.stop_name || '',
        latitude: stop.latitude || 0,
        longitude: stop.longitude || 0,
        stop_order: stop.stop_order || 1,
        route_id: stop.route_id || '',
        created_at: new Date().toISOString()
      };
      setStops(prev => [...prev, newStop]);
      return;
    }
    try {
      await addDoc(collection(db, 'stops'), {
        ...stop,
        created_at: serverTimestamp()
      });
    } catch (error) {
      console.error('Error adding stop:', error);
    }
  };

  const addBusLocation = async (location: Partial<BusLocation>) => {
    const isDemoMode = !import.meta.env.VITE_FIREBASE_API_KEY || 
                       import.meta.env.VITE_FIREBASE_API_KEY === "demo-api-key" ||
                       import.meta.env.VITE_FIREBASE_API_KEY === "your_api_key_here";
    
    if (!db || isDemoMode) {
      console.log('Mock mode: Location would be added:', location);
      return;
    }
    try {
      await addDoc(collection(db, 'bus_locations'), {
        ...location,
        created_at: serverTimestamp()
      });
    } catch (error) {
      console.error('Error adding location:', error);
    }
  };

  return {
    buses: getBusesWithLocations(),
    routes,
    stops,
    estimatedArrivals,
    loading,
    addBus,
    updateBus,
    deleteBus,
    addRoute,
    addStop,
    addBusLocation
  };
}

