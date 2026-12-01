import { createCore, duplicateGroups, removeAsset } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'dedup', description: '按感知哈希找重复素材；--apply 删掉每组里较晚入库的' },
  args: {
    apply: { type: 'boolean', default: false, description: '实际删除（默认只预览）' },
  },
  async run({ args }) {
    const core = await createCore()
    const groups = duplicateGroups(core)
    if (groups.length === 0) {
      consola.success('没有重复素材')
      return
    }
    let removeCount = 0
    for (const group of groups) {
      const [keep, ...rest] = group.assets
      if (!keep) continue
      consola.warn(`重复组 phash=${group.phash}（保留 ${keep.id}）：`)
      for (const a of rest) {
        removeCount++
        consola.log(`  ${args.apply ? '✘' : '·'} ${a.id}  ${a.path ?? ''}`)
        if (args.apply) {
          const { removedFiles } = removeAsset(core, a.id)
          for (const f of removedFiles) consola.log(`    已删文件 ${f}`)
        }
      }
    }
    if (args.apply) consola.success(`已移除 ${removeCount} 条重复素材`)
    else consola.info(`共 ${removeCount} 条可移除，预览模式未改动；确认无误加 --apply 执行`)
  },
})
