import { useState } from 'react';
import { Plus, Trash2, Bus, MapPin, Route as RouteIcon } from 'lucide-react';
import { Bus as BusType, Route, Stop } from '../types';

interface AdminPanelProps {
  buses: BusType[];
  routes: Route[];
  stops: Stop[];
  onAddBus?: (bus: Partial<BusType>) => void;
  onAddRoute?: (route: Partial<Route>) => void;
  onAddStop?: (stop: Partial<Stop>) => void;
  onDeleteBus?: (id: string) => void;
  onUpdateBus?: (id: string, updates: Partial<BusType>) => void;
}

export function AdminPanel({
  buses,
  routes,
  stops,
  onAddBus,
  onAddRoute,
  onAddStop,
  onDeleteBus,
  onUpdateBus
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'buses' | 'routes' | 'stops'>('buses');
  const [showAddBus, setShowAddBus] = useState(false);
  const [showAddRoute, setShowAddRoute] = useState(false);
  const [showAddStop, setShowAddStop] = useState(false);

  const [newBus, setNewBus] = useState<Partial<BusType>>({
    bus_number: '',
    license_plate: '',
    capacity: 50,
    route_id: '',
    is_active: true
  });

  const [newRoute, setNewRoute] = useState<Partial<Route>>({
    route_number: '',
    route_name: '',
    start_location: '',
    end_location: '',
    is_active: true
  });

  const [newStop, setNewStop] = useState<Partial<Stop>>({
    stop_name: '',
    latitude: 0,
    longitude: 0,
    stop_order: 1,
    route_id: ''
  });

  const [stopError, setStopError] = useState<string>('');

  // Simple Tamil Nadu bounding-box validation
  const isWithinTamilNadu = (lat: number, lng: number) => {
    // Approx TN bounds: Lat 8.0–13.6, Lng 76.0–80.6
    return lat >= 8.0 && lat <= 13.6 && lng >= 76.0 && lng <= 80.6;
  };

  const handleUseMyLocation = () => {
    setStopError('');
    if (!navigator.geolocation) {
      setStopError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (!isWithinTamilNadu(lat, lng)) {
          setStopError('Selected location is outside Tamil Nadu.');
          return;
        }
        setNewStop(prev => ({ ...prev, latitude: lat, longitude: lng }));
      },
      (err) => {
        setStopError(err.message || 'Failed to get current location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Handlers
  const handleAddBus = () => {
    if (onAddBus) {
      onAddBus(newBus);
      setNewBus({
        bus_number: '',
        license_plate: '',
        capacity: 50,
        route_id: '',
        is_active: true
      });
      setShowAddBus(false);
    }
  };

  const handleAddRoute = () => {
    if (onAddRoute) {
      onAddRoute(newRoute);
      setNewRoute({
        route_number: '',
        route_name: '',
        start_location: '',
        end_location: '',
        is_active: true
      });
      setShowAddRoute(false);
    }
  };

  const handleAddStop = () => {
    setStopError('');
    const lat = Number(newStop.latitude);
    const lng = Number(newStop.longitude);
    if (!newStop.stop_name || !newStop.route_id) {
      setStopError('Please enter stop name and select a route.');
      return;
    }
    if (!isFinite(lat) || !isFinite(lng)) {
      setStopError('Please enter valid latitude and longitude.');
      return;
    }
    if (!isWithinTamilNadu(lat, lng)) {
      setStopError('Coordinates must be within Tamil Nadu.');
      return;
    }
    if (onAddStop) {
      onAddStop({ ...newStop, latitude: lat, longitude: lng });
      setNewStop({
        stop_name: '',
        latitude: 0,
        longitude: 0,
        stop_order: 1,
        route_id: ''
      });
      setShowAddStop(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg">
      <div className="border-b border-slate-200">
        <div className="flex gap-1 p-2">
          <button
            onClick={() => setActiveTab('buses')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'buses'
                ? 'bg-green-500 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bus className="w-4 h-4" />
            Buses
          </button>
          <button
            onClick={() => setActiveTab('routes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'routes'
                ? 'bg-green-500 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <RouteIcon className="w-4 h-4" />
            Routes
          </button>
          <button
            onClick={() => setActiveTab('stops')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'stops'
                ? 'bg-green-500 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapPin className="w-4 h-4" />
            Stops
          </button>
        </div>
      </div>

      <div className="p-6">
        {activeTab === 'buses' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Manage Buses</h3>
              <button
                onClick={() => setShowAddBus(!showAddBus)}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Bus
              </button>
            </div>

            {showAddBus && (
              <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <h4 className="font-medium text-slate-900 mb-3">Add New Bus</h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Bus Number"
                    value={newBus.bus_number ?? ''}
                    onChange={(e) => setNewBus({ ...newBus, bus_number: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="text"
                    placeholder="License Plate"
                    value={newBus.license_plate ?? ''}
                    onChange={(e) => setNewBus({ ...newBus, license_plate: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="number"
                    placeholder="Capacity"
                    value={newBus.capacity ?? 50}
                    onChange={(e) => setNewBus({ ...newBus, capacity: parseInt(e.target.value) })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <select
                    value={newBus.route_id ?? ''}
                    onChange={(e) => setNewBus({ ...newBus, route_id: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Select Route</option>
                    {routes.map(route => (
                      <option key={route.id} value={route.id}>
                        {route.route_number} - {route.route_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={handleAddBus}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Add Bus
                  </button>
                  <button
                    onClick={() => setShowAddBus(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {buses.map(bus => (
                <div key={bus.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div>
                    <p className="font-medium text-slate-900">Bus {bus.bus_number}</p>
                    <p className="text-sm text-slate-600">{bus.license_plate} • Capacity: {bus.capacity}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateBus?.(bus.id, { is_active: !bus.is_active })}
                      className={`px-3 py-1 rounded text-sm font-medium ${
                        bus.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {bus.is_active ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      onClick={() => onDeleteBus?.(bus.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'routes' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Manage Routes</h3>
              <button
                onClick={() => setShowAddRoute(!showAddRoute)}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Route
              </button>
            </div>

            {showAddRoute && (
              <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <h4 className="font-medium text-slate-900 mb-3">Add New Route</h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Route Number"
                    value={newRoute.route_number ?? ''}
                    onChange={(e) => setNewRoute({ ...newRoute, route_number: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="text"
                    placeholder="Route Name"
                    value={newRoute.route_name ?? ''}
                    onChange={(e) => setNewRoute({ ...newRoute, route_name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="text"
                    placeholder="Start Location"
                    value={newRoute.start_location ?? ''}
                    onChange={(e) => setNewRoute({ ...newRoute, start_location: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="text"
                    placeholder="End Location"
                    value={newRoute.end_location ?? ''}
                    onChange={(e) => setNewRoute({ ...newRoute, end_location: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={handleAddRoute}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Add Route
                  </button>
                  <button
                    onClick={() => setShowAddRoute(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {routes.map(route => (
                <div key={route.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">Route {route.route_number}</p>
                      <p className="text-sm text-slate-600">{route.route_name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {route.start_location} → {route.end_location}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded text-sm font-medium ${
                      route.is_active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {route.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'stops' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Manage Stops</h3>
              <button
                onClick={() => setShowAddStop(!showAddStop)}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Stop
              </button>
            </div>

            {showAddStop && (
              <div className="mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <h4 className="font-medium text-slate-900 mb-3">Add New Stop</h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Stop Name"
                    value={newStop.stop_name ?? ''}
                    onChange={(e) => setNewStop({ ...newStop, stop_name: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <select
                    value={newStop.route_id ?? ''}
                    onChange={(e) => setNewStop({ ...newStop, route_id: e.target.value })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Select Route</option>
                    {routes.map(route => (
                      <option key={route.id} value={route.id}>
                        {route.route_number} - {route.route_name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="Latitude"
                    value={newStop.latitude ?? 0}
                    onChange={(e) => setNewStop({ ...newStop, latitude: parseFloat(e.target.value) })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="number"
                    step="0.000001"
                    placeholder="Longitude"
                    value={newStop.longitude ?? 0}
                    onChange={(e) => setNewStop({ ...newStop, longitude: parseFloat(e.target.value) })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <input
                    type="number"
                    placeholder="Stop Order"
                    value={newStop.stop_order ?? 1}
                    onChange={(e) => setNewStop({ ...newStop, stop_order: parseInt(e.target.value) })}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <button
                    onClick={handleUseMyLocation}
                    className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Use My Location
                  </button>
                </div>
                {stopError && (
                  <div className="mt-3 text-sm text-red-600">{stopError}</div>
                )}
                <div className="flex items-center gap-3 mt-3">
                  <button
                    onClick={handleAddStop}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                  >
                    Add Stop
                  </button>
                  <button
                    onClick={() => setShowAddStop(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {stops.map(stop => (
                <div key={stop.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <p className="font-medium text-slate-900">{stop.stop_name}</p>
                  <p className="text-sm text-slate-600">
                    Order: {stop.stop_order} • {stop.latitude.toFixed(5)}, {stop.longitude.toFixed(5)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
