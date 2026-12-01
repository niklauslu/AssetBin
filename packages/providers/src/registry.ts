import type { BaseProvider } from './base-provider'
import { MixkitProvider } from './mixkit'
import { PexelsProvider } from './pexels'
import { PixabayProvider } from './pixabay'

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
    new MixkitProvider(),
  ]
}

export function providerStatuses(
  providers: BaseProvider[],
): { id: string; displayName: string; configured: boolean; hint: string }[] {
  return providers.map((p) => ({
    id: p.id,
    displayName: p.displayName,
    configured: p.isConfigured(),
    hint: p.isConfigured() ? '' : p.configHint(),
  }))
}
