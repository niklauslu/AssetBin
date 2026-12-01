<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { type AssetsResponse, getJson } from '../api'

const data = ref<AssetsResponse | null>(null)
const error = ref('')

onMounted(async () => {
  try {
    data.value = await getJson<AssetsResponse>('/api/v1/assets')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
})
</script>

<template>
  <section class="p-8">
    <h1 class="mb-1 text-xl font-semibold text-zinc-100">库</h1>
    <p class="mb-8 text-sm text-zinc-500">按类型分栏浏览已入库的素材</p>

    <div
      v-if="error"
      class="rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-300"
    >
      无法连接本地服务：{{ error }}
    </div>

    <div v-else-if="data && data.total === 0" class="mt-16 flex flex-col items-center gap-3 text-center">
      <div class="text-4xl">📼</div>
      <div class="text-zinc-300">库还是空的</div>
      <p class="max-w-md text-sm leading-6 text-zinc-500">
        用 <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">aicliplib search</code> 上网找素材、
        <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">aicliplib fetch</code> 下载入库；
        或用 <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">aicliplib add</code> 收进本地已有的文件。
        剪辑时让 agent 跑 <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">aicliplib find</code>。
      </p>
    </div>

    <div v-else-if="data" class="text-sm text-zinc-400">共 {{ data.total }} 条素材（网格视图阶段 1 实现）</div>
  </section>
</template>
