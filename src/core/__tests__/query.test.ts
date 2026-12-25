import { describe, expect, it } from 'vitest'
import { buildQuery, getQueryOptions, sanitizeQuery } from '../query'
import type { SubjectInfo } from '../types'

const subject: SubjectInfo = {
  pageType: 'movie',
  title: '示例影片',
  year: '2020',
  originalTitle: 'Example Film',
  author: '示例导演',
  aliases: ['示例别名一', 'Example Film'],
}

describe('sanitizeQuery', () => {
  it('移除控制字符并压缩空白', () => {
    expect(sanitizeQuery('  示例\u0000影片\n  2020  ')).toBe('示例影片 2020')
  })

  it('限制最大长度', () => {
    expect(sanitizeQuery('a'.repeat(300)).length).toBe(200)
  })
})

describe('buildQuery', () => {
  it('按策略生成搜索词', () => {
    expect(buildQuery(subject, 'title')).toBe('示例影片')
    expect(buildQuery(subject, 'title-year')).toBe('示例影片 2020')
    expect(buildQuery(subject, 'original')).toBe('Example Film')
    expect(buildQuery(subject, 'author')).toBe('示例影片 示例导演')
  })

  it('缺少元数据时回退到标题', () => {
    const bare: SubjectInfo = { pageType: 'book', title: '示例图书', aliases: [] }
    expect(buildQuery(bare, 'title-year')).toBe('示例图书')
    expect(buildQuery(bare, 'author')).toBe('示例图书')
  })
})

describe('getQueryOptions', () => {
  it('去重并附带别名选项', () => {
    const options = getQueryOptions(subject)
    expect(options.some(item => item.strategy === 'title-year' && item.query === '示例影片 2020')).toBe(true)
    expect(options.some(item => item.key === 'alias-0' && item.query === '示例别名一')).toBe(true)
    expect(options.filter(item => item.query === 'Example Film').length).toBe(1)
  })
})
