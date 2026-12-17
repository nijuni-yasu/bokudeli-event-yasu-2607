import { NO_ORDER_PARTICIPATION_MENU_ID, type EventItemTypeType } from '@shokujii/common/schemas/EventItemType.js'
import type { AddToCartRequest } from '@shokujii/common/apis/order.js'
import type { CommunityBillSettingsType, EventPaymentType } from '@shokujii/common/schemas/Event.js'
import type { CartSelectedItemType } from '@shokujii/common/schemas/menuOption.js'
import {
  buildMenuPriceLines,
  formatOrderMenuDisplayName,
  type MenuPriceLine,
  resolveEventMenuCartOrder,
  type ResolveEventMenuCartOrderInput,
} from '@shokujii/common/utils/menuOption.js'
import { NO_ORDER_PARTICIPATION_BLOCKED_PARTNER_IN_CART_MESSAGE } from '@shokujii/common/utils/noOrderParticipationMessages.js'
import { isPartnerSuppliedItem } from '@shokujii/common/utils/eventItemType.js'
import { computePaymentCommunityBillOffAmount } from '@shokujii/common/utils/paymentCommunityBillOffAmount.js'
import { previewUserPaymentFee } from '@shokujii/common/utils/paymentUserFee.js'

/**
 * 未ログインの人がカートに追加した内容を、登録・ログインまでブラウザに控える（#1716）。
 * カートの代わりではなく一時置き場。価格や在庫の確定は、ログイン後に呼ぶ addToCart がサーバー側で行う。
 */
export const GUEST_CART_STORAGE_KEY = 'shokujii:guest_cart:v1'

export type GuestCartItem = {
  id: string
  community_id: string
  community_account: string
  event_id: string
  menu_id: string
  /** 追加したときの表示名（オプション込み）。メニューを読めないときの表示に使う */
  menu_name: string
  count: number
  selected_items?: CartSelectedItemType[]
  /** 追加したときに表示していた1個の価格 */
  presented_menu_price: number
  added_at: number
  /** ログイン後に addToCart を呼んだ時刻。結果を受け取れずに残った行は、サーバーでは入っていることがある */
  attempted_at?: number
}

export type GuestCartItemInput = Omit<GuestCartItem, 'id' | 'added_at' | 'attempted_at'>

type EventMenuForCart = ResolveEventMenuCartOrderInput['eventMenu'] & {
  item_type?: EventItemTypeType
  is_sold_out?: boolean
}

/** 金額の計算に使う、イベントの支払いの設定 */
export type GuestCartEventPayment = {
  event_payment: EventPaymentType
  community_bill_settings?: CommunityBillSettingsType
}

/** カート追加の依頼を、控える形に直す。オプションの選択が正しくないときは throw する */
export const toGuestCartItemInputs = (
  request: AddToCartRequest,
  communityAccount: string,
  eventMenus: readonly EventMenuForCart[],
): GuestCartItemInput[] =>
  request.menus.map((menu) => {
    const eventMenu = eventMenus.find((candidate) => candidate.menu_id === menu.menu_id)
    if (eventMenu == null) {
      throw new Error(`Menu not found: ${menu.menu_id}`)
    }
    const resolved = resolveEventMenuCartOrder({ eventMenu, selectedItems: menu.selected_items })
    if (!resolved.ok) {
      throw new Error(resolved.reason)
    }
    return {
      community_id: request.community_id,
      community_account: communityAccount,
      event_id: request.event_id,
      menu_id: menu.menu_id,
      menu_name: formatOrderMenuDisplayName(eventMenu.menu_name, resolved.selected_options),
      count: menu.count,
      ...(menu.selected_items != null && menu.selected_items.length > 0 ? { selected_items: menu.selected_items } : {}),
      presented_menu_price: menu.presented_menu_price ?? resolved.menu_price,
    }
  })

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value !== ''

const isSelectedItem = (value: unknown): value is CartSelectedItemType =>
  isRecord(value) && isNonEmptyString(value.option_id) && isNonEmptyString(value.item_id)

