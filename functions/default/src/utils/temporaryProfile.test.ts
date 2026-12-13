import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveTemporaryProfile } from './temporaryProfile.js'

describe('resolveTemporaryProfile', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const IMAGE = 'gs://bucket/users/u1/avatar'

  it('新規で名前も画像も無ければ、同じ食事の名前と画像を入れて印を付ける', () => {
    const expected = { user_name: 'ハンバーガー部長', user_image_url: 'preset:hamburger', is_temporary_profile: true }
    expect(resolveTemporaryProfile({ isNewUser: true })).toEqual(expected)
    expect(resolveTemporaryProfile({ isNewUser: true, userName: '', userImageUrl: '' })).toEqual(expected)
  })

  it('新規で名前だけ無ければ、画像には触れず仮の名前を入れて印を付ける', () => {
    expect(resolveTemporaryProfile({ isNewUser: true, userName: null, userImageUrl: IMAGE })).toEqual({
      user_name: 'ハンバーガー部長',
      is_temporary_profile: true,
    })
  })

  it('新規で画像だけ無ければ、仮の画像だけを入れて印は付けない', () => {
    expect(resolveTemporaryProfile({ isNewUser: true, userName: '太郎', userImageUrl: '' })).toEqual({
      user_image_url: 'preset:hamburger',
    })
  })

  it('新規で名前と画像がそろっていれば何も入れない', () => {
    expect(resolveTemporaryProfile({ isNewUser: true, userName: '太郎', userImageUrl: IMAGE })).toEqual({})
  })

  it.each([
    ['', ''],
    ['', IMAGE],
    ['太郎', ''],
    ['太郎', IMAGE],
  ])('既存なら名前 "%s" 画像 "%s" でも何も入れない', (userName, userImageUrl) => {
    expect(resolveTemporaryProfile({ isNewUser: false, userName, userImageUrl })).toEqual({})
  })
})
