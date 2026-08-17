import { useEffect, useRef, useState } from 'react';
import { BusWithLocation, Stop, Route as RouteType } from '../types';

interface SatelliteMapViewProps {
  buses: BusWithLocation[];
  stops: Stop[];
  routes: RouteType[];
  selectedBusId?: string | null;
  selectedRouteId?: string | null;
  onBusSelect?: (busId: string) => void;
  onRouteSelect?: (routeId: string) => void;
}

export function SatelliteMapView({ 
  buses, 
  stops, 
  routes, 
  selectedBusId, 
  selectedRouteId,
  onBusSelect, 
  onRouteSelect 
}: SatelliteMapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const busTrailsRef = useRef<any[]>([]);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [isRoutePanelMinimized, setIsRoutePanelMinimized] = useState(false);
  const [isBusTrackingMode, setIsBusTrackingMode] = useState(false);
  const [isBusTrackingPanelMinimized, setIsBusTrackingPanelMinimized] = useState(false);
  const [trackedBus, setTrackedBus] = useState<any>(null);

  // Tamil Nadu center coordinates (Chennai)
  const tamilNaduCenter: [number, number] = [13.0827, 80.2707];
  const isWithinTamilNadu = (lat: number, lng: number) => lat >= 8.0 && lat <= 13.6 && lng >= 76.0 && lng <= 80.6;

  // Helper function to get route colors
  const getRouteColor = (routeId: string): string => {
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];
    const index = routeId.split('-').pop() ? parseInt(routeId.split('-').pop()!) : 0;
    return colors[index % colors.length];
  };


  // Helper function to get bus status
  const getBusStatus = (speed: number): { status: string; color: string } => {
    if (speed === 0) {
      return { status: 'Stopped', color: '#ef4444' };
    } else if (speed < 20) {
      return { status: 'Slow', color: '#f59e0b' };
    } else if (speed < 40) {
      return { status: 'Normal', color: '#10b981' };
    } else {
      return { status: 'Fast', color: '#3b82f6' };
    }
  };

  // Helper function to get bus direction
  const getBusDirection = (heading: number): string => {
    if (heading >= 337.5 || heading < 22.5) return 'North';
    if (heading >= 22.5 && heading < 67.5) return 'Northeast';
    if (heading >= 67.5 && heading < 112.5) return 'East';
    if (heading >= 112.5 && heading < 157.5) return 'Southeast';
    if (heading >= 157.5 && heading < 202.5) return 'South';
    if (heading >= 202.5 && heading < 247.5) return 'Southwest';
    if (heading >= 247.5 && heading < 292.5) return 'West';
    if (heading >= 292.5 && heading < 337.5) return 'Northwest';
    return 'Unknown';
  };

  // Helper function to get next stop
  const getNextStop = (bus: any, stops: any[]): any => {
    if (!bus.route_id) return null;
    
    const routeStops = stops
      .filter(stop => stop.route_id === bus.route_id)
      .sort((a, b) => a.stop_order - b.stop_order);
    
    if (routeStops.length === 0) return null;
    
    // Find the closest stop to current bus location
    let closestStopIndex = 0;
    let minDistance = Infinity;
    
    routeStops.forEach((stop, index) => {
      const distance = Math.sqrt(
        Math.pow(bus.location.latitude - stop.latitude, 2) +
        Math.pow(bus.location.longitude - stop.longitude, 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        closestStopIndex = index;
      }
    });
    
    // Return next stop (or last stop if at the end)
    return routeStops[Math.min(closestStopIndex + 1, routeStops.length - 1)];
  };

  // Helper function to get estimated arrival time
  const getEstimatedArrival = (bus: any, nextStop: any): string | null => {
    if (!nextStop || !bus.location) return null;
    
    const distance = Math.sqrt(
      Math.pow(bus.location.latitude - nextStop.latitude, 2) +
      Math.pow(bus.location.longitude - nextStop.longitude, 2)
    ) * 111; // Convert to km (rough approximation)
    
    if (bus.location.speed === 0) return 'Stopped';
    
    const timeInMinutes = (distance / bus.location.speed) * 60;
    
    if (timeInMinutes < 1) return 'Arriving now';
    if (timeInMinutes < 60) return `${Math.round(timeInMinutes)} min`;
    
    const hours = Math.floor(timeInMinutes / 60);
    const minutes = Math.round(timeInMinutes % 60);
    return `${hours}h ${minutes}m`;
  };

  // Handle bus selection and tracking
  const handleBusSelect = (busId: string) => {
    const bus = buses.find(b => b.id === busId);
    if (bus) {
      setTrackedBus(bus);
      setIsBusTrackingMode(true);
      if (onBusSelect) {
        onBusSelect(busId);
      }
      
      // Center map on selected bus
      if (mapInstanceRef.current && bus.location) {
        mapInstanceRef.current.setView([bus.location.latitude, bus.location.longitude], 15);
      }
    }
  };

  // Exit tracking mode
  const exitTrackingMode = () => {
    setIsBusTrackingMode(false);
    setTrackedBus(null);
    if (onBusSelect) {
      onBusSelect('');
    }
  };

  useEffect(() => {
    if (!mapRef.current || mapLoaded) return;

    // Dynamically import Leaflet
    const loadLeaflet = async () => {
      const L = await import('leaflet');
      
      // Fix for default markers in Leaflet with Vite
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });

      // Create map with satellite tiles
      const map = L.map(mapRef.current!, {
        center: tamilNaduCenter,
        zoom: 8,
        zoomControl: true
      });

      // Add satellite tile layer
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
      }).addTo(map);

      // Add street map overlay (optional)
      const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      });

      // Add layer control
      const baseMaps = {
        "Satellite": L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: '© Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
        }),
        "Street": streetLayer
      };

      L.control.layers(baseMaps).addTo(map);

      mapInstanceRef.current = map;
      setMapLoaded(true);
    };

    loadLeaflet();
  }, [mapLoaded]);

  // Update markers when data changes
  useEffect(() => {
    if (!mapInstanceRef.current || !mapLoaded) return;

    // Dynamically import Leaflet for marker updates
    import('leaflet').then(L => {
    
    // Clear existing markers, polylines, and trails
    markersRef.current.forEach(marker => {
      mapInstanceRef.current.removeLayer(marker);
    });
    markersRef.current = [];

    polylinesRef.current.forEach(polyline => {
      mapInstanceRef.current.removeLayer(polyline);
    });
    polylinesRef.current = [];

    busTrailsRef.current.forEach(trail => {
      mapInstanceRef.current.removeLayer(trail);
    });
    busTrailsRef.current = [];

    // Filter stops by selected route
    const filteredStops = selectedRouteId 
      ? stops.filter(stop => stop.route_id === selectedRouteId)
      : stops;

    // Add stop markers (filtered & validated within Tamil Nadu)
    filteredStops.forEach(stop => {
      if (!isWithinTamilNadu(stop.latitude, stop.longitude)) return;
      const stopIcon = L.divIcon({
        className: 'custom-stop-marker',
        html: `<div style="
          width: 12px;
          height: 12px;
          background-color: #3b82f6;
          border: 2px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      });

      const marker = L.marker([stop.latitude, stop.longitude], { icon: stopIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup(`
          <div class="p-2">
            <h3 class="font-semibold text-blue-600">${stop.stop_name}</h3>
            <p class="text-sm text-gray-600">Stop Order: ${stop.stop_order}</p>
            <p class="text-xs text-gray-500">${stop.latitude.toFixed(4)}, ${stop.longitude.toFixed(4)}</p>
          </div>
        `);

      markersRef.current.push(marker);
    });

    // Draw route polylines
    const routesToShow = selectedRouteId ? [selectedRouteId] : routes.map(r => r.id);
    
    routesToShow.forEach(routeId => {
      const routeStops = stops
        .filter(stop => stop.route_id === routeId)
        .sort((a, b) => a.stop_order - b.stop_order);
      
      if (routeStops.length > 1) {
        const route = routes.find(r => r.id === routeId);
        const isSelectedRoute = selectedRouteId && selectedRouteId === routeId;
        const routeColor = isSelectedRoute ? '#16a34a' : getRouteColor(routeId);
        const weight = isSelectedRoute ? 5 : 4;
        const opacity = isSelectedRoute ? 0.9 : 0.7;
        const dashArray = isSelectedRoute ? undefined : '10, 10';
        
        const polyline = L.polyline(
          routeStops.map(stop => [stop.latitude, stop.longitude] as [number, number]),
          {
            color: routeColor,
            weight,
            opacity,
            dashArray
          }
        ).addTo(mapInstanceRef.current);

        // Add route label at the middle of the route
        const midIndex = Math.floor(routeStops.length / 2);
        const midStop = routeStops[midIndex];
        const routeLabel = L.marker([midStop.latitude, midStop.longitude], {
          icon: L.divIcon({
            className: 'route-label',
            html: `<div style="
              background: ${routeColor};
              color: white;
              padding: 4px 8px;
              border-radius: 4px;
              font-size: 12px;
              font-weight: bold;
              text-align: center;
              box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            ">${route?.route_number || 'Route'}</div>`,
            iconSize: [60, 20],
            iconAnchor: [30, 10]
          })
        }).addTo(mapInstanceRef.current);

        polylinesRef.current.push(polyline, routeLabel);
      }
    });

    // Add bus markers
    buses.forEach(bus => {
      if (!bus.location) return;

      const isSelected = selectedBusId === bus.id;
      const busStatus = getBusStatus(bus.location.speed);
      const busDirection = getBusDirection(bus.location.heading);
      
      const busIcon = L.divIcon({
        className: 'custom-bus-marker',
        html: `<div style="
          width: ${isSelected ? '32px' : '28px'};
          height: ${isSelected ? '16px' : '14px'};
          background: linear-gradient(135deg, #dc2626, #ef4444);
          border: 2px solid white;
          border-radius: 8px;
          box-shadow: 0 3px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: ${isSelected ? '10px' : '8px'};
          position: relative;
          transform: rotate(${bus.location.heading}deg);
          transition: all 0.3s ease;
        ">
          <div style="
            display: flex;
            align-items: center;
            gap: 2px;
            font-size: ${isSelected ? '12px' : '10px'};
          ">
            <span>🚌</span>
            <span style="font-size: ${isSelected ? '8px' : '7px'}; font-weight: bold;">${bus.bus_number.split('-').pop()}</span>
          </div>
          ${isSelected ? `<div style="
            position: absolute;
            top: -6px;
            right: -6px;
            width: 8px;
            height: 8px;
            background-color: ${busStatus.color};
            border-radius: 50%;
            border: 2px solid white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          "></div>` : ''}
          <div style="
            position: absolute;
            top: -2px;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 4px solid transparent;
            border-right: 4px solid transparent;
            border-bottom: 6px solid #dc2626;
          "></div>
        </div>`,
        iconSize: [isSelected ? 32 : 28, isSelected ? 16 : 14],
        iconAnchor: [isSelected ? 16 : 14, isSelected ? 8 : 7]
      });

      const route = routes.find(r => r.id === bus.route_id);
      const nextStop = getNextStop(bus, stops);
      const estimatedArrival = getEstimatedArrival(bus, nextStop);
      
      const marker = L.marker([bus.location.latitude, bus.location.longitude], { icon: busIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup(`
          <div class="p-4 min-w-[220px] bg-white rounded-lg shadow-lg">
            <div class="flex items-center gap-3 mb-3">
              <div style="
                width: 24px;
                height: 12px;
                background: linear-gradient(135deg, #dc2626, #ef4444);
                border-radius: 6px;
                display: flex;
                align-items: center;
                justify-content: center;
                transform: rotate(${bus.location.heading}deg);
              ">
                <span style="font-size: 8px;">🚌</span>
              </div>
              <h3 class="font-bold text-red-600 text-lg">${bus.bus_number}</h3>
              <div class="w-3 h-3 rounded-full" style="background-color: ${busStatus.color};"></div>
            </div>
            <div class="space-y-2 text-sm">
              <div class="bg-red-50 p-2 rounded">
                <p class="text-red-700 font-semibold"><strong>Route:</strong> ${route?.route_name || 'Unknown'}</p>
                <p class="text-red-600"><strong>Direction:</strong> ${busDirection}</p>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <p class="text-gray-600"><strong>Plate:</strong> ${bus.license_plate}</p>
                <p class="text-gray-600"><strong>Capacity:</strong> ${bus.capacity}</p>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <p class="text-gray-600"><strong>Speed:</strong> ${bus.location.speed.toFixed(1)} km/h</p>
                <p class="text-gray-600"><strong>Status:</strong> ${busStatus.status}</p>
              </div>
              ${nextStop ? `
                <div class="bg-blue-50 p-2 rounded">
                  <p class="text-blue-700"><strong>Next Stop:</strong> ${nextStop.stop_name}</p>
                  ${estimatedArrival ? `<p class="text-orange-600"><strong>ETA:</strong> ${estimatedArrival}</p>` : ''}
                </div>
              ` : ''}
              <p class="text-xs text-gray-500 mt-2 pt-2 border-t">Last updated: ${new Date(bus.location.timestamp).toLocaleTimeString()}</p>
            </div>
          </div>
        `)
        .on('click', () => {
          handleBusSelect(bus.id);
        });

      markersRef.current.push(marker);

      // Add bus trail (green) for the selected (tracked) bus across the entire route
      if (
        bus.location &&
        bus.route_id &&
        isBusTrackingMode &&
        trackedBus &&
        trackedBus.id === bus.id
      ) {
        const routeStops = stops
          .filter(stop => stop.route_id === bus.route_id)
          .sort((a, b) => a.stop_order - b.stop_order);

        if (routeStops.length > 1) {
          // Build full route coordinates and include live position at end
          const trailCoordinates: [number, number][] = routeStops.map(
            stop => [stop.latitude, stop.longitude]
          );
          trailCoordinates.push([bus.location.latitude, bus.location.longitude]);

          const trail = L.polyline(trailCoordinates, {
            color: '#16a34a', // green
            weight: 4,
            opacity: 0.9
          }).addTo(mapInstanceRef.current);

          busTrailsRef.current.push(trail);
        }
      }
    });

      // Fit map to show all markers
      if (markersRef.current.length > 0) {
        const group = L.featureGroup(markersRef.current);
        const bounds = group.getBounds();
        // Ensure we stay around Tamil Nadu
        mapInstanceRef.current.fitBounds(bounds.pad(0.1));
      }
    });

  }, [buses, stops, selectedRouteId, selectedBusId, mapLoaded, onBusSelect, isBusTrackingMode, trackedBus?.id]);

  // Sync tracking state when selection changes from outside (e.g., list selection)
  useEffect(() => {
    if (!selectedBusId) {
      // Clear tracking when nothing is selected
      setIsBusTrackingMode(false);
      setTrackedBus(null);
      return;
    }
    const sel = buses.find(b => b.id === selectedBusId);
    if (sel) {
      setTrackedBus(sel);
      setIsBusTrackingMode(true);
      // Center map on selected bus
      if (mapInstanceRef.current && sel.location) {
        mapInstanceRef.current.setView([sel.location.latitude, sel.location.longitude], 15);
      }
    }
  }, [selectedBusId, buses]);

  // Auto-follow tracked bus
  useEffect(() => {
    if (isBusTrackingMode && trackedBus && mapInstanceRef.current && trackedBus.location) {
      // Smoothly pan to the tracked bus location
      mapInstanceRef.current.panTo([trackedBus.location.latitude, trackedBus.location.longitude], {
        animate: true,
        duration: 1.0
      });
    }
  }, [trackedBus?.location?.latitude, trackedBus?.location?.longitude, isBusTrackingMode]);

  return (
    <div className="relative w-full h-full">
      {/* Route Selection Panel */}
      <div className={`absolute top-4 left-4 z-[1000] bg-white rounded-lg shadow-lg route-panel ${
        isRoutePanelMinimized ? 'w-12 route-panel-minimized' : 'w-48 route-panel-expanded'
      }`}>
        {/* Panel Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-200">
          {!isRoutePanelMinimized && (
            <div className="text-sm font-semibold text-gray-700">Select Route:</div>
          )}
          <button
            onClick={() => setIsRoutePanelMinimized(!isRoutePanelMinimized)}
            className="p-1 hover:bg-gray-100 rounded transition-colors panel-toggle-btn"
            title={isRoutePanelMinimized ? 'Expand Route Panel' : 'Minimize Route Panel'}
          >
            {isRoutePanelMinimized ? (
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            ) : (
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            )}
          </button>
        </div>

        {/* Route Buttons */}
        {!isRoutePanelMinimized && (
          <div className="p-3 space-y-2">
            <button
              onClick={() => onRouteSelect?.('')}
              className={`w-full px-3 py-2 rounded text-sm font-medium route-btn ${
                !selectedRouteId 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Routes
            </button>
            {routes.map(route => (
              <button
                key={route.id}
                onClick={() => onRouteSelect?.(route.id)}
                className={`w-full px-3 py-2 rounded text-sm font-medium route-btn ${
                  selectedRouteId === route.id 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Route {route.route_number}
              </button>
            ))}
          </div>
        )}

        {/* Minimized View - Show only selected route */}
        {isRoutePanelMinimized && (
          <div className="p-2">
            <button
              onClick={() => onRouteSelect?.('')}
              className={`w-full p-2 rounded text-xs font-medium route-btn ${
                !selectedRouteId 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              title="All Routes"
            >
              All
            </button>
            {routes.slice(0, 3).map(route => (
              <button
                key={route.id}
                onClick={() => onRouteSelect?.(route.id)}
                className={`w-full p-2 rounded text-xs font-medium route-btn mt-1 ${
                  selectedRouteId === route.id 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
                title={`Route ${route.route_number}`}
              >
                {route.route_number}
              </button>
            ))}
            {routes.length > 3 && (
              <div className="text-xs text-gray-500 text-center mt-1">
                +{routes.length - 3} more
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bus Tracking Panel */}
      {isBusTrackingMode && trackedBus && (
        <div className={`absolute top-4 right-4 z-[1000] bg-white rounded-lg shadow-lg bus-tracking-panel ${
          isBusTrackingPanelMinimized ? 'p-2 min-w-[200px]' : 'p-4 min-w-[300px] max-w-[400px]'
        }`}>
          <div className="flex items-center justify-between mb-3" onClick={(e) => e.stopPropagation()}>
            <h3 className={`font-bold text-red-600 flex items-center gap-2 ${
              isBusTrackingPanelMinimized ? 'text-sm' : 'text-lg'
            }`}>
              <span className={isBusTrackingPanelMinimized ? 'text-lg' : 'text-xl'}>🚌</span>
              {!isBusTrackingPanelMinimized && `Tracking Bus ${trackedBus.bus_number}`}
              {isBusTrackingPanelMinimized && `Bus ${trackedBus.bus_number}`}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsBusTrackingPanelMinimized(prev => {
                    const next = !prev;
                    console.log('Tracking panel minimized toggled →', next);
                    return next;
                  });
                }}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                title={isBusTrackingPanelMinimized ? 'Maximize Panel' : 'Minimize Panel'}
              >
                {isBusTrackingPanelMinimized ? (
                  <span className="inline-block w-4 h-4 text-gray-600 leading-none">□</span>
                ) : (
                  <span className="inline-block w-4 h-4 text-gray-600 leading-none">–</span>
                )}
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); exitTrackingMode(); }}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                title="Exit Tracking Mode"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          {!isBusTrackingPanelMinimized && (
            <div className="space-y-3">
            {/* Bus Status */}
            <div className="bg-red-50 p-3 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Status:</span>
                <div className="flex items-center gap-2">
                  <div 
                    className={`w-3 h-3 rounded-full ${
                      getBusStatus(trackedBus.location?.speed || 0).status === 'Stopped' 
                        ? 'bus-status-stopped' 
                        : 'bus-status-moving'
                    }`}
                    style={{ backgroundColor: getBusStatus(trackedBus.location?.speed || 0).color }}
                  ></div>
                  <span className="text-sm font-semibold text-red-600">
                    {getBusStatus(trackedBus.location?.speed || 0).status}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-sm text-gray-600">Speed:</span>
                <span className="text-sm font-semibold">{trackedBus.location?.speed.toFixed(1) || 0} km/h</span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-sm text-gray-600">Direction:</span>
                <span className="text-sm font-semibold">{getBusDirection(trackedBus.location?.heading || 0)}</span>
              </div>
            </div>

            {/* Route Information */}
            <div className="bg-blue-50 p-3 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Route:</span>
                <span className="text-sm font-semibold text-blue-600">
                  {routes.find(r => r.id === trackedBus.route_id)?.route_name || 'Unknown'}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-sm text-gray-600">License:</span>
                <span className="text-sm font-semibold">{trackedBus.license_plate}</span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-sm text-gray-600">Capacity:</span>
                <span className="text-sm font-semibold">{trackedBus.capacity} passengers</span>
              </div>
            </div>

            {/* Next Stop Information */}
            {(() => {
              const nextStop = getNextStop(trackedBus, stops);
              const eta = getEstimatedArrival(trackedBus, nextStop);
              return nextStop ? (
                <div className="bg-green-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Next Stop:</span>
                    <span className="text-sm font-semibold text-green-600">{nextStop.stop_name}</span>
                  </div>
                  {eta && (
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-sm text-gray-600">ETA:</span>
                      <span className="text-sm font-semibold text-orange-600">{eta}</span>
                    </div>
                  )}
                </div>
              ) : null;
            })()}

            {/* Tracking Controls */}
            <div className="flex gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mapInstanceRef.current && trackedBus.location) {
                    mapInstanceRef.current.setView([trackedBus.location.latitude, trackedBus.location.longitude], 15);
                  }
                }}
                className="flex-1 px-3 py-2 bg-blue-500 text-white rounded text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                Center on Bus
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (mapInstanceRef.current && trackedBus.location) {
                    mapInstanceRef.current.setView([trackedBus.location.latitude, trackedBus.location.longitude], 18);
                  }
                }}
                className="flex-1 px-3 py-2 bg-green-500 text-white rounded text-sm font-medium hover:bg-green-600 transition-colors"
              >
                Zoom In
              </button>
            </div>

            {/* Last Updated */}
            <div className="text-xs text-gray-500 text-center pt-2 border-t">
              Last updated: {new Date(trackedBus.location?.timestamp || new Date()).toLocaleTimeString()}
            </div>
            </div>
          )}

          {/* Minimized View */}
          {isBusTrackingPanelMinimized && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Status:</span>
                <div className="flex items-center gap-1">
                  <div 
                    className={`w-2 h-2 rounded-full ${
                      getBusStatus(trackedBus.location?.speed || 0).status === 'Stopped' 
                        ? 'bus-status-stopped' 
                        : 'bus-status-moving'
                    }`}
                    style={{ backgroundColor: getBusStatus(trackedBus.location?.speed || 0).color }}
                  ></div>
                  <span className="text-xs font-semibold text-red-600">
                    {getBusStatus(trackedBus.location?.speed || 0).status}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Speed:</span>
                <span className="text-xs font-semibold">{trackedBus.location?.speed.toFixed(1) || 0} km/h</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Route:</span>
                <span className="text-xs font-semibold text-blue-600">
                  {routes.find(r => r.id === trackedBus.route_id)?.route_number || 'N/A'}
                </span>
              </div>
            <div className="flex gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                    if (mapInstanceRef.current && trackedBus.location) {
                      mapInstanceRef.current.setView([trackedBus.location.latitude, trackedBus.location.longitude], 15);
                    }
                  }}
                  className="flex-1 px-2 py-1 bg-blue-500 text-white rounded text-xs font-medium hover:bg-blue-600 transition-colors"
                >
                  Center
                </button>
                <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                    if (mapInstanceRef.current && trackedBus.location) {
                      mapInstanceRef.current.setView([trackedBus.location.latitude, trackedBus.location.longitude], 18);
                    }
                  }}
                  className="flex-1 px-2 py-1 bg-green-500 text-white rounded text-xs font-medium hover:bg-green-600 transition-colors"
                >
                  Zoom
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="w-full h-full rounded-lg border border-gray-200"
        style={{ minHeight: '600px' }}
      />

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 z-[1000]">
        <div className="text-xs font-semibold text-gray-700 mb-2">
          {isBusTrackingMode ? `Tracking Bus ${trackedBus?.bus_number}` : 'Live Bus Tracking Legend'}
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span className="text-gray-700">Bus Stop</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-blue-500 opacity-70" style={{borderStyle: 'dashed'}}></div>
            <span className="text-gray-700">Route Path</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-1 bg-green-500 opacity-80" style={{borderStyle: 'dashed'}}></div>
            <span className="text-gray-700">Bus Trail</span>
          </div>
          <div className="text-xs text-gray-500 mt-2 pt-2 border-t">
            <div className="text-xs font-semibold text-gray-600 mb-1">Bus Status:</div>
            <div className="flex items-center gap-1 mb-1">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span>Stopped</span>
            </div>
            <div className="flex items-center gap-1 mb-1">
              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
              <span>Slow</span>
            </div>
            <div className="flex items-center gap-1 mb-1">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Normal</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span>Fast</span>
            </div>
          </div>
        </div>
      </div>

      {/* Loading Indicator */}
      {!mapLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
            <p className="text-gray-600">Loading Tamil Nadu Satellite Map...</p>
          </div>
        </div>
      )}
    </div>
  );
}
