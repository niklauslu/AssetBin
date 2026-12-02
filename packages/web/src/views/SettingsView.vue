<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  type ConfigResponse,
  type DoctorResponse,
  getConfig,
  getDoctor,
  type ProviderStatus,
  saveConfigPath,
} from '../api'
import { type ThemeMode, useTheme } from '../composables/useTheme'
import { useI18n } from '../i18n'
import type { Locale, MessageKey } from '../i18n/messages'

const { locale, setLocale, t, localizeCheckName, localizeCheckDetail } = useI18n()
const { theme, setTheme } = useTheme()

const doctor = ref<DoctorResponse | null>(null)
const config = ref<ConfigResponse | null>(null)
const error = ref('')
const draft = ref<Record<string, string>>({})
const editing = ref<Record<string, boolean>>({})
const saving = ref('')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const themeOptions = computed<{ id: ThemeMode; label: string }[]>(() => [
  { id: 'system', label: t('theme.system') },
  { id: 'dark', label: t('theme.dark') },
  { id: 'light', label: t('theme.light') },
])

const localeOptions = computed<{ id: Locale; label: string }[]>(() => [
  { id: 'zh', label: t('lang.zh') },
  { id: 'en', label: t('lang.en') },
])

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

async function load() {
  error.value = ''
  try {
    ;[doctor.value, config.value] = await Promise.all([getDoctor(), getConfig()])
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}

const TYPE_KEY: Record<string, MessageKey> = {
  image: 'type.image',
  video: 'type.video',
  audio: 'type.audio',
  font: 'type.font',
  effect: 'type.effect',
  model3d: 'type.model3d',
  code: 'type.code',
}

function isKeyless(p: ProviderStatus): boolean {
  return p.requiresKey === false || p.id === 'mixkit'
}

function providerScope(p: ProviderStatus): string {
  if (p.types && p.types.length > 0) {
    return p.types.map((tp) => (TYPE_KEY[tp] ? t(TYPE_KEY[tp]) : tp)).join(' · ')
  }
  if (p.id === 'freesound') return t('settings.providerScope.freesound')
  if (p.id === 'mixkit') return t('settings.providerScope.mixkit')
  return t('settings.providerScope.default')
}

function maskedKey(p: ProviderStatus): string {
  const entry = config.value?.config.providers?.[p.id]
  if (!entry) return ''
  const field = p.id === 'freesound' ? 'token' : 'apiKey'
  const val = entry[field]
  return typeof val === 'string' && val.length > 0 ? '••••••••••••' : ''
}

async function save(p: ProviderStatus) {
  const field = p.id === 'freesound' ? 'token' : 'apiKey'
  const key = `providers.${p.id}.${field}`
  const value = (draft.value[p.id] ?? '').trim()
  if (!value) {
    showToast(t('settings.pasteKeyFirst'))
    return
  }
  saving.value = p.id
  try {
    config.value = await saveConfigPath(key, value)
    draft.value[p.id] = ''
    editing.value[p.id] = false
    showToast(t('settings.savedKey', { name: p.displayName }))
  } catch (e) {
    showToast(e instanceof Error ? e.message : t('common.saveFailed'))
  } finally {
    saving.value = ''
  }
}

function envChecks() {
  return doctor.value?.checks.filter((c) => c.name !== '素材来源') ?? []
}

onMounted(load)
</script>

<template>
  <section class="h-full overflow-y-auto">
    <header class="flex h-14 items-center gap-4 border-b border-line px-6">
      <h1 class="text-base font-semibold text-fg">{{ t('settings.title') }}</h1>
      <span class="font-mono text-xs tracking-wide text-fg-muted">{{ t('settings.subtitle') }}</span>
    </header>

    <div class="p-6">
      <div
        v-if="error"
        class="max-w-2xl rounded-xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-fg"
      >
        {{ t('common.connectError', { error }) }}
        <button
          type="button"
          class="mt-2 block rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs text-fg-2"
          @click="load"
        >
          {{ t('common.retry') }}
        </button>
      </div>

      <template v-else>
        <div class="max-w-2xl">
          <h2 class="mb-2.5 mt-0 text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">
            {{ t('settings.appearance') }}
          </h2>
          <div class="rounded-xl border border-line bg-surface shadow-[var(--card-shadow)]">
            <div class="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
              <span class="w-24 flex-none text-[13px] font-medium text-fg">{{ t('theme.label') }}</span>
              <div
                class="inline-flex rounded-lg border border-line bg-bg p-0.5"
                role="radiogroup"
                :aria-label="t('theme.label')"
              >
                <button
                  v-for="opt in themeOptions"
                  :key="opt.id"
                  type="button"
                  role="radio"
                  :aria-checked="theme === opt.id"
                  class="rounded-md px-3 py-1 text-xs font-medium transition-colors"
                  :class="
                    theme === opt.id
                      ? 'bg-elevated text-fg shadow-xs ring-1 ring-line-strong'
                      : 'text-fg-3 hover:text-fg'
                  "
                  @click="setTheme(opt.id)"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-3 px-4 py-3">
              <span class="w-24 flex-none text-[13px] font-medium text-fg">{{ t('lang.label') }}</span>
              <div
                class="inline-flex rounded-lg border border-line bg-bg p-0.5"
                role="radiogroup"
                :aria-label="t('lang.label')"
              >
                <button
                  v-for="opt in localeOptions"
                  :key="opt.id"
                  type="button"
                  role="radio"
                  :aria-checked="locale === opt.id"
                  class="rounded-md px-3 py-1 text-xs font-medium transition-colors"
                  :class="
                    locale === opt.id
                      ? 'bg-elevated text-fg shadow-xs ring-1 ring-line-strong'
                      : 'text-fg-3 hover:text-fg'
                  "
                  @click="setLocale(opt.id)"
                >
                  {{ opt.label }}
                </button>
              </div>
            </div>
          </div>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">
            {{ t('settings.providers') }}
          </h2>
          <div class="rounded-xl border border-line bg-surface shadow-[var(--card-shadow)]">
            <div
              v-for="p in config?.providers ?? []"
              :key="p.id"
              class="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0"
            >
              <span class="w-32 flex-none text-[13px] font-medium text-fg">
                {{ p.displayName }}
                <span class="mt-px block text-xs font-normal text-fg-muted">{{ providerScope(p) }}</span>
              </span>
              <span class="inline-flex w-20 flex-none items-center gap-1.5 text-xs text-fg-3">
                <span
                  class="h-1.5 w-1.5 flex-none rounded-full"
                  :class="
                    p.configured && !isKeyless(p)
                      ? 'bg-ok-fg'
                      : isKeyless(p)
                        ? 'bg-fg-muted'
                        : 'bg-warn-fg'
                  "
                />
                {{
                  isKeyless(p)
                    ? t('settings.status.keyless')
                    : p.configured
                      ? t('settings.status.configured')
                      : t('settings.status.unconfigured')
                }}
              </span>

              <template v-if="isKeyless(p)">
                <span class="min-w-0 flex-1 text-xs text-fg-muted">{{ t('settings.keylessHint') }}</span>
              </template>

              <template v-else-if="!p.configured || editing[p.id]">
                <input
                  v-model="draft[p.id]"
                  :placeholder="t('settings.keyPlaceholder', { name: p.displayName, field: p.id === 'freesound' ? 'token' : 'API key' })"
                  :aria-label="t('settings.keyAria', { name: p.displayName })"
                  class="min-w-0 flex-1 rounded-lg border border-line-strong bg-bg px-2.5 py-1.5 font-mono text-xs text-fg outline-none placeholder:text-fg-placeholder focus:border-accent-border focus:ring-3 focus:ring-accent-ring"
                >
                <button
                  type="button"
                  class="flex-none rounded-lg border border-line-strong px-2.5 py-1 text-xs text-fg-2 transition-colors hover:bg-hover"
                  :disabled="saving === p.id"
                  @click="save(p)"
                >
                  {{ saving === p.id ? t('settings.saving') : t('settings.save') }}
                </button>
                <button
                  v-if="p.configured"
                  type="button"
                  class="flex-none rounded-lg px-2 py-1 text-xs text-fg-muted hover:text-fg"
                  @click="editing[p.id] = false; draft[p.id] = ''"
                >
                  {{ t('settings.cancel') }}
                </button>
              </template>

              <template v-else>
                <span class="min-w-0 flex-1 truncate font-mono text-xs text-fg-muted">{{ maskedKey(p) }}</span>
                <button
                  type="button"
                  class="flex-none rounded-lg border border-line-strong px-2.5 py-1 text-xs text-fg-2 transition-colors hover:bg-hover"
                  @click="editing[p.id] = true"
                >
                  {{ t('settings.changeKey') }}
                </button>
              </template>
            </div>
          </div>
          <p class="mt-2 text-xs leading-6 text-fg-muted">
            {{ t('settings.keyStorageNotePrefix') }}
            <code class="rounded bg-elevated px-1.5 py-0.5 text-fg-2">~/.assetbin/config.json</code>
            {{ t('settings.keyStorageNoteSuffix') }}
          </p>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">
            {{ t('settings.runtime') }}
          </h2>
          <div class="rounded-xl border border-line bg-surface shadow-[var(--card-shadow)]">
            <div
              v-for="c in envChecks()"
              :key="c.name"
              class="flex items-center gap-3 border-b border-line px-4 py-3 text-[13px] last:border-b-0"
            >
              <span class="w-24 flex-none font-medium text-fg">{{ localizeCheckName(c.name) }}</span>
              <span
                class="min-w-0 flex-1 truncate font-mono text-xs"
                :class="c.ok ? 'text-fg-3' : 'text-warn-fg'"
                :title="localizeCheckDetail(c.detail)"
              >{{ localizeCheckDetail(c.detail) }}</span>
              <svg
                class="ml-auto flex-none"
                :class="c.ok ? 'text-ok-fg' : 'text-warn-fg'"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                aria-hidden="true"
              >
                <path v-if="c.ok" d="M5 12.5l4.5 4.5L19 7.5" />
                <template v-else>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7.5v5.5M12 16.5v.3" />
                </template>
              </svg>
            </div>
          </div>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">
            {{ t('settings.libraryDir') }}
          </h2>
          <div class="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-[var(--card-shadow)]">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              class="flex-none text-fg-muted"
              aria-hidden="true"
            >
              <path d="M3.5 7.5a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2v8a2 2 0 01-2 2h-13a2 2 0 01-2-2z" />
            </svg>
            <span class="min-w-0 flex-1 truncate font-mono text-[12.5px] text-fg-2">
              {{ doctor?.checks.find((c) => c.name === '配置目录')?.detail ?? '~/.assetbin' }}
            </span>
            <span class="ml-auto font-mono text-xs text-fg-muted">{{ t('settings.localBadge') }}</span>
          </div>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-fg-muted">
            {{ t('settings.about') }}
          </h2>
          <div class="rounded-xl border border-line bg-surface shadow-[var(--card-shadow)]">
            <div class="flex items-center gap-3 border-b border-line px-4 py-3 text-[13px]">
              <span class="w-24 flex-none text-xs text-fg-muted">{{ t('settings.about.version') }}</span>
              <span class="text-[12.5px] font-mono text-fg-2">assetbin {{ doctor?.version ?? '—' }}</span>
            </div>
            <div class="flex items-center gap-3 border-b border-line px-4 py-3 text-[13px]">
              <span class="w-24 flex-none text-xs text-fg-muted">{{ t('settings.about.license') }}</span>
              <span class="text-[12.5px] text-fg-2">MIT License</span>
            </div>
            <div class="flex items-center gap-3 px-4 py-3 text-[13px]">
              <span class="w-24 flex-none text-xs text-fg-muted">{{ t('settings.about.repo') }}</span>
              <span class="text-[12.5px] text-fg-2">github.com/niklauslu/AssetBin</span>
            </div>
          </div>
        </div>
      </template>
    </div>

    <div
      class="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-line-strong bg-elevated px-4 py-2 text-[12.5px] tracking-wide text-fg opacity-0 shadow-[var(--toast-shadow)] transition-opacity"
      :class="{ 'opacity-100': toast }"
      role="status"
      aria-live="polite"
    >{{ toast }}</div>
  </section>
</template>
