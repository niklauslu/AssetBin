<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { type AssetDetail, getAsset } from '../api'

const route = useRoute()
const router = useRouter()
const data = ref<AssetDetail | null>(null)
const error = ref('')
const inPoint = ref('00:02.0')
const outPoint = ref('00:06.5')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

const DUR_TOTAL = 12 // 打点比例条按已知时长绘制；详情接口给真实时长后替换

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
  if (!Number.isFinite(inV) || !Number.isFinite(outV) || outV <= inV)
    return '入点需早于出点（格式 mm:ss.s）'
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
    showToast('复制失败，请手动选择')
  }
}

const metaRows = computed(() => {
  const item = data.value?.item
  if (!item) return []
  return [
    [
      '类型',
      {
        video: '视频 / 空镜',
        audio: '音频',
        font: '字体',
        effect: '特效 / 叠加',
        code: '代码示例',
        image: '图片',
      }[item.type] ?? item.type,
      true,
    ],
    ['来源', item.source ?? '本地', true],
    ['作者', item.author ?? '—', true],
    ['分辨率', item.width ? `${item.width}×${item.height}` : '—', false],
    ['时长', item.duration ? fmt(item.duration) : '—', false],
    ['大小', item.size ? `${(item.size / 1024 / 1024).toFixed(1)} MB` : '—', false],
    ['编码', item.mime ?? '—', false],
    ['本地路径', item.path ?? '（文本素材，存于数据库）', true],
  ] as [string, string, boolean][]
})

onMounted(load)
</script>

