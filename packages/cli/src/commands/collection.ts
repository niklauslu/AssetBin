import {
  addToCollection,
  collectionItems,
  createCollection,
  createCore,
  listCollections,
  removeFromCollection,
} from '@aicliplib/core'
import { defineCommand } from 'citty'
import { consola } from 'consola'

export default defineCommand({
  meta: {
    name: 'collection',
    description: '收藏篮：list / create / add / remove / show（按剪辑项目分篮）',
  },
  args: {
    json: { type: 'boolean', default: false, description: '输出 JSON' },
  },
  async run({ args }) {
    const [action, name, assetId] = args._ as string[]
    const core = await createCore()

    if (!action || action === 'list') {
      const cols = listCollections(core)
      if (args.json) {
        console.log(JSON.stringify(cols, null, 2))
        return
      }
      if (cols.length === 0) {
        consola.warn('还没有收藏篮：aicliplib collection create 雨夜项目')
        return
      }
      for (const c of cols) consola.log(`${String(c.count).padEnd(4)} ${c.name}`)
      return
    }

    if (action === 'create') {
      if (!name) {
        consola.error('用法：aicliplib collection create <名称>')
        process.exitCode = 1
        return
      }
      const { created } = createCollection(core, name)
      if (created) consola.success(`已创建收藏篮「${name}」`)
      else consola.warn(`收藏篮「${name}」已存在`)
      return
    }

    if (action === 'add') {
      if (!name || !assetId) {
        consola.error('用法：aicliplib collection add <收藏篮> <素材id>')
        process.exitCode = 1
        return
      }
      const { added } = addToCollection(core, name, assetId)
      if (added) consola.success(`已加入「${name}」：${assetId}`)
      else consola.warn(`${assetId} 已在「${name}」里`)
      return
    }

    if (action === 'remove') {
      if (!name || !assetId) {
        consola.error('用法：aicliplib collection remove <收藏篮> <素材id>')
        process.exitCode = 1
        return
      }
      const { removed } = removeFromCollection(core, name, assetId)
      if (removed) consola.success(`已从「${name}」移除 ${assetId}`)
      else consola.warn(`「${name}」里没有 ${assetId}`)
      return
    }

    if (action === 'show') {
      if (!name) {
        consola.error('用法：aicliplib collection show <收藏篮>')
        process.exitCode = 1
        return
      }
      const items = collectionItems(core, name)
      if (args.json) {
        console.log(JSON.stringify({ name, items }, null, 2))
        return
      }
      if (items.length === 0) {
        consola.warn(`「${name}」还是空的：aicliplib collection add ${name} <id>`)
        return
      }
      for (const i of items) consola.log(`  ${i.asset_id}  ${i.added_at}`)
      return
    }

    consola.error(`未知子命令：${action}（支持 list / create / add / remove / show）`)
    process.exitCode = 1
  },
})
