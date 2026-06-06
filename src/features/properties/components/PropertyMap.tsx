import { useTranslation } from 'react-i18next'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { mockNearbyPlaces } from '@/services/mock/properties.mock'
import type { GeoPoint } from '../types/property.types'

const nearbyIcon = L.divIcon({
  className: '',
  html: '<div style="background:#f59e0b;width:12px;height:12px;border-radius:9999px;border:2px solid white;box-shadow:0 0 0 1px rgba(0,0,0,.2)"></div>',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
})

// Custom location pin for the selected point — avoids Leaflet's default marker
// image (which renders as a hollow square when its assets fail to load).
const locationIcon = L.divIcon({
  className: '',
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#dc2626" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="#ffffff" stroke="none"/></svg>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -30],
})

const MASHHAD_CENTER: GeoPoint = { lat: 36.31, lng: 59.55 }

/** Structured address fields returned by Nominatim (subset we use). */
interface NominatimAddress {
  county?: string
  city?: string
  town?: string
  village?: string
  municipality?: string
  city_district?: string
  district?: string
  borough?: string
  suburb?: string
  neighbourhood?: string
  quarter?: string
  road?: string
  pedestrian?: string
  residential?: string
  house_number?: string
}

/** Reverse-geocode a point to a human-readable address via OpenStreetMap
 *  Nominatim. The result is assembled from the structured address fields,
 *  ordered general → specific (شهرستان → منطقه → ناحیه → محله → خیابان) and
 *  excludes country / province / postcode. Returns `undefined` on any failure
 *  so callers can fall back to a manually typed address. */
export async function reverseGeocode(
  point: GeoPoint,
  lang = 'fa',
): Promise<string | undefined> {
  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      addressdetails: '1',
      lat: String(point.lat),
      lon: String(point.lng),
      'accept-language': lang === 'fa' ? 'fa' : 'en',
    })
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
    )
    if (!res.ok) return undefined
    const data: { address?: NominatimAddress; display_name?: string } =
      await res.json()

    const a = data.address
    if (!a) return data.display_name || undefined

    // General → specific. Each slot picks the first available variant.
    const ordered = [
      a.county,
      a.city ?? a.town ?? a.village ?? a.municipality,
      a.city_district ?? a.district,
      a.borough,
      a.suburb,
      a.neighbourhood ?? a.quarter,
      a.road ?? a.pedestrian ?? a.residential,
      a.house_number,
    ]

    // Drop empties and consecutive duplicates (e.g. county === city).
    const parts: string[] = []
    for (const part of ordered) {
      if (part && part !== parts[parts.length - 1]) parts.push(part)
    }

    const sep = lang === 'fa' ? '، ' : ', '
    return parts.length ? parts.join(sep) : data.display_name || undefined
  } catch {
    return undefined
  }
}

function LocationPicker({
  value,
  onChange,
}: {
  value?: GeoPoint
  onChange?: (point: GeoPoint) => void
}) {
  useMapEvents({
    click(e) {
      onChange?.({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })
  return value ? (
    <Marker position={[value.lat, value.lng]} icon={locationIcon} />
  ) : null
}

interface PropertyMapProps {
  value?: GeoPoint
  onChange?: (point: GeoPoint) => void
  /** Show nearby points of interest. */
  showNearby?: boolean
  className?: string
}

export function PropertyMap({
  value,
  onChange,
  showNearby = true,
  className,
}: PropertyMapProps) {
  const { t } = useTranslation('properties')
  const center = value ?? MASHHAD_CENTER

  return (
    <div className={className}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={12}
        scrollWheelZoom
        style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationPicker value={value} onChange={onChange} />
        {showNearby &&
          mockNearbyPlaces.map((place) => (
            <Marker
              key={place.name}
              position={[place.location.lat, place.location.lng]}
              icon={nearbyIcon}
            >
              <Popup>
                <span className="text-xs">
                  {t('form.nearby')}: {place.name}
                </span>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  )
}