const isGuestCartItem = (value: unknown): value is GuestCartItem =>
  isRecord(value) &&
  isNonEmptyString(value.id) &&
  isNonEmptyString(value.community_id) &&
  isNonEmptyString(value.community_account) &&
  isNonEmptyString(value.event_id) &&
  isNonEmptyString(value.menu_id) &&
  typeof value.menu_name === 'string' &&
  typeof value.count === 'number' &&
  Number.isInteger(value.count) &&
  value.count > 0 &&
  (value.selected_items === undefined ||
    (Array.isArray(value.selected_items) && value.selected_items.every(isSelectedItem))) &&
  typeof value.presented_menu_price === 'number' &&
  Number.isFinite(value.presented_menu_price) &&
  typeof value.added_at === 'number' &&
  (value.attempted_at === undefined || typeof value.attempted_at === 'number')

/** 控えた内容を読む。形の合わない行は捨てる。localStorage が使えない環境では空を返す */
export const readGuestCart = (): GuestCartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY)
    if (raw == null) {
      return []
    }
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isGuestCartItem) : []
  } catch {
    return []
  }
}

/** @returns 書き込めたか。localStorage が使えない環境では false */
export const writeGuestCart = (items: readonly GuestCartItem[]): boolean => {
  try {
    if (items.length === 0) {
      localStorage.removeItem(GUEST_CART_STORAGE_KEY)
    } else {
      localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items))
    }
    return true
  } catch {
    return false
  }
}

const selectedItemsKey = (selectedItems: readonly CartSelectedItemType[] | undefined): string =>
  (selectedItems ?? [])
    .map((item) => JSON.stringify([item.option_id, item.item_id]))
    .sort()
    .join()

/**
 * 控えに1行足す。登録後に入らない事態を減らすため、addToCart（functions）と同じ決まりを守る。
 * - 「食事は持参する」は数量1だけ。お店のメニューを控えているイベントには足せない（throw する）
 * - お店のメニューを足したら、同じイベントの「食事は持参する」を外す
 * - 同じメニューで同じオプションなら、行を増やさず数量を足す。価格が変わっていたら別の行にする。
 *   addToCart を呼んだあとに残った行には足さない（足すと、新しい分も自動で送られなくなる）
 */
export const addGuestCartItem = (
  items: readonly GuestCartItem[],
  input: GuestCartItemInput,
  meta: { id: string; now: number },
): GuestCartItem[] => {
  const isSameEvent = (item: GuestCartItem): boolean => item.event_id === input.event_id

  if (input.menu_id === NO_ORDER_PARTICIPATION_MENU_ID) {
    const sameEventItems = items.filter(isSameEvent)
    if (sameEventItems.some((item) => item.menu_id !== NO_ORDER_PARTICIPATION_MENU_ID)) {
      throw new Error(NO_ORDER_PARTICIPATION_BLOCKED_PARTNER_IN_CART_MESSAGE)
    }
    if (sameEventItems.length > 0) {
      return [...items]
    }
    return [...items, { ...input, count: 1, id: meta.id, added_at: meta.now }]
  }

  const rest = items.filter((item) => !(isSameEvent(item) && item.menu_id === NO_ORDER_PARTICIPATION_MENU_ID))
  const same = rest.find(
    (item) =>
      isSameEvent(item) &&
      item.attempted_at === undefined &&
      item.menu_id === input.menu_id &&
      item.presented_menu_price === input.presented_menu_price &&
      selectedItemsKey(item.selected_items) === selectedItemsKey(input.selected_items),
  )
  if (same == null) {
    return [...rest, { ...input, id: meta.id, added_at: meta.now }]
  }
  return rest.map((item) => (item.id === same.id ? { ...item, count: item.count + input.count } : item))
}

/** 1行の数量を変える。1より少なくはしない（消すときは行ごと消す） */
export const changeGuestCartItemCount = (items: readonly GuestCartItem[], id: string, count: number): GuestCartItem[] =>
  items.map((item) => (item.id === id ? { ...item, count: Math.max(1, count) } : item))

