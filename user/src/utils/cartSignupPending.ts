import type { PassCodeMode } from '@/router/utils'

/**
 * カート画面のメールアドレスの確認で、コードを送ったあとの状態（#2591）。
 * メールアプリに切り替えて戻るとページが読み込み直されることがあるので、sessionStorage に控えて開き直す。
 */
export const CART_SIGNUP_PENDING_STORAGE_KEY = 'shokujii:cart_signup_pending'

const CART_SIGNUP_PENDING_DURATION_MS = 60 * 60 * 1000

export type CartSignupPending = {
  email: string
  mode: PassCodeMode
  sent_at: number
  /** 人が × などで閉じた。読み込み直しても自動では開かず、注文のボタンを押したときにコードの入力から続ける */
  dismissed?: boolean
}

const isCartSignupPending = (value: unknown): value is CartSignupPending =>
  typeof value === 'object' &&
  value !== null &&
  'email' in value &&
  typeof value.email === 'string' &&
  value.email !== '' &&
  'mode' in value &&
  (value.mode === 'login' || value.mode === 'register') &&
  'sent_at' in value &&
  typeof value.sent_at === 'number' &&
  (!('dismissed' in value) || typeof value.dismissed === 'boolean')

export const clearCartSignupPending = (): void => {
  try {
    sessionStorage.removeItem(CART_SIGNUP_PENDING_STORAGE_KEY)
  } catch {
    // sessionStorage が使えない環境では、控えそのものが無い
  }
}

/** 控えた状態を読む。形の合わない値と、送信から1時間を過ぎた値は消して null を返す */
export const readCartSignupPending = (now: number): CartSignupPending | null => {
  try {
    const raw = sessionStorage.getItem(CART_SIGNUP_PENDING_STORAGE_KEY)
    if (raw == null) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (isCartSignupPending(parsed) && now - parsed.sent_at < CART_SIGNUP_PENDING_DURATION_MS) {
      return {
        email: parsed.email,
        mode: parsed.mode,
        sent_at: parsed.sent_at,
        ...(parsed.dismissed === true ? { dismissed: true } : {}),
      }
    }
  } catch {
    // 読めない値は下で消す
  }
  clearCartSignupPending()
  return null
}

export const writeCartSignupPending = (pending: CartSignupPending): void => {
  try {
    sessionStorage.setItem(CART_SIGNUP_PENDING_STORAGE_KEY, JSON.stringify(pending))
  } catch {
    // 控えられなくても、ページを読み込み直さなければ続けられる
  }
}
