import { AVATAR_PRESETS, TEMPORARY_NAME_TITLES, type AvatarPresetKey } from '../constants/temporaryProfile.js'

/** 仮の画像を表す `user_image_url` の接頭辞。`new URL()` の protocol と同じ形にしてある */
export const AVATAR_PRESET_PROTOCOL = 'preset:'

export type TemporaryProfile = {
  user_name: string
  user_image_url: string
}

const toAvatarPresetValue = (key: AvatarPresetKey): string => `${AVATAR_PRESET_PROTOCOL}${key}`

const pickRandom = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]!

/**
 * 仮の名前と画像をランダムに選ぶ。名前と画像は同じ食事にそろえる。
 * 今の名前を渡すと、その食事以外から選ぶ（名前も画像も必ず変わる）。
 */
export const pickTemporaryProfile = (currentUserName?: string): TemporaryProfile => {
  const candidates = AVATAR_PRESETS.filter(
    (preset) => !TEMPORARY_NAME_TITLES.some((title) => `${preset.name}${title}` === currentUserName),
  )
  const preset = pickRandom(candidates)
  return {
    user_name: `${preset.name}${pickRandom(TEMPORARY_NAME_TITLES)}`,
    user_image_url: toAvatarPresetValue(preset.key),
  }
}

/** 仮の画像だけをランダムに選ぶ。名前はあるが画像が無い人に使う */
export const pickAvatarPreset = (): string => toAvatarPresetValue(pickRandom(AVATAR_PRESETS).key)

/** `user_image_url` が仮の画像（`preset:{key}`）なら食事のキーを返す。仮の画像でない値と、一覧に無いキーは null */
export const parseAvatarPresetKey = (imageUrl: string | null | undefined): AvatarPresetKey | null => {
  if (imageUrl == null || !imageUrl.startsWith(AVATAR_PRESET_PROTOCOL)) {
    return null
  }
  const key = imageUrl.slice(AVATAR_PRESET_PROTOCOL.length)
  return AVATAR_PRESETS.find((preset) => preset.key === key)?.key ?? null
}
