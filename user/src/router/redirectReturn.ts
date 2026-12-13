/** 認証のリダイレクトから戻ってくる画面 */
const REDIRECT_RETURN_PATHS = ['/login', '/register', '/register/complete', '/profile', '/pass-code', '/cart']

/** 認証から戻ったとき以外にも、ふつうに開いたり読み込み直したりする画面。認証の結果が無ければそのまま表示する */
const STAY_WITHOUT_CREDENTIAL_PATHS = ['/pass-code', '/cart']

export const isRedirectReturnPath = (path: string): boolean => REDIRECT_RETURN_PATHS.includes(path)

/**
 * 最初に開いた画面が認証の戻り先だったときに、次に何をするかを決める。
 * - `stay`: 何もせず、その画面を表示する
 * - `previous-page`: 未ログインなので、ログインする前にいた画面へ戻す
 * - `complete-auth`: プロフィールの更新などの後処理をして、遷移先を決める
 */
export const resolveRedirectReturnAction = (
  path: string,
  auth: { isSignedIn: boolean; hasCredential: boolean },
): 'stay' | 'previous-page' | 'complete-auth' => {
  const canStay = STAY_WITHOUT_CREDENTIAL_PATHS.includes(path)
  if (!auth.isSignedIn) {
    return canStay ? 'stay' : 'previous-page'
  }
  return canStay && !auth.hasCredential ? 'stay' : 'complete-auth'
}
