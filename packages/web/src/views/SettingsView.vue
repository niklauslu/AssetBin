<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { type DoctorResponse, getJson } from '../api'

const data = ref<DoctorResponse | null>(null)
const error = ref('')

onMounted(async () => {
  try {
    data.value = await getJson<DoctorResponse>('/api/v1/doctor')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
})
</script>

<template>
  <section class="p-8">
    <h1 class="mb-1 text-xl font-semibold text-zinc-100">设置</h1>
    <p class="mb-8 text-sm text-zinc-500">来源 key、库目录与运行环境状态</p>

    <div v-if="error" class="rounded-xl border border-red-900/60 bg-red-950/40 p-4 text-sm text-red-300">
      无法连接本地服务：{{ error }}
    </div>

    <div v-else-if="data" class="max-w-2xl divide-y divide-zinc-800 rounded-xl border border-zinc-800">
      <div v-for="check in data.checks" :key="check.name" class="flex items-start gap-3 p-4">
        <span :class="check.ok ? 'text-emerald-400' : 'text-amber-400'">{{ check.ok ? '✔' : '⚠' }}</span>
        <div class="min-w-0">
          <div class="text-sm text-zinc-200">{{ check.name }}</div>
          <div class="mt-0.5 text-xs break-all text-zinc-500">{{ check.detail }}</div>
          <div v-if="check.hint" class="mt-1 text-xs text-amber-300/80">{{ check.hint }}</div>
        </div>
      </div>
    </div>

    <div class="mt-8 max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs leading-6 text-zinc-500">
      来源 key 也可以在命令行配置：
      <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">aicliplib config set providers.pexels.apiKey &lt;key&gt;</code>。
      key 明文保存在本机 <code class="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">~/.aicliplib/config.json</code>，随包不上传。
    </div>
  </section>
</template>
