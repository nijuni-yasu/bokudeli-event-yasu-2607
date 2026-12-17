import { describe, expect, it } from 'vitest'
import { isRedirectReturnPath, resolveRedirectReturnAction } from '@/router/redirectReturn'

describe('isRedirectReturnPath', () => {
  it.each(['/login', '/register', '/register/complete', '/profile', '/pass-code', '/cart'])('%s は戻り先', (path) => {
    expect(isRedirectReturnPath(path)).toBe(true)
  })

  it.each(['/', '/cart/form', '/orders'])('%s は戻り先ではない', (path) => {
    expect(isRedirectReturnPath(path)).toBe(false)
  })
})

describe('resolveRedirectReturnAction', () => {
  it.each(['/cart', '/pass-code'])('%s は、未ログインで開いても別の画面へ移さない', (path) => {
    expect(resolveRedirectReturnAction(path, { isSignedIn: false, hasCredential: false })).toBe('stay')
  })

  it.each(['/cart', '/pass-code'])('%s は、ログイン済みで読み込み直しても別の画面へ移さない', (path) => {
    expect(resolveRedirectReturnAction(path, { isSignedIn: true, hasCredential: false })).toBe('stay')
  })

  it.each(['/cart', '/pass-code'])('%s に認証の結果を持って戻ったら、後処理をする', (path) => {
    expect(resolveRedirectReturnAction(path, { isSignedIn: true, hasCredential: true })).toBe('complete-auth')
  })

  it('ほかの戻り先は、未ログインなら元の画面へ戻す', () => {
    expect(resolveRedirectReturnAction('/register', { isSignedIn: false, hasCredential: false })).toBe('previous-page')
  })

  it('ほかの戻り先は、ログイン済みなら認証の結果が無くても後処理をする', () => {
    expect(resolveRedirectReturnAction('/login', { isSignedIn: true, hasCredential: false })).toBe('complete-auth')
  })
})
