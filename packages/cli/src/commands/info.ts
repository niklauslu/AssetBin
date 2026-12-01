import { createCore, getAssetDetail } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

const LABELS: Record<string, string> = {
  type: '类型',
  category: '小类',
  title: '标题',
  description: '描述',
  path: '路径',
  language: '语言',
  mime: 'MIME',
  size: '大小',
  width: '宽',
  height: '高',
  duration: '时长',
  fps: '帧率',
  ratio: '比例',
  source: '来源',
  source_id: '来源 id',
  source_url: '来源页',
  author: '作者',
  license: '许可',
  license_url: '许可链接',
  phash: '感知哈希',
  thumb: '缩略图',
  content: '正文',
  created_at: '入库时间',
}

export default defineCommand({
  meta: { name: 'info', description: '单条素材详情（含来源与许可）' },
  args: {
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [id] = args._ as string[]
    if (!id) {
      consola.error('用法：aicliplib info <id>')
      process.exitCode = 1
      return
    }
    const core = await createCore()
    const found = getAssetDetail(core, id)
    if (!found) {
      consola.error(`库里没有 ${id}`)
      process.exitCode = 1
      return
    }
    if (args.json) {
      console.log(JSON.stringify({ ...found.row, tags: found.tags }, null, 2))
      return
    }
    for (const [key, value] of Object.entries(found.row)) {
      const label = LABELS[key] ?? key
      if (value === null || value === '' || key === 'colors' || key === 'extra') continue
      consola.log(`${label.padEnd(6)}  ${value}`)
    }
    if (found.tags.length > 0) consola.log(`标签      ${found.tags.join('、')}`)
  },
})
