import { afterEach, describe, expect, it, vi } from 'vitest'
import { AVATAR_PRESETS, TEMPORARY_NAME_TITLES } from '../constants/temporaryProfile.js'
import { parseAvatarPresetKey, pickAvatarPreset, pickTemporaryProfile } from './temporaryProfile.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('仮の名前と画像の一覧', () => {
  it('食事30種類と呼び名10個があり、キーと名前が重複しない', () => {
    expect(AVATAR_PRESETS).toHaveLength(30)
    expect(TEMPORARY_NAME_TITLES).toHaveLength(10)
    expect(new Set(AVATAR_PRESETS.map((p) => p.key)).size).toBe(30)
    const names = AVATAR_PRESETS.flatMap((p) => TEMPORARY_NAME_TITLES.map((title) => `${p.name}${title}`))
    expect(new Set(names).size).toBe(300)
  })
})

describe('pickTemporaryProfile', () => {
  it('同じ食事の名前と画像を組み合わせる', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(pickTemporaryProfile()).toEqual({ user_name: 'ハンバーガー部長', user_image_url: 'preset:hamburger' })
  })

  it('乱数が上限に近くても一覧の範囲に収まる', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999999)
    expect(pickTemporaryProfile()).toEqual({ user_name: 'やきいも仙人', user_image_url: 'preset:yakiimo' })
  })

  it('今の名前を渡すと、名前も画像も別のものになる', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(pickTemporaryProfile('ハンバーガー部長')).toEqual({ user_name: 'すし部長', user_image_url: 'preset:sushi' })
    // 呼び名だけが違う名前も選ばない（画像が変わらないため）
    expect(pickTemporaryProfile('ハンバーガー仙人').user_image_url).toBe('preset:sushi')
  })

  it('自分で付けた名前を渡したときは、すべての食事から選ぶ', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(pickTemporaryProfile('ハンバーガー').user_image_url).toBe('preset:hamburger')
  })
})

describe('pickAvatarPreset', () => {
  it('一覧にある画像の値を返す', () => {
    expect(parseAvatarPresetKey(pickAvatarPreset())).not.toBeNull()
  })
})

describe('parseAvatarPresetKey', () => {
  it('仮の画像の値からキーを取り出す', () => {
    for (const preset of AVATAR_PRESETS) {
      expect(parseAvatarPresetKey(`preset:${preset.key}`)).toBe(preset.key)
    }
  })

  it.each(['preset:unknown', 'preset:', 'preset:../hamburger', 'preset:toString'])(
    '一覧に無いキー %s は null を返す',
    (value) => {
      expect(parseAvatarPresetKey(value)).toBeNull()
    },
  )

  it.each(['', null, undefined, 'hamburger', 'gs://bucket/users/u1/avatar', 'https://example.com/a.png'])(
    '仮の画像でない値 %s は null を返す',
    (value) => {
      expect(parseAvatarPresetKey(value)).toBeNull()
    },
  )
})
