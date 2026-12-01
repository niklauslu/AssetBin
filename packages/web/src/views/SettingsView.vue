<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  type ConfigResponse,
  type DoctorResponse,
  getConfig,
  getDoctor,
  type ProviderStatus,
  saveConfigPath,
} from '../api'

const doctor = ref<DoctorResponse | null>(null)
const config = ref<ConfigResponse | null>(null)
const error = ref('')
const draft = ref<Record<string, string>>({})
const saving = ref('')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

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

async function save(p: ProviderStatus) {
  const field = p.id === 'freesound' ? 'token' : 'apiKey'
  const key = `providers.${p.id}.${field}`
  const value = (draft.value[p.id] ?? '').trim()
  if (!value) {
    showToast('先粘贴 key')
    return
  }
  saving.value = p.id
  try {
    config.value = await saveConfigPath(key, value)
    draft.value[p.id] = ''
    showToast(`已保存 ${p.displayName} key`)
  } catch (e) {
    showToast(e instanceof Error ? e.message : '保存失败')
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
    <header class="flex h-14 items-center gap-4 border-b border-white/6 px-6">
      <h1 class="text-base font-semibold text-zinc-100">设置</h1>
      <span class="font-mono text-xs tracking-wide text-zinc-500">来源 key · 运行环境 · 库目录</span>
    </header>

    <div class="p-6">
      <div v-if="error" class="max-w-2xl rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-300">
        无法连接本地服务：{{ error }}
        <button class="mt-2 block rounded-lg border border-white/12 px-3 py-1.5 text-xs text-zinc-200" @click="load">重试</button>
      </div>

      <template v-else>
        <div class="max-w-2xl">
          <h2 class="mb-2.5 mt-0 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">素材来源</h2>
          <div class="rounded-xl border border-white/6 bg-[#101111] shadow-[0_0_0_1px_rgb(27,28,30)]">
            <div v-for="p in config?.providers ?? []" :key="p.id" class="flex items-center gap-3 border-b border-white/6 px-4 py-3 last:border-b-0">
              <span class="w-24 flex-none text-[13px] font-medium text-zinc-100">
                {{ p.displayName }}
                <span class="mt-px block text-xs font-normal text-zinc-500">{{ p.id === 'freesound' ? '音频' : p.id === 'mixkit' ? '视频 · 音频' : p.id === 'lottiefiles' ? '特效' : '图片 / 视频' }}</span>
              </span>
              <span class="inline-flex w-20 flex-none items-center gap-1.5 text-xs text-zinc-400">
                <span
                  class="h-1.5 w-1.5 flex-none rounded-full"
                  :class="p.configured && p.id !== 'mixkit' ? 'bg-emerald-400' : p.configured ? 'bg-zinc-500' : 'bg-amber-400'"
                />
                {{ p.id === 'mixkit' ? '免 key' : p.configured ? '已配置' : '未配置' }}
              </span>
              <input
                v-if="!p.configured && p.id !== 'mixkit'"
                v-model="draft[p.id]"
                :placeholder="`粘贴 ${p.displayName} ${p.id === 'freesound' ? 'token' : 'API key'}`"
                :aria-label="`${p.displayName} key`"
                class="min-w-0 flex-1 rounded-lg border border-white/8 bg-[#07080a] px-2.5 py-1.5 font-mono text-xs text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#55b3ff]/50 focus:ring-3 focus:ring-[#55b3ff]/14"
              >
              <button
                v-if="!p.configured && p.id !== 'mixkit'"
                class="flex-none rounded-lg border border-white/12 px-2.5 py-1 text-xs text-zinc-200 transition-opacity hover:opacity-70"
                :disabled="saving === p.id"
                @click="save(p)"
              >{{ saving === p.id ? '保存中…' : '保存' }}</button>
              <span v-if="p.id === 'mixkit'" class="min-w-0 flex-1 text-xs text-zinc-500">无需配置，搜索时自动可用</span>
            </div>
          </div>
          <p class="mt-2 text-xs leading-6 text-zinc-500">
            key 明文保存在本机 <code class="rounded bg-[#1b1c1e] px-1.5 py-0.5 text-zinc-300">~/.aicliplib/config.json</code>，不上传。
            没配 key 的来源在搜索时自动跳过，不报错。
          </p>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">运行环境</h2>
          <div class="rounded-xl border border-white/6 bg-[#101111] shadow-[0_0_0_1px_rgb(27,28,30)]">
            <div v-for="c in envChecks()" :key="c.name" class="flex items-center gap-3 border-b border-white/6 px-4 py-3 text-[13px] last:border-b-0">
              <span class="w-24 flex-none font-medium text-zinc-100">{{ c.name }}</span>
              <span class="font-mono text-xs text-zinc-400" :class="c.ok ? '' : 'text-amber-400'">{{ c.detail }}</span>
              <svg class="ml-auto flex-none" :class="c.ok ? 'text-emerald-400' : 'text-amber-400'" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path v-if="c.ok" d="M5 12.5l4.5 4.5L19 7.5" />
                <template v-else><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.3" /></template>
              </svg>
            </div>
          </div>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">库目录</h2>
          <div class="flex items-center gap-3 rounded-xl border border-white/6 bg-[#101111] px-4 py-3 shadow-[0_0_0_1px_rgb(27,28,30)]">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-zinc-500" aria-hidden="true"><path d="M3.5 7.5a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2v8a2 2 0 01-2 2h-13a2 2 0 01-2-2z" /></svg>
            <span class="font-mono text-[12.5px] text-zinc-300">{{ doctor?.checks.find((c) => c.name === '配置目录')?.detail ?? '~/.aicliplib' }}</span>
            <span class="ml-auto font-mono text-xs text-zinc-500">本机</span>
          </div>

          <h2 class="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">关于</h2>
          <div class="rounded-xl border border-white/6 bg-[#101111] shadow-[0_0_0_1px_rgb(27,28,30)]">
            <div class="flex items-center gap-3 border-b border-white/6 px-4 py-3 text-[13px]"><span class="w-24 flex-none text-xs text-zinc-500">版本</span><span class="text-[12.5px] text-zinc-300">aicliplib 0.1.0</span></div>
            <div class="flex items-center gap-3 border-b border-white/6 px-4 py-3 text-[13px]"><span class="w-24 flex-none text-xs text-zinc-500">许可证</span><span class="text-[12.5px] text-zinc-300">MIT License</span></div>
            <div class="flex items-center gap-3 px-4 py-3 text-[13px]"><span class="w-24 flex-none text-xs text-zinc-500">开源仓库</span><span class="text-[12.5px] text-zinc-300">github.com/niklauslu/AIClipLib</span></div>
          </div>
        </div>
      </template>
    </div>

    <div
      class="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-white/12 bg-[#1b1c1e] px-4 py-2 text-[12.5px] tracking-wide text-zinc-100 opacity-0 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-opacity"
      :class="{ 'opacity-100': toast }"
      role="status"
      aria-live="polite"
    >{{ toast }}</div>
  </section>
</template>
