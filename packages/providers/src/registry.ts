import { ArchiveProvider } from './archive'
import type { BaseProvider } from './base-provider'
import { FontsourceProvider } from './fontsource'
import { FreesoundProvider } from './freesound'
import { IconifyProvider } from './iconify'
import { MixkitProvider } from './mixkit'
import { NasaProvider } from './nasa'
import { OpenverseProvider } from './openverse'
import { PexelsProvider } from './pexels'
import { PixabayProvider } from './pixabay'
import { PolyHavenProvider } from './polyhaven'
import { SmithsonianProvider } from './smithsonian'
import { WikimediaProvider } from './wikimedia'

export interface ProviderKeyConfig {
  providers?: Record<string, { apiKey?: string; token?: string }>
}

/**
 * 按配置实例化全部已实现的来源。
 * 没配 key 的来源照样返回（isConfigured()=false），由调用方决定跳过并提示。
 */
export function createProviders(config: ProviderKeyConfig): BaseProvider[] {
  const keys = config.providers ?? {}
  return [
    new PexelsProvider(keys.pexels?.apiKey),
    new PixabayProvider(keys.pixabay?.apiKey),
    new SmithsonianProvider(keys.smithsonian?.apiKey),
    new FreesoundProvider(keys.freesound?.token ?? keys.freesound?.apiKey),
    new MixkitProvider(),
    new OpenverseProvider(),
    new WikimediaProvider(),
    new NasaProvider(),
    new IconifyProvider(),
    new FontsourceProvider(),
    new PolyHavenProvider(),
    new ArchiveProvider(),
  ]
}

export function providerStatuses(providers: BaseProvider[]): {
  id: string
  displayName: string
  types: string[]
  requiresKey: boolean
  configured: boolean
  hint: string
}[] {
  return providers.map((p) => ({
    id: p.id,
    displayName: p.displayName,
    types: p.types,
    requiresKey: p.requiresKey,
    configured: p.isConfigured(),
    hint: p.isConfigured() ? '' : p.configHint(),
  }))
}
