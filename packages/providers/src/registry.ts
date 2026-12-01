import type { BaseProvider } from './base-provider'

/**
 * 已接入的来源。阶段 1 从 AssetVault（私有仓库 niklauslu/AssetVault）
 * 搬改 pexels / pixabay / freesound / mixkit / google-fonts / fontsource /
 * lottiefiles；openverse、wikimedia 新写。
 */
const providers: BaseProvider[] = []

export function allProviders(): BaseProvider[] {
  return [...providers]
}

export function getProvider(id: string): BaseProvider | undefined {
  return providers.find((p) => p.id === id)
}
