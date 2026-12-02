import { describe, expect, it } from 'vitest'
import { localizeCheckDetail, localizeCheckName, setLocale, t } from './index'
import { en, zh } from './messages'

describe('web i18n', () => {
  it('zh 与 en 词条键集合完全一致且不为空', () => {
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(enKeys).toEqual(zhKeys)
    for (const key of zhKeys) {
      expect(zh[key as keyof typeof zh].length).toBeGreaterThan(0)
      expect(en[key as keyof typeof en].length).toBeGreaterThan(0)
    }
  })

  it('支持切换语言与占位符插值', () => {
    setLocale('zh')
    expect(t('library.count', { count: 12 })).toBe('共 12 条素材')
    expect(localizeCheckName('配置目录')).toBe('配置目录')
    expect(localizeCheckDetail('3 条素材')).toBe('3 条素材')

    setLocale('en')
    expect(t('library.count', { count: 12 })).toBe('12 assets')
    expect(localizeCheckName('配置目录')).toBe('Config Dir')
    expect(localizeCheckName('数据库')).toBe('Database')
    expect(localizeCheckDetail('3 条素材')).toBe('3 assets')
    expect(localizeCheckDetail('未检测到（缩略图 / 时长 / 视频 pHash 已降级）')).toContain(
      'Not detected',
    )
  })
})
