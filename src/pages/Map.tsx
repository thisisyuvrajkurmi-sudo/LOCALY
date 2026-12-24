import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase } from '../lib/supabase';
export const centres: Record<string, [number, number]> = { Jharsuguda: [21.855, 84.006], Sambalpur: [21.466, 83.981], Rourkela: [22.26, 84.854], Bhubaneswar: [20.296, 85.825] };
export default function MapView({ city, onPick }: { city: string; onPick?: (p: [number, number]) => void }) {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map>();
  useEffect(() => {
    const m = map.current = L.map(el.current!).setView(centres[city], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(m);
    const dot = (p: [number, number]) => L.circleMarker(p, { radius: 9, color: '#1d2354', fillColor: '#f5a623', fillOpacity: 1 }).addTo(m);
    if (onPick) { let pin: L.CircleMarker; m.on('click', e => { pin?.remove(); const p: [number, number] = [e.latlng.lat, e.latlng.lng]; pin = dot(p); onPick(p); }); }
    else ['services', 'deals', 'jobs', 'lost_found'].forEach(async t => {
      const { data } = await supabase!.from(t).select('title,location,lat,lng').ilike('city', city).not('lat', 'is', null).limit(100);
      if (map.current === m) data?.forEach(r => { const n = document.createElement('div'); n.textContent = `${r.title}, ${r.location}`; dot([r.lat, r.lng]).bindPopup(n); });
    });
    return () => { map.current = undefined; m.remove(); };
  }, [city]);
  return <div className="space-y-2"><div ref={el} className={`relative z-0 rounded-2xl ${onPick ? 'h-48' : 'h-[60vh]'}`} />
    <button type="button" className="underline" onClick={() => navigator.geolocation.getCurrentPosition(p => map.current?.setView([p.coords.latitude, p.coords.longitude], 15), () => alert('Location is off. Move the map by hand.'))}>Show my area</button></div>;
}
