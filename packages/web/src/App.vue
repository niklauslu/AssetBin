<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from './composables/useTheme'
import { useI18n } from './i18n'

const route = useRoute()
const { locale, toggleLocale, t } = useI18n()
const { theme, cycleTheme } = useTheme()

const nav = computed(() => [
  { to: '/', label: t('nav.library'), kind: 'library' as const },
  { to: '/settings', label: t('nav.settings'), kind: 'settings' as const },
])

const themeLabel = computed(() => {
  if (theme.value === 'dark') return t('theme.dark')
  if (theme.value === 'light') return t('theme.light')
  return t('theme.system')
})
</script>

<template>
  <div class="flex h-screen bg-bg text-fg-2">
    <aside class="flex w-52 shrink-0 flex-col border-r border-line bg-surface p-3.5">
      <div class="mb-5 px-2 pt-1">
        <div class="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-fg">
          <span class="inline-block h-2 w-2 rounded-full bg-[#ff6363]" aria-hidden="true" />
          AssetBin
        </div>
        <div class="mt-1 text-xs text-fg-muted">{{ t('app.subtitle') }}</div>
      </div>

      <nav class="flex flex-col gap-1" aria-label="Primary">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors"
          :class="
            route.path === item.to || (item.to === '/' && route.path.startsWith('/assets/'))
              ? 'bg-elevated text-fg ring-1 ring-line-strong'
              : 'text-fg-3 hover:bg-hover hover:text-fg'
          "
        >
          <svg
            v-if="item.kind === 'library'"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            class="flex-none opacity-80"
            aria-hidden="true"
          >
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </svg>
          <svg
            v-else
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            class="flex-none opacity-80"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18" />
          </svg>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="mt-auto space-y-2.5 border-t border-line pt-3">
        <div class="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg border border-line bg-bg px-2 py-1.5 text-xs font-medium text-fg-3 transition-colors hover:border-line-strong hover:text-fg"
            :aria-label="t('theme.switchAria')"
            :title="`${t('theme.label')}: ${themeLabel}`"
            @click="cycleTheme"
          >
            <svg
              v-if="theme === 'dark'"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <path d="M20 14.5A8 8 0 019.5 4a8.2 8.2 0 1010.5 10.5z" />
            </svg>
            <svg
              v-else-if="theme === 'light'"
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
            </svg>
            <svg
              v-else
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              aria-hidden="true"
            >
              <rect x="3.5" y="4.5" width="17" height="12" rx="2" />
              <path d="M8.5 20h7M12 16.5V20" />
            </svg>
            <span class="truncate">{{ themeLabel }}</span>
          </button>

          <button
            type="button"
            class="flex items-center justify-center gap-1 rounded-lg border border-line bg-bg px-2 py-1.5 font-mono text-xs font-medium text-fg-3 transition-colors hover:border-line-strong hover:text-fg"
            :aria-label="t('lang.switchAria')"
            :title="t('lang.switchAria')"
            @click="toggleLocale"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="8.5" />
              <path d="M3.5 12h17M12 3.5a13 13 0 010 17M12 3.5a13 13 0 000 17" />
            </svg>
            <span>{{ locale === 'zh' ? '中' : 'EN' }}</span>
          </button>
        </div>

        <div class="px-1.5 text-xs leading-5 text-fg-muted">
          {{ t('app.footerLine1') }}<br />
          {{ t('app.footerLine2') }}
        </div>
      </div>
    </aside>

    <main class="min-w-0 flex-1 overflow-y-auto bg-bg">
      <RouterView />
    </main>
  </div>
</template>
