<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { type AssetsResponse, getAssets } from '../api'
import { useI18n } from '../i18n'
import type { MessageKey } from '../i18n/messages'

const router = useRouter()
const { t } = useI18n()

const data = ref<AssetsResponse | null>(null)
const error = ref('')
const loading = ref(true)
const q = ref('')
const activeType = ref('')
const activeCategory = ref('')

const CATEGORY_MAP: Record<string, string[]> = {
  video: ['broll', 'archive', 'overlay', 'background'],
  image: ['photo', 'artwork', 'texture', 'hdri', 'icon', 'sticker'],
  audio: ['bgm', 'sfx', 'ambience'],
  font: ['sans', 'serif', 'mono', 'display', 'handwriting'],
  effect: ['lottie', 'overlay', 'lut'],
  model3d: ['prop', 'scene', 'tech', 'character'],
  code: ['transition', 'motion', 'shader', 'ffmpeg', 'template'],
}

const types = computed(() => [
  { id: '', label: t('type.all') },
  { id: 'image', label: t('type.image') },
  { id: 'video', label: t('type.video') },
  { id: 'audio', label: t('type.audio') },
  { id: 'font', label: t('type.font') },
  { id: 'effect', label: t('type.effect') },
  { id: 'model3d', label: t('type.model3d') },
  { id: 'code', label: t('type.code') },
])

function categoryLabel(cat: string): string {
  const key = `cat.${cat}` as MessageKey
  return t(key)
}

const categories = computed(() => {
  const list = CATEGORY_MAP[activeType.value]
  if (!list) return []
  return [{ id: '', label: t('cat.all') }, ...list.map((id) => ({ id, label: categoryLabel(id) }))]
})

const OPEN_SOURCE = /^(CC0|OFL|MIT|ISC|Apache|Public Domain)/i

let timer: ReturnType<typeof setTimeout> | null = null
function onInput() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(load, 300)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await getAssets({
      q: q.value || undefined,
      type: activeType.value || undefined,
      category: activeCategory.value || undefined,
    })
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
}

function switchType(id: string) {
  activeType.value = id
  activeCategory.value = ''
  load()
}

function switchCategory(id: string) {
  activeCategory.value = id
  load()
}

function durText(sec: number | null): string {
  if (!sec) return ''
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

onMounted(load)
</script>

<template>
  <section class="flex h-full flex-col">
    <header class="flex h-14 flex-none items-center gap-4 border-b border-line px-6">
      <h1 class="text-base font-semibold text-fg">{{ t('library.title') }}</h1>
      <span class="font-mono text-xs tracking-wide text-fg-muted">
        {{ loading ? t('common.loading') : t('library.count', { count: data?.total ?? 0 }) }}
      </span>
      <div
        class="ml-auto flex w-84 items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 py-1.5 focus-within:border-accent-border focus-within:ring-3 focus-within:ring-accent-ring"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          class="flex-none text-fg-muted"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
        <input
          v-model="q"
          type="search"
          :placeholder="t('library.searchPlaceholder')"
          :aria-label="t('library.searchAria')"
          autocomplete="off"
          class="w-full bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-placeholder"
          @input="onInput"
        >
      </div>
    </header>

    <div class="border-b border-line px-6 py-3">
      <div class="flex flex-wrap items-center gap-1">
        <button
          v-for="item in types"
          :key="item.id"
          type="button"
          class="rounded-full px-3 py-1.5 text-[12.5px] font-medium tracking-wide transition-colors"
          :class="
            activeType === item.id
              ? 'bg-elevated text-fg ring-1 ring-line-strong'
              : 'text-fg-3 hover:bg-hover hover:text-fg'
          "
          @click="switchType(item.id)"
        >
          {{ item.label }}
        </button>
      </div>
      <div v-if="categories.length" class="mt-2 flex flex-wrap items-center gap-1">
        <button
          v-for="cat in categories"
          :key="cat.id"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
          :class="
            activeCategory === cat.id
              ? 'bg-accent/15 text-accent ring-1 ring-accent-border'
              : 'text-fg-muted hover:bg-hover hover:text-fg-2'
          "
          @click="switchCategory(cat.id)"
        >
          {{ cat.label }}
        </button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto p-6">
      <div
        v-if="error"
        class="mx-auto mt-16 max-w-md rounded-xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-fg"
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

      <div
        v-else-if="loading"
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        :aria-label="t('library.loadingAria')"
      >
        <div
          v-for="i in 8"
          :key="i"
          class="overflow-hidden rounded-xl border border-line bg-surface"
        >
          <div class="aspect-video animate-pulse bg-elevated" />
          <div class="space-y-2 p-3">
            <div class="h-2.5 w-3/4 animate-pulse rounded bg-elevated" />
            <div class="h-2.5 w-1/2 animate-pulse rounded bg-elevated" />
          </div>
        </div>
      </div>

      <div
        v-else-if="data && data.total === 0"
        class="mt-20 flex flex-col items-center gap-3 text-center"
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          class="text-fg-muted"
          aria-hidden="true"
        >
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
          <path d="M10 9.5l5 2.8-5 2.8z" />
        </svg>
        <div class="text-[15px] font-semibold text-fg-2">
          {{ q ? t('library.emptyQueryTitle', { q }) : t('library.emptyTitle') }}
        </div>
        <p class="max-w-md text-sm leading-7 text-fg-muted">
          {{ q ? t('library.emptyQueryHint') : t('library.emptyHint') }}
          <code class="rounded bg-elevated px-1.5 py-0.5 text-fg-2">assetbin search{{ q ? ` ${q}` : '' }} --json</code>
        </p>
        <button
          v-if="q"
          type="button"
          class="rounded-lg border border-line-strong px-3 py-1.5 text-xs text-fg-2 hover:bg-hover"
          @click="q = ''; load()"
        >
          {{ t('library.clearSearch') }}
        </button>
      </div>

      <div
        v-else-if="data"
        class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <button
          v-for="a in data.items"
          :key="a.id"
          type="button"
          :title="a.title"
          class="overflow-hidden rounded-xl border border-line bg-surface text-left shadow-[var(--card-shadow)] transition-colors hover:border-line-strong"
          @click="router.push(`/assets/${encodeURIComponent(a.id)}`)"
        >
          <span class="relative block aspect-video bg-elevated">
            <img
              v-if="a.thumbUrl"
              :src="a.thumbUrl"
              :alt="a.title"
              class="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
            >
            <span
              v-if="a.duration"
              class="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-xs text-zinc-100 backdrop-blur"
            >{{ durText(a.duration) }}</span>
          </span>
          <span class="block p-3">
            <span class="block truncate text-[13px] font-medium text-fg">{{ a.title }}</span>
            <span class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-normal text-fg-muted">
              <span class="whitespace-nowrap">{{ a.source ?? t('common.local') }}</span>
              <span v-if="a.category" class="whitespace-nowrap text-fg-3">{{ categoryLabel(a.category) }}</span>
              <span v-if="a.width" class="whitespace-nowrap">{{ a.width }}×{{ a.height }}</span>
              <span
                v-if="a.license"
                class="ml-auto flex-none rounded-full px-2 py-px font-medium tracking-wide"
                :class="
                  OPEN_SOURCE.test(a.license)
                    ? 'bg-ok-bg text-ok-fg ring-1 ring-ok-border'
                    : 'bg-elevated text-fg-3 ring-1 ring-line'
                "
              >{{ a.license }}</span>
            </span>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>
