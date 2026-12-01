import { defineCommand, runMain } from 'citty'
import configCmd from './commands/config'
import doctorCmd from './commands/doctor'
import webCmd from './commands/web'

const main = defineCommand({
  meta: { name: 'aicliplib', version: '0.1.0', description: 'AI 剪辑素材库：搜、收、查、取' },
  subCommands: {
    web: webCmd,
    doctor: doctorCmd,
    config: configCmd,
  },
})

runMain(main)
