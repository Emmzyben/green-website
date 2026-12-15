import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import api from '../../api/client';
import { loadLeaflet } from '../../utils/loadLeaflet';

interface WebMapLocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  onSelect: (loc: { address: string; latitude: number; longitude: number }) => void;
}

export default function WebMapLocationPicker({
  initialLat = 9.0765,
  initialLng = 7.3986,
  onSelect,
}: WebMapLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [selectedCoords, setSelectedCoords] = useState({ lat: initialLat, lng: initialLng });
  const [mapError, setMapError] = useState('');
  const queryRef = useRef(query);
  const onSelectRef = useRef(onSelect);
  queryRef.current = query;
  onSelectRef.current = onSelect;

  useEffect(() => {
    let active = true;
    loadLeaflet().then((L) => {
      if (!active || !mapRef.current) return;
      const map = L.map(mapRef.current).setView([initialLat, initialLng], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);

      const marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        setSelectedCoords({ lat: pos.lat, lng: pos.lng });
        onSelectRef.current({
          address: queryRef.current || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`,
          latitude: pos.lat,
          longitude: pos.lng,
        });
      });

      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        setSelectedCoords({ lat, lng });
        onSelectRef.current({
          address: queryRef.current || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          latitude: lat,
          longitude: lng,
        });
      });

      mapInstance.current = map;
      markerRef.current = marker;
    }).catch((error: unknown) => {
      if (!active) return;
      console.error('[WebMapLocationPicker] Could not load map', error);
      setMapError('Interactive map could not be loaded. You can still enter an address and coordinates.');
    });

    return () => {
      active = false;
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/places/autocomplete', {
          params: { input: query.trim(), lat: selectedCoords.lat, lng: selectedCoords.lng },
        });
        setSuggestions(res.data?.data ?? []);
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handlePickSuggestion = async (item: any) => {
    setSuggestions([]);
    setQuery(item.description);

    let lat = item.latitude;
    let lng = item.longitude;
    let address = item.description;

    if (item.source === 'google' && item.place_id) {
      try {
        const res = await api.get('/places/details', { params: { place_id: item.place_id } });
        if (res.data?.data) {
          lat = res.data.data.latitude;
          lng = res.data.data.longitude;
          address = res.data.data.address || address;
        }
      } catch {
        // ignore
      }
    }

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setSelectedCoords({ lat, lng });
      mapInstance.current?.setView([lat, lng], 15);
      markerRef.current?.setLatLng([lat, lng]);
      onSelect({ address, latitude: lat, longitude: lng });
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search street, hotel, or landmark..."
            className="w-full text-xs focus:outline-none"
          />
        </div>
        {suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
            {suggestions.map((s) => (
              <button
                key={s.place_id}
                type="button"
                onClick={() => handlePickSuggestion(s)}
                className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-start gap-2 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-[#00A86B] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-slate-900">{s.main_text}</p>
                  {s.secondary_text && (
                    <p className="text-[11px] text-slate-500">{s.secondary_text}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {mapError && <p role="alert" className="text-[11px] text-amber-700">{mapError}</p>}
      <div ref={mapRef} className="h-48 w-full rounded-xl border border-slate-200 overflow-hidden" />
      <p className="text-[11px] text-slate-500">
        Selected GPS: {selectedCoords.lat.toFixed(5)}, {selectedCoords.lng.toFixed(5)} (click or drag pin to adjust)
      </p>
    </div>
  );
}
