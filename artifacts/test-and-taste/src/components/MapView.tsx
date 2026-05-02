import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const CORAL_ICON = new L.Icon({
  iconUrl:
    "data:image/svg+xml;base64," +
    btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="24" height="36">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24C24 5.37 18.63 0 12 0z" fill="#FF6B3D"/>
      <circle cx="12" cy="12" r="5" fill="white"/>
    </svg>`),
  iconSize: [24, 36],
  iconAnchor: [12, 36],
  popupAnchor: [0, -36],
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  shadowSize: [41, 41],
  shadowAnchor: [13, 41],
});

function FlyTo({ coords }: { coords: [number, number] }) {
  const map = useMap();
  const prevRef = useRef<[number, number] | null>(null);
  useEffect(() => {
    const prev = prevRef.current;
    if (!prev || prev[0] !== coords[0] || prev[1] !== coords[1]) {
      map.flyTo(coords, 15, { duration: 1.2 });
      prevRef.current = coords;
    }
  }, [coords, map]);
  return null;
}

interface MapViewProps {
  address: string;
  postcode: string;
  businessName: string;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

export function MapView({ address, postcode, businessName }: MapViewProps) {
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const query = encodeURIComponent(`${address}, ${postcode}`);
    fetch(
      `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
      { headers: { "Accept-Language": "en", "User-Agent": "TestAndTaste/1.0" } }
    )
      .then((r) => r.json())
      .then((data: NominatimResult[]) => {
        if (data.length > 0) {
          setCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
        } else {
          setError(true);
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [address, postcode]);

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${address}, ${postcode}`)}`;

  if (loading) {
    return (
      <div className="w-full h-56 rounded-2xl bg-[var(--color-tt-surface-2)] animate-pulse flex items-center justify-center text-[var(--color-tt-ink-soft)] text-sm">
        Loading map…
      </div>
    );
  }

  if (error || !coords) {
    return (
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-[var(--color-tt-coral)] underline underline-offset-2 text-sm"
      >
        Open in Google Maps ↗
      </a>
    );
  }

  return (
    <div className="space-y-3">
      <div className="w-full h-56 rounded-2xl overflow-hidden border border-[var(--color-tt-border)] shadow-sm">
        <MapContainer
          center={coords}
          zoom={15}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <FlyTo coords={coords} />
          <Marker position={coords} icon={CORAL_ICON}>
            <Popup>
              <strong>{businessName}</strong>
              <br />
              {address}, {postcode}
            </Popup>
          </Marker>
        </MapContainer>
      </div>
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 bg-[var(--color-tt-coral)] hover:bg-[var(--color-tt-coral-deep)] text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.5"/>
        </svg>
        Get Directions
      </a>
    </div>
  );
}
