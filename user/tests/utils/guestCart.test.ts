import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NO_ORDER_PARTICIPATION_MENU_ID } from '@shokujii/common/schemas/EventItemType.js'
import { NO_ORDER_PARTICIPATION_BLOCKED_PARTNER_IN_CART_MESSAGE } from '@shokujii/common/utils/noOrderParticipationMessages.js'
import {
  addGuestCartItem,
  changeGuestCartItemCount,
  isNoOrderParticipationOnly,
  summarizeGuestCartEvent,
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

it('changeGuestCartItemCount は1行の数量だけを変え、1より少なくしない', () => {
  const rows = [item({ id: 'a', count: 2 }), item({ id: 'b', count: 3 })]

  expect(changeGuestCartItemCount(rows, 'a', 4).map((row) => row.count)).toEqual([4, 3])
  expect(changeGuestCartItemCount(rows, 'a', 0).map((row) => row.count)).toEqual([1, 3])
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
      menuId: 'menu-1',
      name: 'カレー（大盛）',
      priceLines: [
        { name: 'カレー', amount: 1100 },
        { name: '大盛', amount: 200 },
      ],
      count: 2,
      unitPrice: 1300,
      totalPrice: 2600,
      discount: 0,
      isSoldOut: false,
    })
  })

  it('売り切れのメニューは印を付ける', () => {
    expect(buildGuestCartLine(row, { ...menu, is_sold_out: true }).isSoldOut).toBe(true)
  })

  it.each([
    ['全額おごり', { type: 'free' as const }, 2400],
    ['金額指定おごり', { type: 'discount' as const, off_amount: 500 }, 1000],
    ['金額指定おごりが価格より大きい', { type: 'discount' as const, off_amount: 2000 }, 2400],
  ])('%s は、1個あたりの割引に数量を掛ける', (_, settings, discount) => {
    const payment = { event_payment: 'community_bill' as const, community_bill_settings: settings }

    expect(buildGuestCartLine(row, menu, payment).discount).toBe(discount)
  })

  it('主催者のメニューには、おごりを付けない', () => {
    const payment = { event_payment: 'community_bill' as const, community_bill_settings: { type: 'free' as const } }

    expect(buildGuestCartLine(row, { ...menu, item_type: 'organizer_menu' }, payment).discount).toBe(0)
  })

  it.each([
    ['事前決済', { event_payment: 'user_advance' as const }],
    ['おごりの設定が読めない', { event_payment: 'community_bill' as const }],
  ])('%s のときは割引しない', (_, payment) => {
    expect(buildGuestCartLine(row, menu, payment).discount).toBe(0)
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

describe('summarizeGuestCartEvent', () => {
  const line = (totalPrice: number, discount = 0) => ({
    id: 'row',
    name: 'カレー',
    count: 1,
    unitPrice: totalPrice,
    totalPrice,
    discount,
  })

  it('事前決済は、メニューの合計にシステム利用料を足す', () => {
    expect(summarizeGuestCartEvent([line(800), line(400)], { event_payment: 'user_advance' })).toEqual({
      subtotal: 1200,
      fee: 110,
      total: 1310,
    })
  })

  it('金額指定おごりは、割引を引いた残りに利用料を足す', () => {
    const payment = {
      event_payment: 'community_bill' as const,
      community_bill_settings: { type: 'discount' as const, off_amount: 500 },
    }

    expect(summarizeGuestCartEvent([line(800, 500)], payment)).toEqual({ subtotal: 300, fee: 110, total: 410 })
  })

  it('全額おごりで払う額が無いときは、利用料がかからない', () => {
    const payment = { event_payment: 'community_bill' as const, community_bill_settings: { type: 'free' as const } }

    expect(summarizeGuestCartEvent([line(800, 800)], payment)).toEqual({ subtotal: 0, fee: 0, total: 0 })
  })

  it.each([
    ['当日払い', { event_payment: 'user_on_day' as const }],
    ['企業の補助', { event_payment: 'enterprise_subsidy' as const }],
    ['イベントを読み込む前', undefined],
  ])('%s は利用料を出さない', (_, payment) => {
    expect(summarizeGuestCartEvent([line(800)], payment)).toEqual({ subtotal: 800, fee: 0, total: 800 })
  })
})

it('isNoOrderParticipationOnly は「食事は持参する」だけのときに true', () => {
  expect(isNoOrderParticipationOnly([{ menu_id: NO_ORDER_PARTICIPATION_MENU_ID }])).toBe(true)
  expect(isNoOrderParticipationOnly([{ menu_id: NO_ORDER_PARTICIPATION_MENU_ID }, { menu_id: 'menu-1' }])).toBe(false)
  expect(isNoOrderParticipationOnly([])).toBe(false)
})
