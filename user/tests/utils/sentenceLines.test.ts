import { describe, expect, it } from 'vitest'
import { breakAfterSentences } from '@/utils/sentenceLines'

describe('breakAfterSentences', () => {
  it('文の終わりのあとで改行する', () => {
    expect(breakAfterSentences('支払い方法は「主催者請求書払い」です。注文を確定しますか？')).toBe(
      '支払い方法は「主催者請求書払い」です。\n注文を確定しますか？',
    )
  })

  it('最後の文のあとと、1文だけのときは改行しない', () => {
    expect(breakAfterSentences('注文を確定しますか？')).toBe('注文を確定しますか？')
    expect(breakAfterSentences('参加者一覧に表示されます。')).toBe('参加者一覧に表示されます。')
  })

  it('3文以上でも、文ごとに改行する', () => {
    expect(breakAfterSentences('一。二？三。')).toBe('一。\n二？\n三。')
  })
})
