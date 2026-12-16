import { User } from '@shokujii/common/schemas/User.js'

/** プロフィール編集で本人が入力する項目。タグと画像は別の処理で保存するので含めない */
const EDITABLE_KEYS = [
  'user_name',
  'user_description',
  'user_sns_twitter',
  'user_sns_facebook',
  'user_sns_instagram',
  'user_sns_website',
] as const

/**
 * 購読で届いた最新のユーザーに、まだ保存していない入力を重ねる（#2598）。
 * タグの保存などでも users は更新されるので、そのまま差し替えると入力途中の名前が消える。
 *
 * @param latest 購読で届いた最新の内容
 * @param previous その1つ前に届いていた内容。初回は無い
 * @param edited 画面で編集中の内容
 */
export const mergeProfileEdits = (latest: User, previous: User | null | undefined, edited: User): User => {
  const merged = new User(latest.id, latest)
  if (previous?.id !== latest.id) {
    return merged
  }
  for (const key of EDITABLE_KEYS) {
    if (edited[key] !== previous[key]) {
      merged[key] = edited[key]
    }
  }
  return merged
}
