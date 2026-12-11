export type BrowserFamily =
  'chrome' | 'edge' | 'firefox' | 'safari' | 'samsung' | 'opera' | 'other'
export type DeviceCategory = 'phone' | 'tablet' | 'desktop' | 'other'

export const statisticsNotice = 'optional-statistics-v2'
export const statisticsDescription =
  'Incluye la familia del navegador, el tipo de dispositivo, cuántas fichas de libros abres o guardas, las visitas a la sección de videos y los tiempos de carga y errores del catálogo. Solo contamos acciones por categoría.'
export interface StatisticsChoice {
  enabled: boolean | null
  revision: string | null
}
export type ResourceMetric =
  | 'book-open'
  | 'book-save'
  | 'video-section-open'
  | 'catalog-network-error'
  | 'catalog-http-error'
  | 'catalog-data-error'
  | 'catalog-under-1s'
  | 'catalog-1-to-3s'
  | 'catalog-3-to-8s'
  | 'catalog-8s-plus'
