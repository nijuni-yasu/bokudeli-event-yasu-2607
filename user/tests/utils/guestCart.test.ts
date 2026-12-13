import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NO_ORDER_PARTICIPATION_MENU_ID } from '@shokujii/common/schemas/EventItemType.js'
import { NO_ORDER_PARTICIPATION_BLOCKED_PARTNER_IN_CART_MESSAGE } from '@shokujii/common/utils/noOrderParticipationMessages.js'
import {
  addGuestCartItem,
  buildGuestCartLine,
  countGuestCartItems,
  GUEST_CART_STORAGE_KEY,
  readGuestCart,
  toGuestCartItemInputs,
  writeGuestCart,
  type GuestCartItem,
  type GuestCartItemInput,
} from '@/utils/guestCart'

const input = (overrides: Partial<GuestCartItemInput> = {}): GuestCartItemInput => ({
  community_id: 'community-1',
  community_account: 'tokyo',
  event_id: 'event-1',
  menu_id: 'menu-1',
  menu_name: 'カレー',
  count: 1,
  presented_menu_price: 1000,
  ...overrides,
})

const item = (overrides: Partial<GuestCartItem> = {}): GuestCartItem => ({
  ...input(),
  id: 'row-1',
  added_at: 1,
  ...overrides,
})

const noOrder = (overrides: Partial<GuestCartItemInput> = {}) =>
  input({ menu_id: NO_ORDER_PARTICIPATION_MENU_ID, menu_name: '食事は持参する', presented_menu_price: 0, ...overrides })

const meta = { id: 'new', now: 2 }

const menu = {
  menu_id: 'menu-1',
  menu_name: 'カレー',
  menu_price: 1000,
  options: [
    {
      option_id: 'size',
      option_name: 'サイズ',
      selection: 'single' as const,
      required: true,
      option_items: [
        { item_id: 'm', name: '並', price_delta: 0 },
        { item_id: 'l', name: '大盛', price_delta: 200 },
      ],
    },
  ],
}

