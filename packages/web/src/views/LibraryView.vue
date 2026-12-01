<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { type AssetsResponse, getAssets } from '../api'

const router = useRouter()
const data = ref<AssetsResponse | null>(null)
const error = ref('')
const loading = ref(true)
const q = ref('')
const activeType = ref('')

const types = [
  { id: '', label: '全部' },
  { id: 'image', label: '图片' },
  { id: 'video', label: '视频' },
  { id: 'audio', label: '音频' },
  { id: 'font', label: '字体' },
  { id: 'effect', label: '特效' },
  { id: 'code', label: '代码' },
]

const OPEN_SOURCE = /^(CC0|OFL|MIT)/i

let timer: ReturnType<typeof setTimeout> | null = null
function onInput() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(load, 300)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await getAssets({ q: q.value || undefined, type: activeType.value || undefined })
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
}

function switchType(id: string) {
  activeType.value = id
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
    <header class="flex h-14 flex-none items-center gap-4 border-b border-white/6 px-6">
      <h1 class="text-base font-semibold text-zinc-100">库</h1>
      <span class="font-mono text-xs tracking-wide text-zinc-500">
        {{ loading ? '读取中…' : `共 ${data?.total ?? 0} 条素材` }}
      </span>
      <div class="ml-auto flex w-84 items-center gap-2 rounded-lg border border-white/8 bg-[#101111] px-3 py-1.5 focus-within:border-[#55b3ff]/50 focus-within:ring-3 focus-within:ring-[#55b3ff]/14">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-zinc-500" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
        <input
          v-model="q"
          type="search"
          placeholder="搜索标题、标签、内容…"
          autocomplete="off"
          class="w-full bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-600"
          @input="onInput"
        >
      </div>
    </header>

    <div class="flex items-center gap-1 border-b border-white/6 px-6 py-3">
      <button
        v-for="t in types"
        :key="t.id"
        class="rounded-full px-3 py-1.5 text-[12.5px] font-medium tracking-wide transition-colors"
        :class="activeType === t.id ? 'bg-[#1b1c1e] text-zinc-100 ring-1 ring-white/12' : 'text-zinc-400 hover:bg-white/3 hover:text-zinc-200'"
        @click="switchType(t.id)"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto p-6">
      <div v-if="error" class="mx-auto mt-16 max-w-md rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-300">
        无法连接本地服务：{{ error }}
        <button class="mt-2 block rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200" @click="load">重试</button>
      </div>

      <div v-else-if="loading" class="grid grid-cols-4 gap-4" aria-label="加载中">
        <div v-for="i in 8" :key="i" class="overflow-hidden rounded-xl border border-white/6 bg-[#101111]">
          <div class="aspect-video animate-pulse bg-[#1b1c1e]" />
          <div class="space-y-2 p-3">
            <div class="h-2.5 w-3/4 animate-pulse rounded bg-[#1b1c1e]" />
            <div class="h-2.5 w-1/2 animate-pulse rounded bg-[#1b1c1e]" />
          </div>
        </div>
      </div>

      <div v-else-if="data && data.total === 0" class="mt-20 flex flex-col items-center gap-3 text-center">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="text-zinc-500" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5" /><path d="M10 9.5l5 2.8-5 2.8z" /></svg>
        <div class="text-[15px] font-semibold text-zinc-300">{{ q ? `没有匹配「${q}」的素材` : '库还是空的' }}</div>
        <p class="max-w-md text-sm leading-7 text-zinc-500">
          {{ q ? '换个更短的关键词，或上网补库：' : '用命令行补库：' }}
          <code class="rounded bg-[#1b1c1e] px-1.5 py-0.5 text-zinc-300">aicliplib search{{ q ? ` ${q}` : '' }} --json</code>
        </p>
        <button v-if="q" class="rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200" @click="q = ''; load()">清空搜索</button>
      </div>

      <div v-else-if="data" class="grid grid-cols-4 gap-4">
        <button
          v-for="a in data.items"
          :key="a.id"
          :title="a.title"
          class="overflow-hidden rounded-xl border border-white/6 bg-[#101111] text-left shadow-[0_0_0_1px_rgb(27,28,30)] transition-colors hover:border-white/12"
          @click="router.push(`/assets/${encodeURIComponent(a.id)}`)"
        >
          <span class="relative block aspect-video bg-[#1b1c1e]">
            <img v-if="a.thumbUrl" :src="a.thumbUrl" :alt="a.title" class="absolute inset-0 h-full w-full object-cover" loading="lazy">
            <span v-if="a.duration" class="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-xs text-zinc-100 backdrop-blur">{{ durText(a.duration) }}</span>
          </span>
          <span class="block p-3">
            <span class="block truncate text-[13px] font-medium text-zinc-100">{{ a.title }}</span>
            <span class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-normal text-zinc-500">
              <span class="whitespace-nowrap">{{ a.source ?? '本地' }}</span>
              <span v-if="a.width" class="whitespace-nowrap">{{ a.width }}×{{ a.height }}</span>
              <span
                v-if="a.license"
                class="ml-auto flex-none rounded-full px-2 py-px font-medium tracking-wide"
                :class="OPEN_SOURCE.test(a.license) ? 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/25' : 'bg-[#1b1c1e] text-zinc-400 ring-1 ring-white/6'"
              >{{ a.license }}</span>
            </span>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>
