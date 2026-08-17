import { Bus, MapPin, Clock, Activity } from 'lucide-react';
import { BusWithLocation, Route } from '../types';

interface BusListProps {
  buses: BusWithLocation[];
  routes: Route[];
  selectedBusId?: string | null;
  onBusSelect?: (busId: string) => void;
}

export function BusList({ buses, routes, selectedBusId, onBusSelect }: BusListProps) {
  const getRouteInfo = (routeId: string | null) => {
    if (!routeId) return null;
    return routes.find(r => r.id === routeId);
  };

  return (
    <div className="space-y-3">
      {buses.map(bus => {
        const route = getRouteInfo(bus.route_id);
        const isSelected = selectedBusId === bus.id;

        return (
          <div
            key={bus.id}
            onClick={() => onBusSelect?.(bus.id)}
            className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
              isSelected
                ? 'border-blue-500 bg-blue-50 shadow-md'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${
                  bus.is_active ? 'bg-emerald-100' : 'bg-slate-100'
                }`}>
                  <Bus className={`w-5 h-5 ${
                    bus.is_active ? 'text-emerald-600' : 'text-slate-400'
                  }`} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Bus {bus.bus_number}</h3>
                  <p className="text-sm text-slate-500">{bus.license_plate}</p>
                  {route && (
                    <div className="mt-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-500" />
                      <span className="text-sm text-slate-700">
                        Route {route.route_number}: {route.route_name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {bus.is_active ? (
                  <span className="flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                    <Activity className="w-3 h-3" />
                    Active
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
                    Inactive
                  </span>
                )}
              </div>
            </div>

            {bus.location && (
              <div className="mt-3 pt-3 border-t border-slate-200">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-slate-500">Speed</span>
                    <p className="font-medium text-slate-900">{bus.location.speed.toFixed(1)} km/h</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Location</span>
                    <p className="font-medium text-slate-900 text-xs">
                      {bus.location.latitude.toFixed(5)}, {bus.location.longitude.toFixed(5)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Last Updated
                    </span>
                    <p className="font-medium text-slate-900">
                      {new Date(bus.location.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <span>Capacity: {bus.capacity} passengers</span>
            </div>
          </div>
        );
      })}

      {buses.length === 0 && (
        <div className="text-center py-12">
          <Bus className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No buses available</p>
        </div>
      )}
    </div>
  );
}
