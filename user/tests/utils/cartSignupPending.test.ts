import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CART_SIGNUP_PENDING_STORAGE_KEY,
  clearCartSignupPending,
  readCartSignupPending,
  writeCartSignupPending,
  type CartSignupPending,
} from '@/utils/cartSignupPending'

const HOUR = 60 * 60 * 1000
const SENT_AT = 1_000_000
const pending: CartSignupPending = { email: 'a@example.com', mode: 'register', sent_at: SENT_AT }

describe('cartSignupPending', () => {
  let storage: Map<string, string>

  beforeEach(() => {
    storage = new Map()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('控えた状態を読み戻せる', () => {
    writeCartSignupPending(pending)

    expect(readCartSignupPending(SENT_AT + HOUR - 1)).toEqual(pending)
  })

  it('閉じたことも読み戻せる', () => {
    writeCartSignupPending({ ...pending, dismissed: true })

    expect(readCartSignupPending(SENT_AT)).toEqual({ ...pending, dismissed: true })
  })

  it('送信から1時間を過ぎたら、使わずに消す', () => {
    writeCartSignupPending(pending)

    expect(readCartSignupPending(SENT_AT + HOUR)).toBeNull()
    expect(storage.size).toBe(0)
  })

  it.each([
    ['JSON ではない', '{'],
    ['null', 'null'],
    ['メールアドレスが空', JSON.stringify({ ...pending, email: '' })],
    ['知らないモード', JSON.stringify({ ...pending, mode: 'change' })],
    ['送信時刻が無い', JSON.stringify({ email: 'a@example.com', mode: 'login' })],
    ['閉じたかどうかが真偽値でない', JSON.stringify({ ...pending, dismissed: 'yes' })],
  ])('形の合わない値は捨てて消す（%s）', (_, raw) => {
    storage.set(CART_SIGNUP_PENDING_STORAGE_KEY, raw)

    expect(readCartSignupPending(SENT_AT)).toBeNull()
    expect(storage.size).toBe(0)
  })

  it('消したあとは null を返す', () => {
    writeCartSignupPending(pending)
    clearCartSignupPending()

    expect(readCartSignupPending(SENT_AT)).toBeNull()
  })

  it('sessionStorage が使えない環境でも throw しない', () => {
    const fail = () => {
      throw new Error('denied')
    }
    vi.stubGlobal('sessionStorage', { getItem: fail, setItem: fail, removeItem: fail })

    expect(() => writeCartSignupPending(pending)).not.toThrow()
    expect(readCartSignupPending(SENT_AT)).toBeNull()
  })
})
