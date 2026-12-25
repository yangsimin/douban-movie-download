import type { QueryStrategy, SubjectInfo } from './types'

export const QUERY_STRATEGY_LABELS: Record<QueryStrategy, string> = {
  'title': '仅标题',
  'title-year': '标题 + 年份',
  'original': '原名 / 别名',
  'author': '标题 + 作者/导演',
}

/** 清洗搜索词：去控制字符、压缩空白、限制长度，避免异常输入污染 URL/表单 */
export function sanitizeQuery(raw: string): string {
  const printable = Array.from(raw || '')
    .filter(char => char.charCodeAt(0) >= 32 && char.charCodeAt(0) !== 127)
    .join('')
  return printable
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200)
}

export function buildQuery(subject: SubjectInfo, strategy: QueryStrategy): string {
  switch (strategy) {
    case 'title-year':
      return sanitizeQuery(subject.year ? `${subject.title} ${subject.year}` : subject.title)
    case 'original':
      return sanitizeQuery(subject.originalTitle || subject.aliases[0] || subject.title)
    case 'author':
      return sanitizeQuery(subject.author ? `${subject.title} ${subject.author}` : subject.title)
    case 'title':
    default:
      return sanitizeQuery(subject.title)
  }
}

export interface QueryOption {
  key: string
  label: string
  query: string
  strategy?: QueryStrategy
}

export function getQueryOptions(subject: SubjectInfo): QueryOption[] {
  const strategies: QueryStrategy[] = ['title', 'title-year', 'original', 'author']
  const options: QueryOption[] = strategies.map(value => ({
    key: value,
    label: QUERY_STRATEGY_LABELS[value],
    query: buildQuery(subject, value),
    strategy: value,
  }))
  subject.aliases.forEach((alias, index) => {
    const query = sanitizeQuery(alias)
    if (query)
      options.push({ key: `alias-${index}`, label: `别名 ${index + 1}`, query })
  })
  return options.filter((item, index, all) => item.query && all.findIndex(other => other.query === item.query) === index)
}
