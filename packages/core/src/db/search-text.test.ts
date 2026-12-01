import { describe, expect, it } from 'vitest'
import { searchTextOf, tokenize } from './search-text'

describe('search-text 分词', () => {
  it('中文逐字、英文小写分词', () => {
    expect(tokenize('雨夜街道 Rain Street 4K')).toBe('雨 夜 街 道 rain street 4k')
  })

  it('混合中英与标点', () => {
    expect(tokenize('lo-fi BGM（深夜）')).toBe('lo fi bgm 深 夜')
  })

  it('searchTextOf 拼接标题/标签/作者', () => {
    const s = searchTextOf({ title: '雨夜街道', tags: ['雨', 'Neon'], author: 'John' })
    expect(s).toBe('雨 夜 街 道 雨 neon john')
  })

  it('空串安全', () => {
    expect(tokenize('')).toBe('')
    expect(searchTextOf({ title: '' })).toBe('')
  })
})