export const countGuestCartItems = (items: readonly GuestCartItem[]): number =>
  items.reduce((sum, item) => sum + item.count, 0)

export type GuestCartLine = {
  id: string
  menuId: string
  name: string
  /** オプションを選んだときの内訳。選んでいないときと、今のメニューから計算できないときは空 */
  priceLines: MenuPriceLine[]
  count: number
  unitPrice: number
  totalPrice: number
  /** 主催者が負担する額（数量分）。おごりのないイベントは 0 */
  discount: number
  isSoldOut: boolean
}

/**
 * 1個あたりの主催者の負担額。ログイン後にカートへ入れるとき（addToCart）と同じく、お店のメニューだけに付ける。
 * 設定が読めないおごりのイベントは、0 として扱う（金額はログイン後のカート画面で確定する）。
 */
const computeUnitDiscount = (
  unitPrice: number,
  itemType: EventItemTypeType | undefined,
  payment: GuestCartEventPayment | undefined,
): number => {
  if (payment == null || !isPartnerSuppliedItem(itemType)) {
    return 0
  }
  if (payment.event_payment === 'community_bill' && payment.community_bill_settings == null) {
    return 0
  }
  return computePaymentCommunityBillOffAmount(payment.event_payment, payment.community_bill_settings, unitPrice) ?? 0
}

/** 表示する1行を作る。今のメニューから計算できない行は、控えた名前と価格を出す */
export const buildGuestCartLine = (
  item: GuestCartItem,
  eventMenu: EventMenuForCart | undefined,
  payment?: GuestCartEventPayment,
): GuestCartLine => {
  const resolved =
    eventMenu != null ? resolveEventMenuCartOrder({ eventMenu, selectedItems: item.selected_items }) : null
  const unitPrice = resolved?.ok === true ? resolved.menu_price : item.presented_menu_price
  return {
    id: item.id,
    menuId: item.menu_id,
    name:
      eventMenu != null && resolved?.ok === true
        ? formatOrderMenuDisplayName(eventMenu.menu_name, resolved.selected_options)
        : item.menu_name,
    priceLines:
      eventMenu != null && resolved?.ok === true
        ? buildMenuPriceLines(eventMenu.menu_name, resolved.menu_price, resolved.selected_options)
        : [],
    count: item.count,
    unitPrice,
    totalPrice: unitPrice * item.count,
    discount: computeUnitDiscount(unitPrice, eventMenu?.item_type, payment) * item.count,
    isSoldOut: eventMenu?.is_sold_out === true,
  }
}

export type GuestCartEventTotals = {
  /** 割引を引いたあとの、メニューの合計 */
  subtotal: number
  /** システム利用料。かからないときは 0 */
  fee: number
  total: number
}

/**
 * イベント1件分の合計。ログイン後のカート画面と同じ計算にする。
 * 企業の補助は、ログインした人によって決まるので、登録前は計算しない（利用料も出さない）。
 */
export const summarizeGuestCartEvent = (
  lines: readonly GuestCartLine[],
  payment: GuestCartEventPayment | undefined,
): GuestCartEventTotals => {
  const subtotal = lines.reduce((sum, line) => sum + line.totalPrice - line.discount, 0)
  const fee =
    payment == null || payment.event_payment === 'enterprise_subsidy'
      ? 0
      : previewUserPaymentFee(payment.event_payment, subtotal, payment.community_bill_settings)
  return { subtotal, fee, total: subtotal + fee }
}

/** 注文に進むか、参加に進むか。ボタンとダイアログの文言を分ける */
export type GuestCartPurpose = 'order' | 'participation'

/** 「食事は持参する」だけのイベント。注文ではなく参加の申し込みになる */
export const isNoOrderParticipationOnly = (items: readonly Pick<GuestCartItem, 'menu_id'>[]): boolean =>
  items.length > 0 && items.every((item) => item.menu_id === NO_ORDER_PARTICIPATION_MENU_ID)
