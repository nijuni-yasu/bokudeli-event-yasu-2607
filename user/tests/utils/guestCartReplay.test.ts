import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FirebaseError } from 'firebase/app'
import { SOLD_OUT_MENU_ERROR_MESSAGE } from '@shokujii/common/utils/assertEventMenusOrderable.js'
import type { GuestCartItem } from '@/utils/guestCart'
import { replayGuestCart, resolveRejectedReason } from '@/utils/guestCartReplay'

const createItem = (id: string, overrides: Partial<GuestCartItem> = {}): GuestCartItem => ({
  id,
  community_id: 'community',
  community_account: 'account',
  event_id: 'event',
  menu_id: `menu-${id}`,
  menu_name: `メニュー${id}`,
  count: 2,
  presented_menu_price: 1000,
  added_at: 1,
  ...overrides,
})

const createGuestCart = (initial: GuestCartItem[]) => {
  let items = initial
  return {
    getLatest: () => items,
    remove: (id: string) => {
      items = items.filter((item) => item.id !== id)
    },
    markAttempted: (id: string) => {
      items = items.map((item) => (item.id === id ? { ...item, attempted_at: 2 } : item))
    },
  }
}

const soldOut = new FirebaseError('functions/failed-precondition', SOLD_OUT_MENU_ERROR_MESSAGE)

describe('resolveRejectedReason', () => {
  it.each([
    ['functions/failed-precondition', SOLD_OUT_MENU_ERROR_MESSAGE],
    ['functions/failed-precondition', '注文期限を過ぎています'],
    ['functions/failed-precondition', '定員に達しています'],
    ['functions/not-found', 'イベントが見つかりません'],
  ])('断られたときは、利用者に見せられる理由を返す（%s %s）', (code, message) => {
    expect(resolveRejectedReason(new FirebaseError(code, message))).toBe(message)
  })

  it('断られても、内部向けの文言は返さない', () => {
    const error = new FirebaseError('functions/failed-precondition', 'メニューが選択されていません: menu-1')

    expect(resolveRejectedReason(error)).toBeNull()
  })

  it.each([
    new FirebaseError('functions/internal', 'internal'),
    new FirebaseError('functions/unavailable', 'unavailable'),
    new FirebaseError('functions/unauthenticated', '認証が必要です'),
    new Error('network'),
  ])('それ以外の失敗は、もう一度試せるものとして undefined を返す（%s）', (error) => {
    expect(resolveRejectedReason(error)).toBeUndefined()
  })
})

describe('replayGuestCart', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('1行ずつ順番に呼び、入った行を控えから消す', async () => {
    const selected_items = [{ option_id: 'size', item_id: 'large' }]
    const guestCart = createGuestCart([createItem('1', { selected_items }), createItem('2')])
    let running = 0
    const addToCart = vi.fn(async () => {
      running++
      expect(running).toBe(1)
      await Promise.resolve()
      running--
    })

    const result = await replayGuestCart(guestCart, addToCart)

    expect(addToCart.mock.calls).toEqual([
      [
        {
          community_id: 'community',
          event_id: 'event',
          menus: [{ menu_id: 'menu-1', count: 2, presented_menu_price: 1000, selected_items }],
        },
      ],
      [
        {
          community_id: 'community',
          event_id: 'event',
          menus: [{ menu_id: 'menu-2', count: 2, presented_menu_price: 1000 }],
        },
      ],
    ])
    expect(result).toEqual({ rejected: [], hasRetryable: false })
    expect(guestCart.getLatest()).toEqual([])
  })

  it('断られた行は控えから消して理由を返し、残りの行を続ける', async () => {
    const guestCart = createGuestCart([createItem('1'), createItem('2')])
    const addToCart = vi.fn().mockRejectedValueOnce(soldOut).mockResolvedValueOnce(undefined)

    const result = await replayGuestCart(guestCart, addToCart)

    expect(result).toEqual({
      rejected: [{ id: '1', menu_name: 'メニュー1', reason: SOLD_OUT_MENU_ERROR_MESSAGE }],
      hasRetryable: false,
    })
    expect(addToCart).toHaveBeenCalledTimes(2)
    expect(guestCart.getLatest()).toEqual([])
  })

  it('通信に失敗した行は控えに残し、残りの行を続ける', async () => {
    const guestCart = createGuestCart([createItem('1'), createItem('2')])
    const addToCart = vi
      .fn()
      .mockRejectedValueOnce(new FirebaseError('functions/unavailable', 'unavailable'))
      .mockResolvedValueOnce(undefined)

    const result = await replayGuestCart(guestCart, addToCart)

    expect(result).toEqual({ rejected: [], hasRetryable: true })
    expect(guestCart.getLatest().map((item) => item.id)).toEqual(['1'])
  })

  it('呼ぶ前に印を付ける。途中でページを閉じても、次に自動で呼び直さない', async () => {
    const guestCart = createGuestCart([createItem('1')])
    const addToCart = vi.fn(async () => {
      expect(guestCart.getLatest()[0]?.attempted_at).toBe(2)
    })

    await replayGuestCart(guestCart, addToCart)

    expect(addToCart).toHaveBeenCalledOnce()
  })

  it('一度呼んだ行は自動では呼ばず、控えに残す', async () => {
    const guestCart = createGuestCart([createItem('1', { attempted_at: 1 }), createItem('2')])
    const addToCart = vi.fn().mockResolvedValue(undefined)

    const result = await replayGuestCart(guestCart, addToCart)

    expect(addToCart).toHaveBeenCalledOnce()
    expect(result).toEqual({ rejected: [], hasRetryable: true })
    expect(guestCart.getLatest().map((item) => item.id)).toEqual(['1'])
  })

  it('利用者が選んだときは、一度呼んだ行も呼ぶ', async () => {
    const guestCart = createGuestCart([createItem('1', { attempted_at: 1 })])
    const addToCart = vi.fn().mockResolvedValue(undefined)

    const result = await replayGuestCart(guestCart, addToCart, { includeAttempted: true })

    expect(addToCart).toHaveBeenCalledOnce()
    expect(result).toEqual({ rejected: [], hasRetryable: false })
    expect(guestCart.getLatest()).toEqual([])
  })

  it('途中でログインしている人が変わったら、残りの行には手を付けない', async () => {
    const guestCart = createGuestCart([createItem('1'), createItem('2')])
    let uid = 'a'
    const addToCart = vi.fn(async () => {
      uid = 'b'
    })

    const result = await replayGuestCart(guestCart, addToCart, { canContinue: () => uid === 'a' })

    expect(addToCart).toHaveBeenCalledOnce()
    expect(result).toEqual({ rejected: [], hasRetryable: false })
    expect(guestCart.getLatest()).toEqual([createItem('2')])
  })

  it('途中でほかのタブが消した行は呼ばない', async () => {
    const guestCart = createGuestCart([createItem('1'), createItem('2')])
    const addToCart = vi.fn().mockImplementationOnce(async () => guestCart.remove('2'))

    await replayGuestCart(guestCart, addToCart)

    expect(addToCart).toHaveBeenCalledOnce()
  })
})
