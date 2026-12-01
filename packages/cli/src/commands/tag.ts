import { addTags, createCore, listTags, removeTags } from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: { name: 'tag', description: '标签管理：list / add / remove（改动会同步全文检索）' },
  args: {
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [action, id, tagArg] = args._ as string[]
    const core = await createCore()

    if (!action || action === 'list') {
      const tags = listTags(core)
      if (args.json) {
        console.log(JSON.stringify(tags, null, 2))
        return
      }
      if (tags.length === 0) {
        consola.warn('还没有标签。fetch / add 时会自动带标签，也可以 tag add 手动打')
        return
      }
      for (const t of tags) consola.log(`${String(t.count).padEnd(4)} ${t.name}`)
      return
    }

    if (action === 'add' || action === 'remove') {
      if (!id || !tagArg) {
        consola.error(`用法：aicliplib tag ${action} <id> <标签,逗号分隔>`)
        process.exitCode = 1
        return
      }
      const list = tagArg
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      const finalTags = action === 'add' ? addTags(core, id, list) : removeTags(core, id, list)
      if (args.json) {
        console.log(JSON.stringify({ id, tags: finalTags }, null, 2))
        return
      }
      consola.success(`${id} 现在的标签：${finalTags.length > 0 ? finalTags.join('、') : '（无）'}`)
      return
    }

    consola.error(`未知子命令：${action}（支持 list / add / remove）`)
    process.exitCode = 1
  },
})