<template>
  <section class="h-full overflow-y-auto p-6">
    <template v-if="error">
      <div class="mx-auto mt-16 max-w-md rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-300">
        {{ error }}
        <button class="mt-2 block rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200" @click="load">重试</button>
      </div>
    </template>

    <template v-else-if="data">
      <div class="mb-3.5 flex items-center gap-2 text-xs text-zinc-500">
        <button class="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-zinc-400 hover:bg-white/3 hover:text-zinc-200" @click="router.push('/')">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          返回库
        </button>
        <span>/</span>
        <span class="text-zinc-300">{{ data.item.title }}</span>
      </div>

      <div class="grid grid-cols-[1fr_360px] items-start gap-5">
        <div>
          <div class="overflow-hidden rounded-xl border border-white/6 bg-[#101111] shadow-[0_0_0_1px_rgb(27,28,30)]">
            <video v-if="data.item.type === 'video' && data.item.previewUrl" :src="data.item.previewUrl" controls class="aspect-video w-full bg-black" />
            <img v-else-if="data.item.type === 'image' && data.item.previewUrl" :src="data.item.previewUrl" :alt="data.item.title" class="w-full">
            <audio v-else-if="data.item.type === 'audio' && data.item.previewUrl" :src="data.item.previewUrl" controls class="w-full p-3" />
            <div v-else class="flex aspect-video items-center justify-center bg-[#1b1c1e] text-sm text-zinc-500">
              {{ data.item.type === 'code' ? '代码素材：正文在 info 里' : '该类型暂不支持在线预览' }}
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-white/6 bg-[#101111] p-4">
            <div class="flex items-center gap-2 text-[13px] font-semibold text-zinc-200">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 4v16M18 4v16" /><path d="M6 9h12M6 15h12" opacity="0.9" /></svg>
              截一段用
              <span class="ml-auto text-[11px] font-normal tracking-wide text-zinc-500">库里的长素材，打好入出点直接出裁剪命令</span>
            </div>
            <div class="mt-3 flex items-center gap-3">
              <div class="relative h-1 flex-1 rounded bg-[#222325]">
                <span class="absolute inset-y-0 bg-[#55b3ff] opacity-85 rounded" :style="range" />
                <span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-100" :style="{ left: range.left }" />
              </div>
              <span class="font-mono text-xs text-zinc-400">{{ inPoint }} / {{ data.item.duration ? fmt(data.item.duration) : '--:--' }}</span>
            </div>
            <div class="mt-3 flex gap-3">
              <div>
                <label for="inPoint" class="text-xs font-medium uppercase tracking-[0.06em] text-zinc-400">入点</label>
                <input id="inPoint" v-model="inPoint" inputmode="decimal" class="mt-1.5 w-24 rounded-lg border border-white/8 bg-[#07080a] px-2.5 py-1.5 font-mono text-[12.5px] text-zinc-100 focus:border-[#55b3ff]/50 focus:outline-none focus:ring-3 focus:ring-[#55b3ff]/14">
              </div>
              <div>
                <label for="outPoint" class="text-xs font-medium uppercase tracking-[0.06em] text-zinc-400">出点</label>
                <input id="outPoint" v-model="outPoint" inputmode="decimal" class="mt-1.5 w-24 rounded-lg border border-white/8 bg-[#07080a] px-2.5 py-1.5 font-mono text-[12.5px] text-zinc-100 focus:border-[#55b3ff]/50 focus:outline-none focus:ring-3 focus:ring-[#55b3ff]/14">
              </div>
            </div>
            <div class="mt-3 flex items-center gap-2.5 rounded-lg border border-white/6 bg-[#07080a] px-3 py-2">
              <code class="min-w-0 flex-1 truncate font-mono text-xs leading-normal text-zinc-300">{{ cmd }}</code>
              <button class="flex-none rounded-lg border border-white/12 px-2.5 py-1 text-xs text-zinc-200 transition-opacity hover:opacity-70" @click="copy(cmd, '已复制裁剪命令')">复制命令</button>
            </div>
          </div>
        </div>

        <aside class="rounded-xl border border-white/6 bg-[#101111] p-4 shadow-[0_0_0_1px_rgb(27,28,30)]">
          <h2 class="text-[19px] font-semibold leading-snug tracking-tight text-zinc-100">{{ data.item.title }}</h2>
          <div v-if="data.tags.length" class="mt-2.5 flex flex-wrap gap-1.5">
            <span v-for="t in data.tags" :key="t" class="rounded-full border border-white/6 bg-[#1b1c1e] px-2.5 py-0.5 text-xs text-zinc-400">{{ t }}</span>
          </div>
          <div class="mt-3.5 border-t border-white/6">
            <div v-for="[k, v, sans] in metaRows" :key="k" class="flex justify-between gap-3 border-b border-white/6 py-1.5">
              <span class="flex-none text-[12px] text-zinc-500">{{ k }}</span>
              <span class="min-w-0 truncate text-right text-[12.5px] text-zinc-300" :class="sans ? '' : 'font-mono'">{{ v }}</span>
            </div>
          </div>
          <div v-if="data.item.license" class="mt-3 rounded-lg border border-white/6 bg-[#07080a] p-3">
            <div class="flex items-center gap-1.5 text-[12.5px] font-medium text-zinc-300">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-zinc-400" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>
              {{ data.item.license }}
            </div>
            <p class="mt-1 text-xs leading-6 text-zinc-400">许可与来源随素材一起入库；成片交付时可直接引用这段留痕。</p>
            <a
              v-if="data.item.sourceUrl"
              :href="data.item.sourceUrl"
              target="_blank"
              rel="noreferrer"
              class="text-xs text-zinc-300 underline underline-offset-2"
            >查看原始页面 ↗</a>
          </div>
          <div class="mt-3.5 grid gap-2">
            <button
              v-if="data.item.path"
              class="rounded-lg bg-[#55b3ff] px-4 py-2 text-center text-[13px] font-medium text-[#071018] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25),inset_0_-1px_0_rgba(0,0,0,0.2)] transition-opacity hover:opacity-70"
              @click="copy(data.item.path as string, '已复制本地路径')"
            >复制本地路径</button>
            <button class="rounded-lg border border-white/12 px-4 py-2 text-center text-[13px] text-zinc-200 transition-opacity hover:opacity-70" @click="showToast('在 Finder 中显示：交给终端 open 命令')">在 Finder 中显示</button>
          </div>
        </aside>
      </div>
    </template>

    <div v-else class="grid h-40 place-items-center text-sm text-zinc-500">读取中…</div>

    <div
      class="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-white/12 bg-[#1b1c1e] px-4 py-2 text-[12.5px] tracking-wide text-zinc-100 opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-opacity"
      :class="{ 'opacity-100': toast }"
      role="status"
      aria-live="polite"
    >{{ toast }}</div>
  </section>
</template>
