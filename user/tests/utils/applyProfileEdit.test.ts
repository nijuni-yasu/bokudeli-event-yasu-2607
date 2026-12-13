import { describe, expect, it } from 'vitest'
import { User } from '@shokujii/common/schemas/User.js'
import { applyProfileEdit } from '@/utils/applyProfileEdit'

const temporaryUser = (overrides: Partial<User> = {}) =>
  new User('u1', {
    created_at: 1,
    user_name: 'ハンバーガー部長',
    user_image_url: 'preset:hamburger',
    is_temporary_profile: true,
    ...overrides,
  })

describe('applyProfileEdit', () => {
  it('名前を変えて保存すると「仮のまま」の印が外れる', () => {
    const result = applyProfileEdit(temporaryUser({ user_name: '太郎' }), temporaryUser())
    expect(result).toMatchObject({ user_name: '太郎', user_image_url: 'preset:hamburger', is_temporary_profile: false })
  })

  it('自己紹介だけを変えて保存しても印は残る', () => {
    const result = applyProfileEdit(temporaryUser({ user_description: 'よろしくお願いします' }), temporaryUser())
    expect(result).toMatchObject({ user_description: 'よろしくお願いします', is_temporary_profile: true })
  })

  it('ランダムボタンで名前が変わったあとに保存しても印は残る', () => {
    const shuffled = { user_name: 'すし大臣', user_image_url: 'preset:sushi' }
    expect(applyProfileEdit(temporaryUser(shuffled), temporaryUser(shuffled)).is_temporary_profile).toBe(true)
  })

  it('画面を開いている間に別の端末で印が外れていたら、付け直さない', () => {
    const result = applyProfileEdit(temporaryUser(), temporaryUser({ is_temporary_profile: false }))
    expect(result.is_temporary_profile).toBe(false)
  })

  it('仮でない人が保存しても印は付かず、ほかの項目も変わらない', () => {
    const saved = temporaryUser({ is_temporary_profile: false, friend_count: 3 })
    const result = applyProfileEdit(temporaryUser({ is_temporary_profile: false, friend_count: 3 }), saved)
    expect(result).toMatchObject({ created_at: 1, friend_count: 3, is_temporary_profile: false })
  })
})
