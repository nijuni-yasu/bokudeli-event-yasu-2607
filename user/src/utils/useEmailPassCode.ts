import { getAuth, signInWithCustomToken } from 'firebase/auth'
import { useRoute } from 'vue-router'
import {
  confirmEmailLogin,
  confirmEmailRegistration,
  requestEmailLogin,
  requestEmailRegistration,
} from '@shokujii/base/apis/user'
import { setLastLoginProvider } from '@shokujii/base/utils/lastLoginProvider.js'
import type { PassCodeMode } from '@/router/utils'
import { isAlreadyRegisteredEmailError } from '@/utils/emailAuthError'
import { verificationRunIdForRequest } from '@/utils/verificationRunId'

/** 登録済みのメールアドレスだったので、ログイン用のコードへ切り替えようとして、その送信に失敗した */
export class SwitchToLoginCodeError extends Error {
  constructor(cause: unknown) {
    super('Failed to send a login code after finding the email already registered', { cause })
    this.name = 'SwitchToLoginCodeError'
  }
}

/** `switched-to-login`: 登録済みだったので、ログイン用のコードを送り直した。まだログインしていない */
export type ConfirmPassCodeResult = { status: 'signed-in'; mode: PassCodeMode } | { status: 'switched-to-login' }

/**
 * メールアドレスに送る6桁のコードの処理（#2590）。画面の遷移や表示は呼び出し側が持つ。
 * setup 内で呼び出すこと。
 */
export const useEmailPassCode = () => {
  const route = useRoute()

  const sendLoginCode = async (email: string): Promise<void> => {
    await requestEmailLogin({ email, ...verificationRunIdForRequest(route) })
  }

  const switchToLoginCode = async (email: string): Promise<void> => {
    try {
      await sendLoginCode(email)
    } catch (error) {
      throw new SwitchToLoginCodeError(error)
    }
  }

  /**
   * コードを送る（再送も同じ）。新規登録のコードを頼んで登録済みだったときは、ログイン用のコードを送る。
   *
   * @returns 実際に送ったコードのモード
   */
  const sendPassCode = async (email: string, mode: PassCodeMode): Promise<PassCodeMode> => {
    if (mode === 'login') {
      await sendLoginCode(email)
      return 'login'
    }
    try {
      await requestEmailRegistration({ email })
      return 'register'
    } catch (error) {
      if (!isAlreadyRegisteredEmailError(error)) {
        throw error
      }
      await switchToLoginCode(email)
      return 'login'
    }
  }

  /** コードを確定してログインする。コードが違うときなどは throw する */
  const confirmPassCode = async (
    email: string,
    mode: PassCodeMode,
    passCode: string,
  ): Promise<ConfirmPassCodeResult> => {
    let token: string
    try {
      const result =
        mode === 'register'
          ? await confirmEmailRegistration({ email, passCode })
          : await confirmEmailLogin({ email, passCode })
      token = result.data.token
    } catch (error) {
      if (mode !== 'register' || !isAlreadyRegisteredEmailError(error)) {
        throw error
      }
      await switchToLoginCode(email)
      return { status: 'switched-to-login' }
    }
    await signInWithCustomToken(getAuth(), token)
    setLastLoginProvider('custom')
    return { status: 'signed-in', mode }
  }

  return { sendPassCode, confirmPassCode }
}
