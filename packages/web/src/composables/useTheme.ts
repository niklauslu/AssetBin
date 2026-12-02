import { computed, ref } from 'vue'

export type ThemeMode = 'system' | 'dark' | 'light'
export type ResolvedTheme = 'dark' | 'light'

const STORAGE_KEY = 'assetbin:theme'

function readSavedTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'system'
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved === 'dark' || saved === 'light' || saved === 'system') return saved
  return 'system'
}

function readSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const theme = ref<ThemeMode>(readSavedTheme())
const systemDark = ref<boolean>(readSystemDark())

const resolvedTheme = computed<ResolvedTheme>(() => {
  if (theme.value === 'system') return systemDark.value ? 'dark' : 'light'
  return theme.value
})

function applyTheme(resolved: ResolvedTheme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
}

applyTheme(resolvedTheme.value)

if (typeof window !== 'undefined' && window.matchMedia) {
  const mql = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = (e: MediaQueryListEvent) => {
    systemDark.value = e.matches
    if (theme.value === 'system') applyTheme(resolvedTheme.value)
  }
  mql.addEventListener('change', onChange)
}

export function setTheme(next: ThemeMode) {
  theme.value = next
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, next)
  }
  applyTheme(resolvedTheme.value)
}

export function cycleTheme() {
  const order: ThemeMode[] = ['system', 'dark', 'light']
  const idx = order.indexOf(theme.value)
  setTheme(order[(idx + 1) % order.length] ?? 'system')
}

export function useTheme() {
  return {
    theme,
    resolvedTheme,
    setTheme,
    cycleTheme,
  }
}
