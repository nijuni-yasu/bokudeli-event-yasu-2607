import { describe, expect, it } from 'vitest'
import { User } from '@shokujii/common/schemas/User.js'
import { mergeProfileEdits } from '@/utils/mergeProfileEdits'

const saved = new User('u1', { user_name: '', user_description: '保存済み', user_image_url: 'preset:hamburger' })

describe('mergeProfileEdits', () => {
  it('初めて届いたときは、そのまま使う', () => {
    const merged = mergeProfileEdits(saved, undefined, new User('', { user_name: '前の人' }))
    expect(merged).toMatchObject({ id: 'u1', user_name: '', user_description: '保存済み' })
  })

  it('名前の入力中にタグが保存されても、入力した名前を残す', () => {
    const edited = new User('u1', { ...saved, user_name: '山田 太郎' })
    const latest = new User('u1', { ...saved, user_tags: ['ラーメン'] })

    expect(mergeProfileEdits(latest, saved, edited)).toMatchObject({
      user_name: '山田 太郎',
      user_description: '保存済み',
      user_tags: ['ラーメン'],
    })
  })

  it('入力していない項目と画像は、届いた内容に替える', () => {
    const latest = new User('u1', {
      ...saved,
      user_description: '別の画面で変更',
      user_image_url: 'gs://b/users/u1/avatar',
    })

    expect(mergeProfileEdits(latest, saved, new User('u1', saved))).toMatchObject({
      user_description: '別の画面で変更',
      user_image_url: 'gs://b/users/u1/avatar',
    })
  })

  it('別のユーザーに替わったら、前の人の入力を引き継がない', () => {
    const edited = new User('u1', { ...saved, user_name: '山田 太郎' })
    const latest = new User('u2', { user_name: '佐藤 花子' })

    expect(mergeProfileEdits(latest, saved, edited)).toMatchObject({ id: 'u2', user_name: '佐藤 花子' })
  })
})
