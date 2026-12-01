export async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`请求失败（${res.status}）`)
  return (await res.json()) as T
}

export interface CheckItem {
  name: string
  ok: boolean
  detail: string
  hint?: string
}

export interface DoctorResponse {
  ok: boolean
  checks: CheckItem[]
}

export interface AssetItem {
  id: string
  type: string
  title: string
  path: string | null
  thumb: string | null
  duration: number | null
  width: number | null
  height: number | null
}

export interface AssetsResponse {
  items: AssetItem[]
  total: number
}
