import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FirebaseError } from 'firebase/app'

const mocks = vi.hoisted(() => ({
  signInWithCustomToken: vi.fn(),
  requestEmailLogin: vi.fn(),
  requestEmailRegistration: vi.fn(),
  confirmEmailLogin: vi.fn(),
  confirmEmailRegistration: vi.fn(),
  setLastLoginProvider: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))
vi.mock('firebase/auth', () => ({
  getAuth: () => 'auth',
  signInWithCustomToken: mocks.signInWithCustomToken,
}))
vi.mock('@shokujii/base/apis/user', () => ({
  requestEmailLogin: mocks.requestEmailLogin,
  requestEmailRegistration: mocks.requestEmailRegistration,
  confirmEmailLogin: mocks.confirmEmailLogin,
  confirmEmailRegistration: mocks.confirmEmailRegistration,
}))
vi.mock('@shokujii/base/utils/lastLoginProvider.js', () => ({ setLastLoginProvider: mocks.setLastLoginProvider }))
vi.mock('@/utils/verificationRunId', () => ({ verificationRunIdForRequest: () => ({ verification_run_id: 'run-1' }) }))

import { SwitchToLoginCodeError, useEmailPassCode } from '@/utils/useEmailPassCode'

const EMAIL = 'a@example.com'
const alreadyExists = () => new FirebaseError('functions/already-exists', 'used')

beforeEach(() => {
  vi.resetAllMocks()
})

describe('sendPassCode', () => {
  it('新規登録のコードを送る', async () => {
    await expect(useEmailPassCode().sendPassCode(EMAIL, 'register')).resolves.toBe('register')
    expect(mocks.requestEmailRegistration).toHaveBeenCalledWith({ email: EMAIL })
    expect(mocks.requestEmailLogin).not.toHaveBeenCalled()
  })

  it('ログインのコードを送る', async () => {
    await expect(useEmailPassCode().sendPassCode(EMAIL, 'login')).resolves.toBe('login')
    expect(mocks.requestEmailLogin).toHaveBeenCalledWith({ email: EMAIL, verification_run_id: 'run-1' })
    expect(mocks.requestEmailRegistration).not.toHaveBeenCalled()
  })

  it('登録済みならログインのコードに切り替える', async () => {
    mocks.requestEmailRegistration.mockRejectedValue(alreadyExists())
    await expect(useEmailPassCode().sendPassCode(EMAIL, 'register')).resolves.toBe('login')
    expect(mocks.requestEmailLogin).toHaveBeenCalledTimes(1)
  })

  it('切り替えたログインのコードの送信に失敗したことを区別できる', async () => {
    mocks.requestEmailRegistration.mockRejectedValue(alreadyExists())
    mocks.requestEmailLogin.mockRejectedValue(new Error('network'))
    await expect(useEmailPassCode().sendPassCode(EMAIL, 'register')).rejects.toBeInstanceOf(SwitchToLoginCodeError)
  })

  it('ほかの失敗はそのまま投げる', async () => {
    const error = new FirebaseError('functions/internal', 'internal')
    mocks.requestEmailRegistration.mockRejectedValue(error)
    await expect(useEmailPassCode().sendPassCode(EMAIL, 'register')).rejects.toBe(error)
    expect(mocks.requestEmailLogin).not.toHaveBeenCalled()
  })
})

describe('confirmPassCode', () => {
  it.each([
    ['register', mocks.confirmEmailRegistration],
    ['login', mocks.confirmEmailLogin],
  ] as const)('%s のコードを確定してログインする', async (mode, confirm) => {
    confirm.mockResolvedValue({ data: { token: 'token' } })
    await expect(useEmailPassCode().confirmPassCode(EMAIL, mode, '123456')).resolves.toEqual({
      status: 'signed-in',
      mode,
    })
    expect(confirm).toHaveBeenCalledWith({ email: EMAIL, passCode: '123456' })
    expect(mocks.signInWithCustomToken).toHaveBeenCalledWith('auth', 'token')
    expect(mocks.setLastLoginProvider).toHaveBeenCalledWith('custom')
  })

  it('確定する前に登録済みになっていたら、ログインのコードを送り直す', async () => {
    mocks.confirmEmailRegistration.mockRejectedValue(alreadyExists())
    await expect(useEmailPassCode().confirmPassCode(EMAIL, 'register', '123456')).resolves.toEqual({
      status: 'switched-to-login',
    })
    expect(mocks.requestEmailLogin).toHaveBeenCalledTimes(1)
    expect(mocks.signInWithCustomToken).not.toHaveBeenCalled()
  })

  it('コードが違うときは投げ、ログインしない', async () => {
    const error = new FirebaseError('functions/invalid-argument', 'pass code is not valid')
    mocks.confirmEmailLogin.mockRejectedValue(error)
    await expect(useEmailPassCode().confirmPassCode(EMAIL, 'login', '000000')).rejects.toBe(error)
    expect(mocks.signInWithCustomToken).not.toHaveBeenCalled()
    expect(mocks.setLastLoginProvider).not.toHaveBeenCalled()
  })
})
