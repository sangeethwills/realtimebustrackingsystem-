import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Bus, MapPin, Settings, Users, Radio } from 'lucide-react';
import { SatelliteMapView } from './components/SatelliteMapView';
import { BusList } from './components/BusList';
import { AdminPanel } from './components/AdminPanel';
import { PassengerDashboard } from './components/PassengerDashboard';
import { ProtectedRoute } from './components/ProtectedRoute';
import { UserHeader } from './components/UserHeader';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { useRealTimeData } from './hooks/useRealTimeData';
import { useAuth } from './contexts/AuthContext';

type ViewMode = 'passenger' | 'map' | 'admin';

function Dashboard() {
  const [viewMode, setViewMode] = useState<ViewMode>('passenger');
  const [selectedBusId, setSelectedBusId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const { user, isAdmin } = useAuth();

  const {
    buses,
    routes,
    stops,
    estimatedArrivals,
    loading: dataLoading,
    addBus,
    updateBus,
    deleteBus,
    addRoute,
    addStop,
    addBusLocation
  } = useRealTimeData();

  useEffect(() => {
    if (buses.length === 0 && routes.length === 0 && !dataLoading) {
      setIsDemoMode(true);
    }
  }, [buses, routes, dataLoading]);

  useEffect(() => {
    if (!isDemoMode) return;

    const simulateMovement = () => {
      buses.forEach(bus => {
        if (bus.location) {
          const newLat = bus.location.latitude + (Math.random() - 0.5) * 0.001;
          const newLng = bus.location.longitude + (Math.random() - 0.5) * 0.001;
          const newSpeed = 20 + Math.random() * 40;

          addBusLocation({
            bus_id: bus.id,
            latitude: newLat,
            longitude: newLng,
            speed: newSpeed,
            heading: Math.random() * 360,
            timestamp: new Date().toISOString()
          });
        }
      });
    };

    const interval = setInterval(simulateMovement, 5000);
    return () => clearInterval(interval);
  }, [isDemoMode, buses, addBusLocation]);

  return (
    <div className="min-h-screen theme-bg">
      <header className="theme-surface shadow-sm border-b theme-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 theme-primary rounded-lg">
                <Bus className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold theme-text">Tamil Nadu Bus Tracker</h1>
                <p className="text-sm theme-muted">Real-time bus tracking across Tamil Nadu</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {isDemoMode && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
                  <Radio className="w-4 h-4 text-amber-600 animate-pulse" />
                  <span className="text-sm font-medium text-amber-700">Demo Mode</span>
                </div>
              )}
              {user && <UserHeader />}
            </div>
          </div>
        </div>
      </header>

      <nav className="theme-surface border-b theme-border sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 py-2">
            <button
              onClick={() => setViewMode('passenger')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                viewMode === 'passenger'
                  ? 'theme-primary theme-primary-hover shadow-md'
                  : 'theme-text hover:bg-slate-100'
              }`}
            >
              <Users className="w-4 h-4" />
              Passenger View
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                viewMode === 'map'
                  ? 'theme-primary theme-primary-hover shadow-md'
                  : 'theme-text hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Live Map
            </button>
            {isAdmin && (
              <button
                onClick={() => setViewMode('admin')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                  viewMode === 'admin'
                    ? 'theme-primary theme-primary-hover shadow-md'
                    : 'theme-text hover:bg-slate-100'
                }`}
              >
                <Settings className="w-4 h-4" />
                Admin Panel
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {viewMode === 'passenger' && (
          <ProtectedRoute requiredRole="user">
            <PassengerDashboard
              routes={routes}
              stops={stops}
              buses={buses}
              estimatedArrivals={estimatedArrivals}
            />
          </ProtectedRoute>
        )}

        {viewMode === 'map' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <div className="theme-surface rounded-lg theme-shadow p-4 h-[600px]">
                <SatelliteMapView
                  buses={buses}
                  stops={stops}
                  routes={routes}
                  selectedBusId={selectedBusId}
                  selectedRouteId={selectedRouteId}
                  onBusSelect={setSelectedBusId}
                  onRouteSelect={setSelectedRouteId}
                />
              </div>
            </div>
            <div className="theme-surface rounded-lg theme-shadow p-4 max-h-[600px] overflow-y-auto">
              <h2 className="text-lg font-semibold theme-text mb-4 flex items-center gap-2">
                <Bus className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
                Active Buses
              </h2>
              <BusList
                buses={buses}
                routes={routes}
                selectedBusId={selectedBusId}
                onBusSelect={setSelectedBusId}
              />
            </div>
          </div>
        )}

        {viewMode === 'admin' && (
          <ProtectedRoute requiredRole="admin">
            <AdminPanel
              buses={buses}
              routes={routes}
              stops={stops}
              onAddBus={addBus}
              onAddRoute={addRoute}
              onAddStop={addStop}
              onDeleteBus={deleteBus}
              onUpdateBus={updateBus}
            />
          </ProtectedRoute>
        )}
      </main>

      {isDemoMode && buses.length === 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="theme-surface rounded-lg shadow-xl p-6 max-w-md mx-4">
            <h3 className="text-xl font-bold theme-text mb-3">Welcome to Bus Tracker</h3>
            <p className="theme-muted mb-4">
              No data available yet. Please add routes, stops, and buses using the Admin Panel to get started.
            </p>
            <button
              onClick={() => {
                setViewMode('admin');
                setIsDemoMode(false);
              }}
              className="w-full px-4 py-2 theme-primary hover:opacity-90 rounded-lg transition-colors font-medium"
            >
              Go to Admin Panel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const { loading: authLoading } = useAuth();
  const { loading: dataLoading } = useRealTimeData();

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Radio className="w-12 h-12 text-blue-500 animate-pulse mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading Bus Tracking System...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;