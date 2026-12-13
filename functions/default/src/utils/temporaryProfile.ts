import type { User } from '@shokujii/common/schemas/User.js'
import { pickAvatarPreset, pickTemporaryProfile } from '@shokujii/common/utils/temporaryProfile.js'

type TemporaryProfilePatch = Partial<Pick<User, 'user_name' | 'user_image_url' | 'is_temporary_profile'>>

/**
 * 新規登録したユーザーの、空いている名前と画像に入れる仮の値を返す。
 * - 名前も画像も無い: 同じ食事の名前と画像
 * - 名前だけ無い: 仮の名前
 * - 画像だけ無い: 仮の画像（名前は本人のものなので「仮のまま」の印は付けない）
 * 既存ユーザーには何も返さない（本人が設定していない名前を勝手に付けない）。
 */
export const resolveTemporaryProfile = ({
  isNewUser,
  userName,
  userImageUrl,
}: {
  isNewUser: boolean
  userName?: string | null
  userImageUrl?: string | null
}): TemporaryProfilePatch => {
  if (!isNewUser) {
    return {}
  }
  const hasName = userName != null && userName !== ''
  const hasImage = userImageUrl != null && userImageUrl !== ''
  if (hasName) {
    return hasImage ? {} : { user_image_url: pickAvatarPreset() }
  }
  const temporaryProfile = pickTemporaryProfile()
  return {
    user_name: temporaryProfile.user_name,
    ...(hasImage ? {} : { user_image_url: temporaryProfile.user_image_url }),
    is_temporary_profile: true,
  }
}
