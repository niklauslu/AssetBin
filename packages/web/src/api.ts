export async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as T
}

export interface CheckItem {
  name: string
  ok: boolean
  detail: string
  hint?: string
}

export interface ProviderStatus {
  id: string
  displayName: string
  types?: string[]
  requiresKey?: boolean
  configured: boolean
  hint: string
}

export interface DoctorResponse {
  ok: boolean
  version?: string
  checks: CheckItem[]
  providers: ProviderStatus[]
}

export interface AssetItem {
  id: string
  type: string
  category: string | null
  title: string
  path: string | null
  duration: number | null
  width: number | null
  height: number | null
  ratio: string | null
  source: string | null
  license: string | null
  phash: string | null
  thumb: string | null
  tags: string[]
  thumbUrl: string | null
  previewUrl: string | null
}

export interface AssetsResponse {
  q: string | null
  total: number
  items: AssetItem[]
}

export interface AssetDetail {
  item: AssetItem & {
    description: string
    mime: string | null
    size: number | null
    fps: number | null
    sourceUrl: string | null
    author: string | null
    licenseUrl: string | null
    createdAt: string | null
  }
  tags: string[]
}

export interface ConfigResponse {
  config: { port: number; providers: Record<string, Record<string, unknown>> }
  providers: ProviderStatus[]
}

const qs = (params: Record<string, string | number | undefined>): string => {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') s.set(k, String(v))
  }
  const str = s.toString()
  return str ? `?${str}` : ''
}

export function getAssets(params: {
  q?: string
  type?: string
  category?: string
  ratio?: string
  tag?: string
  limit?: number
  offset?: number
}) {
  return getJson<AssetsResponse>(`/api/v1/assets${qs(params)}`)
}

export function getAsset(id: string) {
  return getJson<AssetDetail>(`/api/v1/assets/${encodeURIComponent(id)}`)
}

export const getDoctor = () => getJson<DoctorResponse>('/api/v1/doctor')

export const getConfig = () => getJson<ConfigResponse>('/api/v1/config')

export async function saveConfigPath(key: string, value: string): Promise<ConfigResponse> {
  const res = await fetch('/api/v1/config', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key, value }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? `HTTP ${res.status}`)
  }
  return (await res.json()) as ConfigResponse
}
