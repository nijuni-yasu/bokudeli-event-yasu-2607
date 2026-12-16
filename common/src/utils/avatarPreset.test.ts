import { afterEach, describe, expect, it, vi } from 'vitest'
import { AVATAR_PRESET_KEYS } from '../constants/avatarPresets.js'
import { parseAvatarPresetKey, pickAvatarPreset } from './avatarPreset.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('仮の画像の一覧', () => {
  it('食事が30種類あり、キーが重複しない', () => {
    expect(AVATAR_PRESET_KEYS).toHaveLength(30)
    expect(new Set(AVATAR_PRESET_KEYS).size).toBe(30)
  })
})

describe('pickAvatarPreset', () => {
  it.each([
    [0, 'preset:hamburger'],
    [0.999999, 'preset:yakiimo'],
  ])('乱数が %d でも一覧の範囲から選ぶ', (random, expected) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    expect(pickAvatarPreset()).toBe(expected)
  })
})

describe('parseAvatarPresetKey', () => {
  it('仮の画像の値からキーを取り出す', () => {
    for (const key of AVATAR_PRESET_KEYS) {
      expect(parseAvatarPresetKey(`preset:${key}`)).toBe(key)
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
