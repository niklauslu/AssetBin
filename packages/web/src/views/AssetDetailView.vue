<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { type AssetDetail, getAsset } from '../api'
import { useI18n } from '../i18n'
import type { MessageKey } from '../i18n/messages'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const data = ref<AssetDetail | null>(null)
const error = ref('')
const inPoint = ref('00:02.0')
const outPoint = ref('00:06.5')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const DUR_TOTAL = 12

function showToast(msg: string) {
  toast.value = msg
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 1800)
}

async function load() {
  error.value = ''
  try {
    data.value = await getAsset(decodeURIComponent(route.params.id as string))
    const d = data.value.item.duration
    if (d && d > 2) {
      inPoint.value = '00:02.0'
      outPoint.value = fmt(Math.min(6.5, d))
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`
}

function toSec(str: string): number {
  const m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(str.trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : Number.NaN
}

const cmd = computed(() => {
  const item = data.value?.item
  if (!item?.path) return ''
  const file = item.path.split('/').pop() ?? 'input.mp4'
  const inV = toSec(inPoint.value)
  const outV = toSec(outPoint.value)
  if (!Number.isFinite(inV) || !Number.isFinite(outV) || outV <= inV) return t('detail.trimInvalid')
  return `ffmpeg -ss ${inPoint.value} -to ${outPoint.value} -i ${file} -c copy clip.mp4`
})

const range = computed(() => {
  const item = data.value?.item
  const total = item?.duration ?? DUR_TOTAL
  const inV = toSec(inPoint.value)
  const outV = toSec(outPoint.value)
  const left = Math.min(Math.max((Number.isFinite(inV) ? inV : 0) / total, 0), 1)
  const right = Math.min(Math.max((Number.isFinite(outV) ? outV : total) / total, 0), 1)
  return { left: `${left * 100}%`, width: `${Math.max((right - left) * 100, 0)}%` }
})

async function copy(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text)
    showToast(label)
  } catch {
    showToast(t('common.copyFailed'))
  }
}

function typeDetailLabel(type: string): string {
  const map: Record<string, MessageKey> = {
    video: 'typeDetail.video',
    audio: 'typeDetail.audio',
    font: 'typeDetail.font',
    effect: 'typeDetail.effect',
    model3d: 'typeDetail.model3d',
    code: 'typeDetail.code',
    image: 'typeDetail.image',
  }
  const key = map[type]
  return key ? t(key) : type
}

function categoryLabel(cat: string | null): string {
  if (!cat) return '—'
  const key = `cat.${cat}` as MessageKey
  return t(key)
}

const metaRows = computed(() => {
  const item = data.value?.item
  if (!item) return []
  return [
    [t('detail.meta.type'), typeDetailLabel(item.type), true],
    [t('detail.meta.category'), categoryLabel(item.category), true],
    [t('detail.meta.source'), item.source ?? t('common.local'), true],
    [t('detail.meta.author'), item.author ?? '—', true],
    [t('detail.meta.resolution'), item.width ? `${item.width}×${item.height}` : '—', false],
    [t('detail.meta.duration'), item.duration ? fmt(item.duration) : '—', false],
    [t('detail.meta.size'), item.size ? `${(item.size / 1024 / 1024).toFixed(1)} MB` : '—', false],
    [t('detail.meta.codec'), item.mime ?? '—', false],
    [t('detail.meta.path'), item.path ?? t('detail.textAssetPath'), true],
  ] as [string, string, boolean][]
})

onMounted(load)
</script>

<template>
  <section class="h-full overflow-y-auto p-6">
    <template v-if="error">
      <div class="mx-auto mt-16 max-w-md rounded-xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-fg">
        {{ t('common.connectError', { error }) }}
        <button
          type="button"
          class="mt-2 block rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs text-fg-2"
          @click="load"
        >
          {{ t('common.retry') }}
        </button>
      </div>
    </template>

    <template v-else-if="data">
      <div class="mb-3.5 flex items-center gap-2 text-xs text-fg-muted">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-fg-3 hover:bg-hover hover:text-fg"
          @click="router.push('/')"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
          {{ t('detail.back') }}
        </button>
        <span>/</span>
        <span class="truncate text-fg-2" :title="data.item.title">{{ data.item.title }}</span>
      </div>

      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_360px]">
        <div>
          <div class="overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--card-shadow)]">
            <video
              v-if="data.item.type === 'video' && data.item.previewUrl"
              :src="data.item.previewUrl"
              controls
              class="aspect-video w-full bg-black"
            />
            <img
              v-else-if="data.item.type === 'image' && data.item.previewUrl"
              :src="data.item.previewUrl"
              :alt="data.item.title"
              class="w-full"
            >
            <audio
              v-else-if="data.item.type === 'audio' && data.item.previewUrl"
              :src="data.item.previewUrl"
              controls
              class="w-full p-3"
            />
            <div v-else class="flex aspect-video items-center justify-center bg-elevated px-6 text-center text-sm text-fg-muted">
              {{
                data.item.type === 'code'
                  ? t('detail.codePreview')
                  : data.item.type === 'model3d'
                    ? t('detail.model3dPreview')
                    : t('detail.unsupportedPreview')
              }}
            </div>
          </div>

          <div
            v-if="data.item.type === 'video' || data.item.type === 'audio'"
            class="mt-4 rounded-xl border border-line bg-surface p-4 shadow-[var(--card-shadow)]"
          >
            <div class="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-fg">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                aria-hidden="true"
              >
                <path d="M6 4v16M18 4v16" />
                <path d="M6 9h12M6 15h12" opacity="0.9" />
              </svg>
              {{ t('detail.trimTitle') }}
              <span class="ml-auto text-xs font-normal tracking-wide text-fg-muted">{{ t('detail.trimHint') }}</span>
            </div>
            <div class="mt-3 flex items-center gap-3">
              <div class="relative h-1.5 flex-1 rounded bg-track">
                <span class="absolute inset-y-0 rounded bg-accent opacity-85" :style="range" />
                <span
                  class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg ring-2 ring-surface"
                  :style="{ left: range.left }"
                />
              </div>
              <span class="font-mono text-xs text-fg-3">
                {{ inPoint }} / {{ data.item.duration ? fmt(data.item.duration) : '--:--' }}
              </span>
            </div>
            <div class="mt-3 flex gap-3">
              <div>
                <label for="inPoint" class="text-xs font-medium uppercase tracking-[0.06em] text-fg-3">
                  {{ t('detail.inPoint') }}
                </label>
                <input
                  id="inPoint"
                  v-model="inPoint"
                  inputmode="decimal"
                  class="mt-1.5 block w-24 rounded-lg border border-line-strong bg-bg px-2.5 py-1.5 font-mono text-[12.5px] text-fg focus:border-accent-border focus:outline-none focus:ring-3 focus:ring-accent-ring"
                >
              </div>
              <div>
                <label for="outPoint" class="text-xs font-medium uppercase tracking-[0.06em] text-fg-3">
                  {{ t('detail.outPoint') }}
                </label>
                <input
                  id="outPoint"
                  v-model="outPoint"
                  inputmode="decimal"
                  class="mt-1.5 block w-24 rounded-lg border border-line-strong bg-bg px-2.5 py-1.5 font-mono text-[12.5px] text-fg focus:border-accent-border focus:outline-none focus:ring-3 focus:ring-accent-ring"
                >
              </div>
            </div>
            <div class="mt-3 flex items-center gap-2.5 rounded-lg border border-line bg-bg px-3 py-2">
              <code class="min-w-0 flex-1 truncate font-mono text-xs leading-normal text-fg-2" :title="cmd">{{ cmd }}</code>
              <button
                type="button"
                class="flex-none rounded-lg border border-line-strong px-2.5 py-1 text-xs text-fg-2 transition-colors hover:bg-hover"
                @click="copy(cmd, t('detail.copiedCmd'))"
              >
                {{ t('detail.copyCmd') }}
              </button>
            </div>
          </div>
        </div>

        <aside class="rounded-xl border border-line bg-surface p-4 shadow-[var(--card-shadow)]">
          <h2 class="text-[19px] font-semibold leading-snug tracking-tight text-fg">{{ data.item.title }}</h2>
          <div v-if="data.tags.length" class="mt-2.5 flex flex-wrap gap-1.5">
            <span
              v-for="tag in data.tags"
              :key="tag"
              class="rounded-full border border-line bg-elevated px-2.5 py-0.5 text-xs text-fg-3"
            >{{ tag }}</span>
          </div>
          <div class="mt-3.5 border-t border-line">
            <div
              v-for="[k, v, sans] in metaRows"
              :key="k"
              class="flex justify-between gap-3 border-b border-line py-1.5"
            >
              <span class="flex-none text-xs text-fg-muted">{{ k }}</span>
              <span
                class="min-w-0 truncate text-right text-[12.5px] text-fg-2"
                :class="sans ? '' : 'font-mono'"
                :title="v"
              >{{ v }}</span>
            </div>
          </div>
          <div v-if="data.item.license" class="mt-3 rounded-lg border border-line bg-bg p-3">
            <div class="flex items-center gap-1.5 text-[12.5px] font-medium text-fg">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                class="text-ok-fg"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="8.5" />
                <path d="M8.5 12l2.5 2.5 4.5-5" />
              </svg>
              {{ data.item.license }}
            </div>
            <p class="mt-1 text-xs leading-6 text-fg-3">{{ t('detail.licenseNote') }}</p>
            <a
              v-if="data.item.sourceUrl"
              :href="data.item.sourceUrl"
              target="_blank"
              rel="noreferrer"
              class="text-xs text-fg-2 underline underline-offset-2 hover:text-fg"
            >{{ t('detail.viewSource') }}</a>
          </div>
          <div class="mt-3.5 grid gap-2">
            <button
              v-if="data.item.path"
              type="button"
              class="rounded-lg bg-accent px-4 py-2 text-center text-[13px] font-medium text-accent-fg shadow-[var(--btn-accent-shadow)] transition-opacity hover:opacity-85"
              @click="copy(data.item.path as string, t('detail.copiedPath'))"
            >
              {{ t('detail.copyPath') }}
            </button>
            <button
              type="button"
              class="rounded-lg border border-line-strong px-4 py-2 text-center text-[13px] text-fg-2 transition-colors hover:bg-hover"
              @click="showToast(t('detail.revealToast'))"
            >
              {{ t('detail.revealInFinder') }}
            </button>
          </div>
        </aside>
      </div>
    </template>

    <div v-else class="grid h-40 place-items-center text-sm text-fg-muted">{{ t('common.loading') }}</div>

    <div
      class="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-line-strong bg-elevated px-4 py-2 text-[12.5px] tracking-wide text-fg opacity-0 shadow-[var(--toast-shadow)] transition-opacity"
      :class="{ 'opacity-100': toast }"
      role="status"
      aria-live="polite"
    >{{ toast }}</div>
  </section>
</template>
