import { useEffect, useRef, useState } from 'react';
import { BusWithLocation, Stop } from '../types';

interface MapViewProps {
  buses: BusWithLocation[];
  stops: Stop[];
  selectedBusId?: string | null;
  onBusSelect?: (busId: string) => void;
}

export function MapView({ buses, stops, selectedBusId, onBusSelect }: MapViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Tamil Nadu center coordinates (Chennai)
  const [mapCenter, setMapCenter] = useState({ lat: 13.0827, lng: 80.2707 });
  const [zoom, setZoom] = useState(8);

  useEffect(() => {
    if (buses.length > 0 && buses[0].location) {
      setMapCenter({
        lat: buses[0].location.latitude,
        lng: buses[0].location.longitude
      });
    } else if (stops.length > 0) {
      // If no buses, center on first stop
      setMapCenter({
        lat: stops[0].latitude,
        lng: stops[0].longitude
      });
    } else {
      // Default center (Chennai, Tamil Nadu)
      setMapCenter({
        lat: 13.0827,
        lng: 80.2707
      });
    }
  }, [buses, stops]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';

    // Tamil Nadu map background
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, rect.width, rect.height);
    
    // Add Tamil Nadu outline (simplified)
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Simplified Tamil Nadu coastline
    ctx.moveTo(rect.width * 0.1, rect.height * 0.8);
    ctx.lineTo(rect.width * 0.3, rect.height * 0.7);
    ctx.lineTo(rect.width * 0.5, rect.height * 0.6);
    ctx.lineTo(rect.width * 0.7, rect.height * 0.5);
    ctx.lineTo(rect.width * 0.8, rect.height * 0.3);
    ctx.lineTo(rect.width * 0.9, rect.height * 0.2);
    ctx.lineTo(rect.width * 0.85, rect.height * 0.1);
    ctx.lineTo(rect.width * 0.7, rect.height * 0.15);
    ctx.lineTo(rect.width * 0.5, rect.height * 0.2);
    ctx.lineTo(rect.width * 0.3, rect.height * 0.3);
    ctx.lineTo(rect.width * 0.1, rect.height * 0.5);
    ctx.closePath();
    ctx.stroke();
    
    // Fill Tamil Nadu area
    ctx.fillStyle = '#f0f9ff';
    ctx.fill();

    const latToY = (lat: number) => {
      const latDiff = lat - mapCenter.lat;
      return rect.height / 2 - latDiff * 5000 * zoom;
    };

    const lngToX = (lng: number) => {
      const lngDiff = lng - mapCenter.lng;
      return rect.width / 2 + lngDiff * 5000 * zoom;
    };
    
    // Add major city labels
    ctx.fillStyle = '#1e40af';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    
    // Chennai
    const chennaiX = lngToX(80.2707);
    const chennaiY = latToY(13.0827);
    ctx.fillText('Chennai', chennaiX, chennaiY - 20);
    
    // Madurai
    const maduraiX = lngToX(78.1198);
    const maduraiY = latToY(9.9252);
    ctx.fillText('Madurai', maduraiX, maduraiY - 20);
    
    // Coimbatore
    const coimbatoreX = lngToX(76.9558);
    const coimbatoreY = latToY(11.0168);
    ctx.fillText('Coimbatore', coimbatoreX, coimbatoreY - 20);
    
    // Trichy
    const trichyX = lngToX(78.7047);
    const trichyY = latToY(10.7905);
    ctx.fillText('Trichy', trichyX, trichyY - 20);
    
    ctx.textAlign = 'left';

    // Draw grid that changes with zoom
    const gridSize = Math.max(20, 50 - zoom * 2);
    ctx.strokeStyle = '#cbd5e0';
    ctx.lineWidth = 1;
    for (let i = 0; i < rect.width; i += gridSize) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, rect.height);
      ctx.stroke();
    }
    for (let i = 0; i < rect.height; i += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(rect.width, i);
      ctx.stroke();
    }

    stops.forEach(stop => {
      const x = lngToX(stop.longitude);
      const y = latToY(stop.latitude);

      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(x, y, Math.max(4, 6 + zoom * 0.5), 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#1e40af';
      ctx.font = `${Math.max(10, 12 + zoom * 0.3)}px sans-serif`;
      ctx.fillText(stop.stop_name, x + 10, y + 4);
    });

    buses.forEach(bus => {
      if (!bus.location) return;

      const x = lngToX(bus.location.longitude);
      const y = latToY(bus.location.latitude);

      const isSelected = selectedBusId === bus.id;
      const baseSize = isSelected ? 12 : 10;
      const markerSize = Math.max(6, baseSize + zoom * 0.8);

      ctx.fillStyle = isSelected ? '#ef4444' : '#10b981';
      ctx.beginPath();
      ctx.arc(x, y, markerSize, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(8, 10 + zoom * 0.2)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(bus.bus_number, x, y + 4);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1f2937';
      ctx.font = `${Math.max(10, 12 + zoom * 0.3)}px sans-serif`;
      ctx.fillText(`Bus ${bus.bus_number}`, x + 15, y);
      ctx.font = `${Math.max(8, 10 + zoom * 0.2)}px sans-serif`;
      ctx.fillStyle = '#6b7280';
      ctx.fillText(`${bus.location.speed.toFixed(1)} km/h`, x + 15, y + 12);
    });

  }, [buses, stops, mapCenter, zoom, selectedBusId]);

  return (
    <div className="relative w-full h-full bg-slate-50 rounded-lg overflow-hidden border border-slate-200">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onClick={(e) => {
          const canvas = canvasRef.current;
          if (!canvas) return;

          const rect = canvas.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;

          const latToY = (lat: number) => {
            const latDiff = lat - mapCenter.lat;
            return rect.height / 2 - latDiff * 10000 * zoom;
          };

          const lngToX = (lng: number) => {
            const lngDiff = lng - mapCenter.lng;
            return rect.width / 2 + lngDiff * 10000 * zoom;
          };

          buses.forEach(bus => {
            if (!bus.location) return;

            const busX = lngToX(bus.location.longitude);
            const busY = latToY(bus.location.latitude);

            const distance = Math.sqrt((x - busX) ** 2 + (y - busY) ** 2);
            if (distance < 15 && onBusSelect) {
              onBusSelect(bus.id);
            }
          });
        }}
      />

      <div className="absolute top-4 right-4 bg-white rounded-lg shadow-lg p-3 space-y-2">
        <div className="text-center text-xs text-slate-600 mb-1">
          Zoom: {zoom}
        </div>
        <button
          onClick={() => {
            setZoom(z => Math.min(z + 1, 20));
            console.log('Zoom in:', zoom + 1);
          }}
          className="w-full px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-sm font-medium transition-colors"
        >
          +
        </button>
        <button
          onClick={() => {
            setZoom(z => Math.max(z - 1, 1));
            console.log('Zoom out:', zoom - 1);
          }}
          className="w-full px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-sm font-medium transition-colors"
        >
          −
        </button>
      </div>

      <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-emerald-500 rounded-full border-2 border-white"></div>
            <span className="text-slate-700">Active Bus</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span className="text-slate-700">Bus Stop</span>
          </div>
        </div>
      </div>
    </div>
  );
}
