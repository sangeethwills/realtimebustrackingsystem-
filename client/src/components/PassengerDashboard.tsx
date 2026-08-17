import { useState } from 'react';
import { Clock, MapPin, Bus, Navigation2, AlertCircle } from 'lucide-react';
import { Route, Stop, BusWithLocation, EstimatedArrival } from '../types';

interface PassengerDashboardProps {
  routes: Route[];
  stops: Stop[];
  buses: BusWithLocation[];
  estimatedArrivals: EstimatedArrival[];
}

export function PassengerDashboard({
  routes,
  stops,
  buses,
  estimatedArrivals
}: PassengerDashboardProps) {
  const [selectedRoute, setSelectedRoute] = useState<string>('');
  const [selectedStop, setSelectedStop] = useState<string>('');

  const filteredStops = selectedRoute
    ? stops.filter(stop => stop.route_id === selectedRoute)
    : [];

  const getStopArrivals = (stopId: string) => {
    return estimatedArrivals
      .filter(arrival => arrival.stop_id === stopId && !arrival.actual_time)
      .map(arrival => {
        const bus = buses.find(b => b.id === arrival.bus_id);
        return { ...arrival, bus };
      })
      .sort((a, b) =>
        new Date(a.estimated_time).getTime() - new Date(b.estimated_time).getTime()
      );
  };

  const getBusesOnRoute = (routeId: string) => {
    return buses.filter(bus => bus.route_id === routeId && bus.is_active);
  };

  const getTimeUntilArrival = (estimatedTime: string) => {
    const now = new Date();
    const arrival = new Date(estimatedTime);
    const diff = arrival.getTime() - now.getTime();
    const minutes = Math.floor(diff / 60000);

    if (minutes < 0) return 'Arriving now';
    if (minutes === 0) return 'Less than 1 min';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  };

  const selectedRouteData = routes.find(r => r.id === selectedRoute);
  const selectedStopData = stops.find(s => s.id === selectedStop);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
        <h2 className="text-2xl font-bold mb-2">Track Your Bus</h2>
        <p className="text-green-100">Get real-time arrival information for your stop</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Route
            </label>
            <select
              value={selectedRoute}
              onChange={(e) => {
                setSelectedRoute(e.target.value);
                setSelectedStop('');
              }}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
            >
              <option value="">Choose a route...</option>
              {routes.filter(r => r.is_active).map(route => (
                <option key={route.id} value={route.id}>
                  Route {route.route_number}: {route.route_name}
                </option>
              ))}
            </select>
          </div>

          {selectedRoute && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Select Stop
              </label>
              <select
                value={selectedStop}
                onChange={(e) => setSelectedStop(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
              >
                <option value="">Choose a stop...</option>
                {filteredStops.sort((a, b) => a.stop_order - b.stop_order).map(stop => (
                  <option key={stop.id} value={stop.id}>
                    {stop.stop_order}. {stop.stop_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {selectedRouteData && (
          <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Navigation2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">
                  Route {selectedRouteData.route_number}
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  {selectedRouteData.start_location} → {selectedRouteData.end_location}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <Bus className="w-4 h-4 text-slate-500" />
                  <span className="text-sm text-slate-600">
                    {getBusesOnRoute(selectedRoute).length} active buses
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {selectedStop && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <MapPin className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">
                {selectedStopData?.stop_name}
              </h3>
              <p className="text-sm text-slate-500">Upcoming Arrivals</p>
            </div>
          </div>

          <div className="space-y-3">
            {getStopArrivals(selectedStop).length > 0 ? (
              getStopArrivals(selectedStop).map((arrival) => (
                <div
                  key={arrival.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-green-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Bus className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">
                        Bus {arrival.bus?.bus_number || 'N/A'}
                      </p>
                      <p className="text-sm text-slate-600">
                        {selectedRouteData?.route_name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-2 text-lg font-bold text-green-600">
                      <Clock className="w-5 h-5" />
                      {getTimeUntilArrival(arrival.estimated_time)}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(arrival.estimated_time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No upcoming arrivals</p>
                <p className="text-sm text-slate-400 mt-1">
                  Check back later or select a different stop
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedRoute && !selectedStop && (
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Active Buses on This Route</h3>
          <div className="space-y-3">
            {getBusesOnRoute(selectedRoute).map(bus => (
              <div
                key={bus.id}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Bus className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">Bus {bus.bus_number}</p>
                    <p className="text-sm text-slate-600">{bus.license_plate}</p>
                  </div>
                </div>
                {bus.location && (
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-900">
                      {bus.location.speed.toFixed(1)} km/h
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(bus.location.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
