import { ref } from 'vue'
import { type Locale, type MessageKey, messages } from './messages'

const STORAGE_KEY = 'assetbin:locale'

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'zh' || saved === 'en') return saved
  const lang = (window.navigator.language || 'en').toLowerCase()
  return lang.startsWith('zh') ? 'zh' : 'en'
}

const locale = ref<Locale>(detectInitialLocale())

function applyDocumentLang(l: Locale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'
  }
}

applyDocumentLang(locale.value)

export function setLocale(next: Locale) {
  locale.value = next
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, next)
  }
  applyDocumentLang(next)
}

export function toggleLocale() {
  setLocale(locale.value === 'zh' ? 'en' : 'zh')
}

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const template = messages[locale.value][key] ?? messages.en[key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    params[k] === undefined ? `{${k}}` : String(params[k]),
  )
}

/** 将服务端返回的中文检查项名映射到当前语言（不改动 CLI 输出契约） */
export function localizeCheckName(name: string): string {
  if (name === '配置目录') return t('check.configDir')
  if (name === '数据库') return t('check.database')
  return name
}

export function localizeCheckDetail(detail: string): string {
  if (locale.value === 'zh') return detail
  const countMatch = /^(\d+)\s*条素材$/.exec(detail)
  if (countMatch) return t('check.assetsCount', { count: countMatch[1] ?? '0' })
  if (detail.startsWith('未检测到')) return t('check.ffmpegMissing')
  return detail.replace('未知版本', t('check.unknownVersion'))
}

export function useI18n() {
  return {
    locale,
    setLocale,
    toggleLocale,
    t,
    localizeCheckName,
    localizeCheckDetail,
  }
}
