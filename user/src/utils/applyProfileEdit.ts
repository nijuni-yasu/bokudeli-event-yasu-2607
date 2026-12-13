import { User } from '@shokujii/common/schemas/User.js'

/**
 * プロフィール編集の入力内容から、保存するユーザーを作る（#2588）。
 * 保存済みの名前から変わっていれば、本人が名前を決めたとみなして「仮のまま」の印を外す。
 * 画像を上げたときの印は、画像の保存と同じ書き込みで外れる（base の updateUserImageUrl）。
 *
 * @param edited 画面で編集した内容
 * @param saved 保存済みの最新の内容。ランダムボタンで変わった名前は、こちらにも入っている
 */
export const applyProfileEdit = (edited: User, saved: User | null): User => {
  const isNameChanged = edited.user_name !== saved?.user_name
  return new User(edited.id, {
    ...edited,
    is_temporary_profile: saved?.is_temporary_profile === true && !isNameChanged,
  })
}
