import { AVATAR_PRESET_KEYS, type AvatarPresetKey } from '../constants/avatarPresets.js'

/** 仮の画像を表す `user_image_url` の接頭辞。`new URL()` の protocol と同じ形にしてある */
export const AVATAR_PRESET_PROTOCOL = 'preset:'

/** 仮の画像をランダムに選び、`user_image_url` に入れる値を返す */
export const pickAvatarPreset = (): string => {
  const key = AVATAR_PRESET_KEYS[Math.floor(Math.random() * AVATAR_PRESET_KEYS.length)]!
  return `${AVATAR_PRESET_PROTOCOL}${key}`
}

/** `user_image_url` が仮の画像（`preset:{key}`）なら食事のキーを返す。仮の画像でない値と、一覧に無いキーは null */
export const parseAvatarPresetKey = (imageUrl: string | null | undefined): AvatarPresetKey | null => {
  if (imageUrl == null || !imageUrl.startsWith(AVATAR_PRESET_PROTOCOL)) {
    return null
  }
  const key = imageUrl.slice(AVATAR_PRESET_PROTOCOL.length)
  return AVATAR_PRESET_KEYS.find((presetKey) => presetKey === key) ?? null
}
