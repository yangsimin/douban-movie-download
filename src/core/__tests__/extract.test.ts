import { describe, expect, it } from 'vitest'
import { cleanTitle, detectPageType, extractSubject } from '../extract'
import { BOOK_HTML, MOVIE_HTML, MOVIE_MINIMAL_HTML, MUSIC_HTML } from './fixtures'

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html')
}

describe('detectPageType', () => {
  it('识别四类豆瓣条目页', () => {
    expect(detectPageType('https://movie.douban.com/subject/1234567/')).toBe('movie')
    expect(detectPageType('https://book.douban.com/subject/1234567/?from=search')).toBe('book')
    expect(detectPageType('https://music.douban.com/subject/1234567/')).toBe('music')
    expect(detectPageType('https://game.douban.com/subject/1234567/')).toBe('game')
  })

  it('非条目页返回 null', () => {
    expect(detectPageType('https://movie.douban.com/')).toBeNull()
    expect(detectPageType('https://example.com/subject/123/')).toBeNull()
  })
})

describe('cleanTitle', () => {
  it('清洗剧情简介后缀与装饰符号', () => {
    expect(cleanTitle('示例影片的剧情简介 · · · · · ·')).toBe('示例影片')
    expect(cleanTitle('示例影片 (2020) - 豆瓣')).toBe('示例影片')
  })
})

describe('extractSubject', () => {
  it('电影页提取标题、年份、导演与别名', () => {
    const subject = extractSubject(parse(MOVIE_HTML), 'https://movie.douban.com/subject/1234567/')
    expect(subject).not.toBeNull()
    expect(subject!.pageType).toBe('movie')
    expect(subject!.title).toBe('示例影片')
    expect(subject!.year).toBe('2020')
    expect(subject!.author).toBe('示例导演')
    expect(subject!.aliases).toContain('示例别名一')
  })

  it('电影页 DOM 缺字段时回退到 related-info 与 og:title', () => {
    const subject = extractSubject(parse(MOVIE_MINIMAL_HTML), 'https://movie.douban.com/subject/7654321/')
    expect(subject!.title).toBe('极简影片')
    expect(subject!.year).toBeUndefined()
  })

  it('图书页提取标题、作者、年份与 ISBN', () => {
    const subject = extractSubject(parse(BOOK_HTML), 'https://book.douban.com/subject/1234567/')
    expect(subject!.title).toBe('示例图书')
    expect(subject!.author).toBe('示例作者')
    expect(subject!.year).toBe('2019')
    expect(subject!.isbn).toBe('9780000000000')
  })

  it('音乐页提取表演者与发行年份', () => {
    const subject = extractSubject(parse(MUSIC_HTML), 'https://music.douban.com/subject/1234567/')
    expect(subject!.pageType).toBe('music')
    expect(subject!.title).toBe('示例专辑')
    expect(subject!.author).toBe('示例音乐人')
    expect(subject!.year).toBe('2018')
  })

  it('页面无标题或非条目页返回 null', () => {
    expect(extractSubject(parse('<html><body></body></html>'), 'https://movie.douban.com/subject/1/')).toBeNull()
    expect(extractSubject(parse(MOVIE_HTML), 'https://example.com/')).toBeNull()
  })
})
