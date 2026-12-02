import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

// Bundlers rename Leaflet's marker images; point the default icon at the bundled copies.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl });

export function BaseMap({ center, zoom = 11, className = 'map', children }) {
    return (
        <MapContainer center={[center.lat, center.lng]} zoom={zoom} scrollWheelZoom={false} className={className}>
            <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={18}
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            {children}
        </MapContainer>
    );
}

/** Keeps the view framed on the given points (or on a circle around the farmer). */
export function FitTo({ points, circle }) {
    const map = useMap();
    const key = JSON.stringify([points, circle]);
    useEffect(() => {
        if (circle) {
            map.fitBounds(L.latLng(circle.lat, circle.lng).toBounds(circle.radiusM * 2));
        } else if (points.length) {
            map.fitBounds(L.latLngBounds(points).pad(0.2), { maxZoom: 12 });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, map]);
    return null;
}

export function OnMapClick({ onClick }) {
    useMapEvents({ click: (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
    return null;
}

export function FlyTo({ point, zoom }) {
    const map = useMap();
    useEffect(() => {
        if (point && zoom) map.setView([point.lat, point.lng], zoom);
    }, [point, zoom, map]);
    return null;
}
