import { APP_VERSION } from '@assetbin/core'
import { defineCommand, runMain } from 'citty'
import addCmd from './commands/add'
import collectionCmd from './commands/collection'
import configCmd from './commands/config'
import dedupCmd from './commands/dedup'
import doctorCmd from './commands/doctor'
import fetchCmd from './commands/fetch'
import findCmd from './commands/find'
import getCmd from './commands/get'
import infoCmd from './commands/info'
import searchCmd from './commands/search'
import skillCmd from './commands/skill'
import tagCmd from './commands/tag'
import webCmd from './commands/web'

const main = defineCommand({
  meta: { name: 'assetbin', version: APP_VERSION, description: 'AI 剪辑素材库：搜、收、查、取' },
  subCommands: {
    web: webCmd,
    doctor: doctorCmd,
    config: configCmd,
    search: searchCmd,
    fetch: fetchCmd,
    find: findCmd,
    get: getCmd,
    info: infoCmd,
    add: addCmd,
    dedup: dedupCmd,
    tag: tagCmd,
    collection: collectionCmd,
    skill: skillCmd,
  },
})

runMain(main)
