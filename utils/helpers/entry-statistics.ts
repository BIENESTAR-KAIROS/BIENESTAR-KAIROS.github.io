import type {
  BrowserFamily,
  DeviceCategory,
} from '~/interfaces/analytics/entry-statistics.interface'

export function entryBrowser(agent: string): BrowserFamily {
  if (/Edg(?:e|A|iOS)?\//i.test(agent)) return 'edge'
  if (/OPR\/|Opera Mini|OPiOS\//i.test(agent)) return 'opera'
  if (/SamsungBrowser\//i.test(agent)) return 'samsung'
  if (/Firefox\/|FxiOS\//i.test(agent)) return 'firefox'
  if (/Chrome\/|CriOS\//i.test(agent)) return 'chrome'
  if (/Version\/.*Safari\//i.test(agent)) return 'safari'
  return 'other'
}

export function entryDevice(
  agent: string,
  touchPoints: number,
): DeviceCategory {
  if (
    /iPad|Tablet/i.test(agent) ||
    (/Macintosh/i.test(agent) && touchPoints > 1)
  )
    return 'tablet'
  if (/Mobi|iPhone|iPod/i.test(agent)) return 'phone'
  if (/Android/i.test(agent)) return 'tablet'
  if (/Macintosh|Windows NT|X11|CrOS/i.test(agent)) return 'desktop'
  return 'other'
}

// A reproducible two-degree cell, with no external geocoder or raw coordinates in requests.
export function entryRegion({
  latitude,
  longitude,
  accuracy,
}: GeolocationCoordinates): string | undefined {
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180 ||
    !Number.isFinite(accuracy) ||
    accuracy < 0 ||
    accuracy > 25000
  )
    return
  const row = Math.min(89, Math.floor((latitude + 90) / 2))
  const column = Math.min(179, Math.floor((longitude + 180) / 2))
  return `g${row}:${column}`
}
