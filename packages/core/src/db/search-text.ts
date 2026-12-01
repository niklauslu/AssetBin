/**
 * FTS 用分词：中文逐字、英文/数字小写按词，空格分隔。
 * 写入（search_text）与查询用同一规则，否则两边对不上。
 */
export function tokenize(text: string): string {
  return (
    text
      .toLowerCase()
      // CJK 逐字拆开
      .replace(/[\u4e00-\u9fff]/g, (ch) => ` ${ch} `)
      .split(/[^a-z0-9\u4e00-\u9fff]+/)
      .filter(Boolean)
      .join(' ')
  )
}

/** 入库时拼 search_text：标题 + 标签 + 作者（来源词重合度高，不掺） */
export function searchTextOf(parts: { title: string; tags?: string[]; author?: string }): string {
  return tokenize([parts.title, ...(parts.tags ?? []), parts.author ?? ''].join(' '))
}