describe('readGuestCart / writeGuestCart', () => {
  const store = new Map<string, string>()

  beforeEach(() => {
    store.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('書いた内容を読める。空にするとキーごと消える', () => {
    const items = [item({ selected_items: [{ option_id: 'size', item_id: 'l' }] })]
    expect(writeGuestCart(items)).toBe(true)
    expect(readGuestCart()).toEqual(items)
    writeGuestCart([])
    expect(store.has(GUEST_CART_STORAGE_KEY)).toBe(false)
  })

  it.each([
    ['JSON でない', '{'],
    ['配列でない', '{"id":"row-1"}'],
    ['未保存', null],
  ])('%s ときは空を返す', (_, raw) => {
    if (raw != null) {
      store.set(GUEST_CART_STORAGE_KEY, raw)
    }
    expect(readGuestCart()).toEqual([])
  })

  it('形の合わない行だけを捨てる', () => {
    const broken = [
      null,
      'text',
      { ...item(), event_id: undefined },
      { ...item(), menu_id: '' },
      { ...item(), count: 0 },
      { ...item(), count: 1.5 },
      { ...item(), presented_menu_price: '1000' },
      { ...item(), selected_items: [{ option_id: 'size' }] },
    ]
    store.set(GUEST_CART_STORAGE_KEY, JSON.stringify([...broken, item({ id: 'ok' })]))
    expect(readGuestCart().map((row) => row.id)).toEqual(['ok'])
  })

  it('localStorage が使えない環境では、読むと空、書くと false', () => {
    const fail = () => {
      throw new Error('denied')
    }
    vi.stubGlobal('localStorage', { getItem: fail, setItem: fail, removeItem: fail })
    expect(readGuestCart()).toEqual([])
    expect(writeGuestCart([item()])).toBe(false)
  })
})

describe('addGuestCartItem', () => {
  it('同じメニューと同じオプションは、選んだ順が違っても数量を足す', () => {
    const a = { option_id: 'a', item_id: '1' }
    const b = { option_id: 'b', item_id: '2' }
    const result = addGuestCartItem(
      [item({ count: 2, selected_items: [a, b] })],
      input({ count: 3, selected_items: [b, a] }),
      meta,
    )
    expect(result).toEqual([item({ count: 5, selected_items: [a, b] })])
  })

  it.each([
    ['オプションが違う', input({ selected_items: [{ option_id: 'size', item_id: 'l' }] })],
    ['価格が違う', input({ presented_menu_price: 1200 })],
    ['イベントが違う', input({ event_id: 'event-2' })],
  ])('%s ときは別の行にする', (_, added) => {
    expect(addGuestCartItem([item()], added, meta)).toEqual([item(), { ...added, id: 'new', added_at: 2 }])
  })

  it('カートへの追加を試したあとに残った行には足さず、別の行にする', () => {
    const attempted = item({ attempted_at: 1 })

    expect(addGuestCartItem([attempted], input(), meta)).toEqual([attempted, { ...input(), id: 'new', added_at: 2 }])
  })

  it('「食事は持参する」は数量1で、重ねて足しても増えない', () => {
    const first = addGuestCartItem([], noOrder({ count: 3 }), meta)
    expect(first).toEqual([{ ...noOrder(), id: 'new', added_at: 2 }])
    expect(addGuestCartItem(first, noOrder(), { id: 'again', now: 3 })).toEqual(first)
  })

  it('お店のメニューを控えているイベントには「食事は持参する」を足せない', () => {
    expect(() => addGuestCartItem([item()], noOrder(), meta)).toThrow(
      NO_ORDER_PARTICIPATION_BLOCKED_PARTNER_IN_CART_MESSAGE,
    )
    expect(addGuestCartItem([item()], noOrder({ event_id: 'event-2' }), meta)).toHaveLength(2)
  })

  it('お店のメニューを足すと、同じイベントの「食事は持参する」だけが外れる', () => {
    const current = [
      item({ ...noOrder(), id: 'same-event' }),
      item({ ...noOrder({ event_id: 'event-2' }), id: 'other-event' }),
    ]
    expect(addGuestCartItem(current, input(), meta).map((row) => row.id)).toEqual(['other-event', 'new'])
  })
})

it('countGuestCartItems は数量の合計を返す', () => {
  expect(countGuestCartItems([item({ count: 2 }), item({ id: 'row-2', count: 3 })])).toBe(5)
})

describe('toGuestCartItemInputs', () => {
  const request = (menus: Parameters<typeof toGuestCartItemInputs>[0]['menus']) => ({
    community_id: 'community-1',
    event_id: 'event-1',
    menus,
  })

  it('カート追加の依頼を、オプション込みの名前と一緒に控える形にする', () => {
    const selected_items = [{ option_id: 'size', item_id: 'l' }]
    expect(
      toGuestCartItemInputs(
        request([{ menu_id: 'menu-1', count: 2, selected_items, presented_menu_price: 1200 }]),
        'tokyo',
        [menu],
      ),
    ).toEqual([input({ menu_name: 'カレー（大盛）', count: 2, selected_items, presented_menu_price: 1200 })])
  })

  it('メニューが無いときと、必須のオプションが無いときは throw する', () => {
    expect(() => toGuestCartItemInputs(request([{ menu_id: 'gone', count: 1 }]), 'tokyo', [menu])).toThrow()
    expect(() => toGuestCartItemInputs(request([{ menu_id: 'menu-1', count: 1 }]), 'tokyo', [menu])).toThrow()
  })
})

describe('buildGuestCartLine', () => {
  const row = item({
    count: 2,
    menu_name: 'カレー（大盛）',
    presented_menu_price: 1200,
    selected_items: [{ option_id: 'size', item_id: 'l' }],
  })

  it('今のメニューの価格で計算する', () => {
    expect(buildGuestCartLine(row, { ...menu, menu_price: 1100 })).toEqual({
      id: 'row-1',
      name: 'カレー（大盛）',
      count: 2,
      unitPrice: 1300,
      totalPrice: 2600,
    })
  })

  it.each([
    ['メニューが無くなった', undefined],
    ['オプションが変わった', { ...menu, options: [] }],
  ])('%s ときは控えた名前と価格を出す', (_, eventMenu) => {
    expect(buildGuestCartLine(row, eventMenu)).toMatchObject({
      name: 'カレー（大盛）',
      unitPrice: 1200,
      totalPrice: 2400,
    })
  })
})
