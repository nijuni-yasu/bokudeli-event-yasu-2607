<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { FirebaseError } from 'firebase/app'
import { getCommunityPath, getEventPath, getProfile } from '@/router/utils'
import { BokudeliEvent, useEventStore, type EventStoreOptions } from '@shokujii/base/stores/event'
import { EventMemberOrder } from '@shokujii/common/schemas/EventMemberOrder.js'
import {
  buildMenuPriceLines,
  formatOrderMenuDisplayName,
  getOrderMenuGroupKey,
  type MenuPriceLine,
} from '@shokujii/common/utils/menuOption.js'
import { CartItem, useCurrentUserStore } from '@shokujii/base/stores/currentUser'
import { priceString } from '@shokujii/base/schemes/converter'
import { computeTotalPayment } from '@shokujii/common/utils/paymentCommunityBillOffAmount.js'
import { previewUserPaymentFee } from '@shokujii/common/utils/paymentUserFee.js'
import {
  computeMemberOrdersTotalPayment,
  getMemberOrderDiscountAmount,
  replayEnterpriseSubsidyAmountsForOrders,
  resolveEnterpriseSubsidySettingsForMonth,
} from '@shokujii/common/utils/paymentEnterpriseSubsidyAmount.js'
import type { EnterpriseSubsidySettingsType } from '@shokujii/common/schemas/EnterpriseSubsidySettings.js'
import { formatYearMonth } from '@shokujii/common/utils/datetime.js'
import {
  sortEventMemberOrdersForEnterpriseSubsidyReplay,
  sortOrderIdsForEnterpriseSubsidyReplay,
} from '@shokujii/common/utils/eventMemberOrderSort.js'
import { NO_ORDER_PARTICIPATION_MENU_ID } from '@shokujii/common/schemas/EventItemType.js'
import ConfirmDialog from '@shokujii/base/components/ConfirmDialog.vue'
import PaymentFeeNoteButton from '@shokujii/base/components/PaymentFeeNoteButton.vue'
import CartEventInfo from '@shokujii/base/components/cart/CartEventInfo.vue'
import CartOrderActions from '@shokujii/base/components/cart/CartOrderActions.vue'
import CartOrderMenuTable from '@shokujii/base/components/cart/CartOrderMenuTable.vue'
import CartOrderTotals from '@shokujii/base/components/cart/CartOrderTotals.vue'
import type { CartOrderMenuRow } from '@shokujii/base/types/cartOrderMenu.js'
import { useI18n } from 'vue-i18n'
import { createStripeCheckoutSession } from '@shokujii/base/apis/stripe'
import { fetchEventFormReference } from '@shokujii/base/stores/eventForm.js'
import {
  pfCartEnterpriseSubsidyBudgetLoader,
  fetchCartEnterpriseSubsidyBudget,
  type CartEnterpriseSubsidyBudget,
  type CartEnterpriseSubsidyBudgetLoader,
} from '@shokujii/base/composable/cartMonthlyUsage.js'
import type { ResolveFormAnswerPathFn, ResolveOrdersPathFn } from '@shokujii/base/types/profilePathResolvers.js'
import { reportClientError } from '@shokujii/base/utils/reportClientError.js'
import { reportFormFlowError } from '@shokujii/base/utils/reportFormFlowError.js'
import {
  loadMenuLimitRemainingMap,
  type MenuLimitRemainingInfo,
} from '@shokujii/base/composable/useMenuLimitRemaining.js'
import { getUserFacingFailedPreconditionMessage } from '@shokujii/common/utils/failedPreconditionMessage.js'
import {
  CART_BLOCK_MESSAGE_KEY,
  findCartOrderBlock,
  findProfileGap,
  PROFILE_GAP_MESSAGE_KEY,
  resolveCartEventStoreOptions,
  type CartOrderBlockReason,
} from '@shokujii/base/composable/cartOrderGate.js'

const props = withDefaults(
  defineProps<{
    /** 福利厚生: 開催月別確定 usage（enterprise 注入） */
    enterpriseSubsidyBudgetLoader?: CartEnterpriseSubsidyBudgetLoader
    /** 注文確定後の注文履歴 URL（各 app の cart shell から注入） */
    resolveOrdersPath: ResolveOrdersPathFn
    /** PF の事前アンケート回答画面。未指定またはエンプラではフォーム導線を出さない */
    resolveFormAnswerPath?: ResolveFormAnswerPathFn
    /** エンプラ等: SNS・ハッシュタグ行を非表示 */
    hideShareSns?: boolean
  }>(),
  {
    enterpriseSubsidyBudgetLoader: pfCartEnterpriseSubsidyBudgetLoader,
    hideShareSns: false,
    resolveFormAnswerPath: undefined,
  },
)

const { t: $t } = useI18n()
const router = useRouter()

const {
  user: currentUser,
  personalInformation: currentUserPersonalInformation,
  cart,
} = storeToRefs(useCurrentUserStore())

const userId = computed(() => currentUser.value?.id ?? '')

async function resolveEventStoreOptions(): Promise<EventStoreOptions> {
  return resolveCartEventStoreOptions()
}

type GroupedMenu = {
  group_key: string
  menu_id: string
  menu_name: string
  menu_price: number
  price_lines: MenuPriceLine[]
  count: number
  order_ids: string[]
  totalPrice: number
  totalDiscount: number
  totalPayment: number
  /** 1個分の割引。enterprise_subsidy では品目ごとに異なり得るため表示は totalDiscount/count を使用 */
  offAmountPerUnit: number
  selected_items?: { option_id: string; item_id: string }[]
}

const groupOrdersByMenu = (orders: EventMemberOrder[]): GroupedMenu[] => {
  const map = new Map<string, GroupedMenu>()
  for (const order of orders) {
    const discount = getMemberOrderDiscountAmount(order)
    const key = getOrderMenuGroupKey(order)
    const existing = map.get(key)
    if (existing) {
      existing.count++
      existing.order_ids.push(order.order_id)
      existing.totalPrice += order.menu_price
      existing.totalDiscount += discount
      existing.totalPayment += order.menu_price - discount
    } else {
      map.set(key, {
        group_key: key,
        menu_id: order.menu_id,
        menu_name: formatOrderMenuDisplayName(order.menu_name, order.selected_options),
        selected_items: order.selected_options?.map((item) => ({
          option_id: item.option_id,
          item_id: item.item_id,
        })),
        menu_price: order.menu_price,
        price_lines: buildMenuPriceLines(order.menu_name, order.menu_price, order.selected_options),
        count: 1,
        order_ids: [order.order_id],
        totalPrice: order.menu_price,
        totalDiscount: discount,
        totalPayment: order.menu_price - discount,
        offAmountPerUnit: discount,
      })
    }
  }
  return Array.from(map.values())
}

type EnrichedCartItem = CartItem & {
  groupedMenus: GroupedMenu[]
  totalMenuPrice: number
  totalDiscount: number
  totalPrice: number
  eventMonthLabel: string
  /** 開催月の確定済み利用額（budget ロード後） */
  eventMonthUsed: number | null
  eventMonthLimit: number | null
  /** 開催月の残り予算（確定済み利用を差し引いた値。この注文前） */
  eventMonthRemaining: number | null
  /** replay ベースの合計を表示している */
  subsidyTotalsFromReplay: boolean
}

const enterpriseSubsidyBudget = ref<CartEnterpriseSubsidyBudget | null>(null)

let subsidyBudgetLoadGeneration = 0

const reloadEnterpriseSubsidyBudget = async (): Promise<void> => {
  const uid = userId.value
  if (uid === '') {
    enterpriseSubsidyBudget.value = null
    return
  }
  const generation = ++subsidyBudgetLoadGeneration
  const normalized = await fetchCartEnterpriseSubsidyBudget(uid, props.enterpriseSubsidyBudgetLoader)
  if (generation !== subsidyBudgetLoadGeneration) {
    return
  }
  enterpriseSubsidyBudget.value = normalized
}

watch(
  userId,
  async (uid) => {
    if (uid === '') {
      subsidyBudgetLoadGeneration++
      enterpriseSubsidyBudget.value = null
      return
    }
    await reloadEnterpriseSubsidyBudget()
  },
  { immediate: true },
)

const computeEnterpriseSubsidyCartTotals = (
  event: BokudeliEvent,
  orders: EventMemberOrder[],
  budget: CartEnterpriseSubsidyBudget | null,
): Pick<
  EnrichedCartItem,
  | 'totalMenuPrice'
  | 'totalDiscount'
  | 'totalPrice'
  | 'eventMonthUsed'
  | 'eventMonthLimit'
  | 'eventMonthRemaining'
  | 'subsidyTotalsFromReplay'
> => {
  const totalMenuPrice = orders.reduce((sum, o) => sum + o.menu_price, 0)
  const replayOrders = sortEventMemberOrdersForEnterpriseSubsidyReplay(orders)
  const eventMonth = formatYearMonth(event.event_start_datetime)
  const monthlyUsageByMonth = budget?.monthlyUsage ?? null
  let settings: EnterpriseSubsidySettingsType | null
  try {
    settings =
      budget == null ? null : resolveEnterpriseSubsidySettingsForMonth(budget.subsidySettingsHistory, eventMonth)
  } catch {
    settings = null
  }
  if (settings == null || monthlyUsageByMonth == null) {
    const totalDiscount = orders.reduce((sum, o) => sum + getMemberOrderDiscountAmount(o), 0)
    return {
      totalMenuPrice,
      totalDiscount,
      totalPrice: computeMemberOrdersTotalPayment(orders),
      eventMonthUsed: null,
      eventMonthLimit: null,
      eventMonthRemaining: null,
      subsidyTotalsFromReplay: false,
    }
  }
  const monthlyUsed = monthlyUsageByMonth[eventMonth] ?? 0
  const monthlyLimit = settings.monthly_limit_per_user
  const replay = replayEnterpriseSubsidyAmountsForOrders('enterprise_subsidy', settings, replayOrders, monthlyUsed)
  return {
    totalMenuPrice,
    totalDiscount: replay.subsidyTotal,
    totalPrice: replay.totalPayment,
    eventMonthUsed: monthlyUsed,
    eventMonthLimit: monthlyLimit,
    eventMonthRemaining: Math.max(0, monthlyLimit - monthlyUsed),
    subsidyTotalsFromReplay: true,
  }
}

/** 主催者請求かつおごり設定ありのとき、カート注文テーブルに「おごり」列を出す */
const hasCartCommunityBill = (event: BokudeliEvent): boolean =>
  event.event_payment === 'community_bill' && event.community_bill_settings != null

/** 福利厚生割引イベントのカート表示 */
const hasCartEnterpriseSubsidy = (event: BokudeliEvent): boolean => event.event_payment === 'enterprise_subsidy'

/** community_bill + discount でかつ差額 Stripe 決済が必要かどうか */
const needsCommunityBillStripe = (event: BokudeliEvent, orders: EventMemberOrder[]): boolean => {
  if (event.event_payment !== 'community_bill') return false
  if (event.community_bill_settings?.type !== 'discount') return false
  return computeTotalPayment(orders) > 0
}

const getEventMonthLabel = (event: BokudeliEvent): string => {
  const month = formatYearMonth(event.event_start_datetime)
  const [, m] = month.split('-')
  return `${Number(m)}月`
}

/** カート内メニューの売切状態（event_id → menu_id → is_sold_out） */
const menuSoldOutByEvent = ref<Record<string, Record<string, boolean>>>({})

/** カート内メニューの限定食数残数（event_id → menu_id → info） */
const menuLimitRemainingByEvent = ref<Record<string, Record<string, MenuLimitRemainingInfo>>>({})

const menuLimitWatchStops: Array<() => void> = []

const clearMenuLimitWatches = (): void => {
  for (const stop of menuLimitWatchStops) {
    stop()
  }
  menuLimitWatchStops.length = 0
}

watch(
  cart,
  async (cartItems, _prevCartItems, onCleanup) => {
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    clearMenuLimitWatches()
    if (cartItems == null || cartItems.length === 0) {
      menuSoldOutByEvent.value = {}
      menuLimitRemainingByEvent.value = {}
      return
    }
    try {
      const eventStoreOptions = await resolveEventStoreOptions()
      if (cancelled) {
        return
      }
      const nextSoldOut: Record<string, Record<string, boolean>> = {}
      const nextLimit: Record<string, Record<string, MenuLimitRemainingInfo>> = {}
      await Promise.all(
        cartItems.map(async (cartItem) => {
          const eventId = cartItem.event.event_id
          const eventStore = useEventStore(eventId, eventStoreOptions)
          const eventMenus = await eventStore.getLoadedMenus()
          if (cancelled) {
            return
          }
          nextSoldOut[eventId] = Object.fromEntries(eventMenus.map((menu) => [menu.menu_id, menu.is_sold_out]))
          const limitMap = await loadMenuLimitRemainingMap(eventId, eventStoreOptions)
          if (cancelled) {
            return
          }
          nextLimit[eventId] = Object.fromEntries(limitMap ?? [])

          const refreshLimits = async (): Promise<void> => {
            if (cancelled) {
              return
            }
            try {
              const refreshedLimitMap = await loadMenuLimitRemainingMap(eventId, eventStoreOptions)
              if (cancelled) {
                return
              }
              if (refreshedLimitMap == null) {
                return
              }
              menuLimitRemainingByEvent.value = {
                ...menuLimitRemainingByEvent.value,
                [eventId]: Object.fromEntries(refreshedLimitMap),
              }
            } catch (error) {
              reportClientError(error, { componentInfo: 'cart.refreshMenuLimitRemaining', severity: 'warn' })
            }
          }
          menuLimitWatchStops.push(
            watch(
              () => eventStore.confirmedOrders,
              () => {
                void refreshLimits()
              },
            ),
          )
        }),
      )
      if (cancelled) {
        return
      }
      menuSoldOutByEvent.value = nextSoldOut
      menuLimitRemainingByEvent.value = nextLimit
    } catch (error) {
      if (cancelled) {
        return
      }
      reportClientError(error, { componentInfo: 'cart.loadMenuSoldOutAndLimit', severity: 'warn' })
    }
  },
  { immediate: true, deep: true },
)

onUnmounted(() => {
  clearMenuLimitWatches()
})

const isMenuSoldOutInCart = (eventId: string, menuId: string): boolean =>
  menuSoldOutByEvent.value[eventId]?.[menuId] === true

const getMenuLimitRemainingInCart = (eventId: string, menuId: string): MenuLimitRemainingInfo | undefined =>
  menuLimitRemainingByEvent.value[eventId]?.[menuId]

const countSameMenuInCart = (groups: readonly GroupedMenu[], menuId: string): number =>
  groups.reduce((sum, group) => (group.menu_id === menuId ? sum + group.count : sum), 0)

const canIncrementMenuCount = (eventId: string, menu: GroupedMenu, groups: readonly GroupedMenu[]): boolean => {
  const info = getMenuLimitRemainingInCart(eventId, menu.menu_id)
  if (info == null) {
    return true
  }
  return info.ordered + countSameMenuInCart(groups, menu.menu_id) < info.limit
}

const getOrderErrorMessage = (error: unknown): string | null => {
  if (error instanceof FirebaseError && error.code === 'functions/failed-precondition') {
    return getUserFacingFailedPreconditionMessage(error.message)
  }
  if (error instanceof Error) {
    return getUserFacingFailedPreconditionMessage(error.message)
  }
  return null
}

const enrichedCart = computed<EnrichedCartItem[] | null>(() => {
  if (cart.value == null) return null
  const budget = enterpriseSubsidyBudget.value
  return cart.value.map((cartItem) => {
    const subsidyTotals =
      cartItem.event.event_payment === 'enterprise_subsidy'
        ? computeEnterpriseSubsidyCartTotals(cartItem.event, cartItem.orders, budget)
        : {
            totalMenuPrice: cartItem.orders.reduce((sum, o) => sum + o.menu_price, 0),
            totalDiscount: cartItem.orders.reduce((sum, o) => sum + getMemberOrderDiscountAmount(o), 0),
            totalPrice: computeMemberOrdersTotalPayment(cartItem.orders),
            eventMonthUsed: null,
            eventMonthLimit: null,
            eventMonthRemaining: null,
            subsidyTotalsFromReplay: false,
          }
    return {
      ...cartItem,
      groupedMenus: groupOrdersByMenu(cartItem.orders),
      ...subsidyTotals,
      eventMonthLabel: getEventMonthLabel(cartItem.event),
    }
  })
})

const findEnrichedCartItem = (cartItem: CartItem): EnrichedCartItem | undefined =>
  enrichedCart.value?.find((item) => item.event.event_id === cartItem.event.event_id)

const isNoOrderParticipationOnly = (orders: EventMemberOrder[]): boolean =>
  orders.length > 0 && orders.every((o) => o.menu_id === NO_ORDER_PARTICIPATION_MENU_ID)

type FormPresence = 'loading' | 'yes' | 'no' | 'error'
const formPresenceByKey = ref<Record<string, FormPresence>>({})

const formPresenceKey = (communityId: string, eventId: string): string => `${communityId}\u0000${eventId}`

const isPfEvent = (event: BokudeliEvent): boolean => event.enterprise_id == null || event.enterprise_id === ''

const loadFormPresence = async (event: BokudeliEvent, force = false) => {
  const key = formPresenceKey(event.community_id, event.event_id)
  if (!isPfEvent(event) || props.resolveFormAnswerPath == null) {
    formPresenceByKey.value = { ...formPresenceByKey.value, [key]: 'no' }
    return
  }
  if (!force && (formPresenceByKey.value[key] === 'yes' || formPresenceByKey.value[key] === 'no')) {
    return
  }
  formPresenceByKey.value = { ...formPresenceByKey.value, [key]: 'loading' }
  try {
    // Functions を経由せず、フォーム設定と設問を直接読む（#2492）
    const reference = await fetchEventFormReference(event.community_id, event.event_id)
    formPresenceByKey.value = {
      ...formPresenceByKey.value,
      [key]: reference != null ? 'yes' : 'no',
    }
  } catch (error) {
    reportFormFlowError(error, { component: 'cart', stage: 'form_presence', target: event })
    formPresenceByKey.value = { ...formPresenceByKey.value, [key]: 'error' }
  }
}

watch(
  () =>
    enrichedCart.value?.map((item) => formPresenceKey(item.event.community_id, item.event.event_id)).join(',') ?? '',
  () => {
    for (const item of enrichedCart.value ?? []) {
      void loadFormPresence(item.event)
    }
  },
  { immediate: true },
)

const formPresenceOf = (event: BokudeliEvent): FormPresence =>
  formPresenceByKey.value[formPresenceKey(event.community_id, event.event_id)] ?? 'loading'

const primaryCartButtonLabel = (item: EnrichedCartItem): string => {
  if (formPresenceOf(item.event) === 'yes') {
    return $t('cart.answer_pre_event_form')
  }
  if (isNoOrderParticipationOnly(item.orders)) {
    return $t('cart.confirm_no_order_participation_button')
  }
  return needsStripeCheckoutForItem(item) ? $t('cart.proceed_to_payment') : $t('cart.order_and_attend_event')
}

const onPrimaryCartButton = async (item: EnrichedCartItem) => {
  const presence = formPresenceOf(item.event)
  if (presence === 'loading') {
    return
  }
  // 一時的な取得失敗も、次の注文操作で1回だけ再取得する。
  if (presence === 'no' || presence === 'error') {
    await loadFormPresence(item.event, true)
  }
  const latestPresence = formPresenceOf(item.event)
  if (latestPresence === 'loading') {
    return
  }
  if (latestPresence === 'error') {
    alertBody.value = $t('cart.form_presence_failed')
    return
  }
  if (latestPresence === 'yes') {
    const path = props.resolveFormAnswerPath
    if (path == null) {
      alertBody.value = $t('cart.form_presence_failed')
      return
    }
    try {
      if (!(await ensureCartOrderAllowed(item))) {
        return
      }
    } catch (error) {
      console.error('Failed to check cart before form:', error)
      reportFormFlowError(error, { component: 'cart', stage: 'cart_gate', target: item.event })
      alertBody.value = $t('cart.order_failed')
      return
    }
    await router.push(path({ communityAccount: item.event.community_account, eventId: item.event.event_id }))
    return
  }
  await showConfirm(item)
}

const needsStripeCheckoutForItem = (item: EnrichedCartItem): boolean => {
  const { event, orders } = item
  if (isNoOrderParticipationOnly(orders)) return false
  if (event.event_payment === 'user_advance') return item.totalPrice > 0
  if (needsCommunityBillStripe(event, orders)) return true
  if (event.event_payment === 'enterprise_subsidy') return item.totalPrice > 0
  return false
}

const userPaymentFeeForItem = (item: EnrichedCartItem): number =>
  previewUserPaymentFee(item.event.event_payment, item.totalPrice, item.event.community_bill_settings)

const checkoutTotalForItem = (item: EnrichedCartItem): number => item.totalPrice + userPaymentFeeForItem(item)

const showDisableAlert = (reason: CartOrderBlockReason) => {
  alertBody.value = $t(CART_BLOCK_MESSAGE_KEY[reason])
}

const ensureCartOrderAllowed = async (cartItem: CartItem): Promise<boolean> => {
  const gap = findProfileGap(currentUser.value, currentUserPersonalInformation.value)
  if (gap != null) {
    targetUserParameter.value = $t(PROFILE_GAP_MESSAGE_KEY[gap])
    openUserParameterConfirm.value = true
    return false
  }
  const block = await findCartOrderBlock(cartItem)
  if (block != null) {
    showDisableAlert(block)
    return false
  }
  return true
}
const isOpenAlert = ref(false)
const alertMessage = ref('')

const alertBody = computed({
  get() {
    return alertMessage.value
  },
  set(val) {
    alertMessage.value = val
    isOpenAlert.value = true
  },
})

const openConfirmOrder = ref(false)
const confirmDialogMessage = ref('')
const selectedCartItem = ref<CartItem | undefined>()
const isOrderProcessing = ref<boolean>(false)
const menuUpdatingStates = ref<Record<string, boolean>>({})
const isDeleteProcessing = ref<boolean>(false)

const startOrderProcess = async () => {
  isOrderProcessing.value = true
  try {
    const cartItem = selectedCartItem.value
    if (cartItem === undefined) return

    const enriched = findEnrichedCartItem(cartItem)
    if (enriched === undefined) return

    const { event, orders } = cartItem
    const orderIds = sortOrderIdsForEnterpriseSubsidyReplay(orders)
    const communityId = event.community_id
    const eventId = event.event_id

    if (needsStripeCheckoutForItem(enriched)) {
      try {
        const response = await createStripeCheckoutSession({
          community_id: communityId,
          event_id: eventId,
          order_ids: orderIds,
          isPosted: false,
          origin: window.location.origin,
        })
        if (response.data.subsidy_recalculated) {
          await reloadEnterpriseSubsidyBudget()
          alertBody.value = $t('cart.subsidy_recalculated')
          return
        }
        window.location.href = response.data.url ?? getEventPath(event.community_account, eventId)
      } catch (error) {
        const message = getOrderErrorMessage(error)
        alertBody.value = message ?? $t('cart.payment_failed')
      }
    } else {
      try {
        const eventStoreOptions = await resolveEventStoreOptions()
        const eventStore = useEventStore(eventId, eventStoreOptions)
        const confirmResult = await eventStore.confirmOrder({
          community_id: communityId,
          event_id: eventId,
          order_ids: orderIds,
        })
        if (confirmResult.subsidy_recalculated) {
          await reloadEnterpriseSubsidyBudget()
          alertBody.value = $t('cart.subsidy_recalculated')
          return
        }
      } catch (error) {
        const message = getOrderErrorMessage(error)
        alertBody.value = message ?? $t('cart.order_failed')
        return
      }
      try {
        await router.push(props.resolveOrdersPath({ eventId, communityAccount: event.community_account }))
      } catch (error) {
        console.error('Failed to navigate after order:', error)
      }
    }
  } finally {
    isOrderProcessing.value = false
  }
}

const paymentMessageForItem = (item: EnrichedCartItem) => {
  const { event, orders, totalPrice } = item
  if (isNoOrderParticipationOnly(orders)) return $t('cart.confirm_no_order_participation')
  if (event.event_payment === 'user_advance') {
    return totalPrice > 0 ? $t('cart.confirm_order_credit_card') : $t('cart.confirm_order_zero_payment')
  }
  if (event.event_payment === 'user_on_day') return $t('cart.confirm_order_participant_on_day')
  if (event.event_payment === 'enterprise_subsidy') {
    if (totalPrice > 0) {
      return $t('cart.confirm_order_enterprise_subsidy_checkout')
    }
    return $t('cart.confirm_order_enterprise_subsidy_zero')
  }
  if (event.event_payment === 'community_bill') {
    if (needsCommunityBillStripe(event, orders)) return $t('cart.confirm_order_community_bill_checkout')
    return $t('cart.confirm_order_community_bill')
  }
  return $t('cart.confirm_order')
}

const openUserParameterConfirm = ref(false)
const targetUserParameter = ref('')
const showConfirm = async (cartItem: CartItem) => {
  try {
    if (!(await ensureCartOrderAllowed(cartItem))) {
      return
    }
  } catch (error) {
    console.error('Failed to check cart before order:', error)
    alertBody.value = $t('cart.order_failed')
    return
  }

  selectedCartItem.value = cartItem
  const enriched = findEnrichedCartItem(cartItem)
  if (enriched === undefined) {
    return
  }
  if (needsStripeCheckoutForItem(enriched)) {
    await startOrderProcess()
    return
  }
  confirmDialogMessage.value = paymentMessageForItem(enriched)
  openConfirmOrder.value = true
}

const openDeleteConfirm = ref(false)
const selectedDeleteOrderId = ref<string | undefined>()
const selectedDeleteEvent = ref<BokudeliEvent | undefined>()

const startDeleteProcess = async () => {
  const event = selectedDeleteEvent.value
  const orderId = selectedDeleteOrderId.value
  if (event === undefined || orderId === undefined) return

  isDeleteProcessing.value = true
  try {
    const eventStoreOptions = await resolveEventStoreOptions()
    const eventStore = useEventStore(event.event_id, eventStoreOptions)
    await eventStore.removeFromCart({
      community_id: event.community_id,
      event_id: event.event_id,
      order_id: orderId,
    })
    alertBody.value = $t('cart.removed_from_cart')
  } catch (error) {
    console.error('Failed to remove from cart:', error)
    alertBody.value = $t('cart.delete_failed')
  } finally {
    isDeleteProcessing.value = false
    openDeleteConfirm.value = false
  }
}

const showDeleteConfirm = (event: BokudeliEvent, orderId: string) => {
  selectedDeleteEvent.value = event
  selectedDeleteOrderId.value = orderId
  openDeleteConfirm.value = true
}

const incrementLockKey = (eventId: string, menuId: string) => `add_${eventId}_${menuId}`

const incrementMenuCount = async (event: BokudeliEvent, menu: GroupedMenu) => {
  const menuKey = incrementLockKey(event.event_id, menu.menu_id)
  if (menuUpdatingStates.value[menuKey]) return
  menuUpdatingStates.value[menuKey] = true
  try {
    const eventStoreOptions = await resolveEventStoreOptions()
    const eventStore = useEventStore(event.event_id, eventStoreOptions)
    await eventStore.addToCart({
      community_id: event.community_id,
      event_id: event.event_id,
      menus: [
        {
          menu_id: menu.menu_id,
          count: 1,
          selected_items: menu.selected_items,
          presented_menu_price: menu.menu_price,
        },
      ],
    })
  } catch (error) {
    const message = getOrderErrorMessage(error)
    alertBody.value = message ?? $t('cart.update_failed')
  } finally {
    menuUpdatingStates.value[menuKey] = false
  }
}

const decrementMenuCount = async (event: BokudeliEvent, menu: GroupedMenu) => {
  if (menu.count <= 1) return
  const menuKey = `remove_${menu.group_key}`
  if (menuUpdatingStates.value[menuKey]) return
  menuUpdatingStates.value[menuKey] = true
  try {
    const lastOrderId = menu.order_ids[menu.order_ids.length - 1]
    const eventStoreOptions = await resolveEventStoreOptions()
    const eventStore = useEventStore(event.event_id, eventStoreOptions)
    await eventStore.removeFromCart({
      community_id: event.community_id,
      event_id: event.event_id,
      order_id: lastOrderId,
    })
  } catch (error) {
    console.error('Failed to remove from cart:', error)
    alertBody.value = $t('cart.update_failed')
  } finally {
    menuUpdatingStates.value[menuKey] = false
  }
}

const isMenuUpdating = (eventId: string, menu: GroupedMenu) => {
  return (
    (menuUpdatingStates.value[incrementLockKey(eventId, menu.menu_id)] ||
      menuUpdatingStates.value[`remove_${menu.group_key}`]) ??
    false
  )
}

const toCartOrderMenuRows = (item: EnrichedCartItem): CartOrderMenuRow[] =>
  item.groupedMenus.map((menu) => ({
    key: menu.group_key,
    name: menu.menu_name,
    priceLines: menu.price_lines,
    count: menu.count,
    menuPrice: menu.menu_price,
    totalDiscount: menu.totalDiscount,
    isNoOrderParticipation: menu.menu_id === NO_ORDER_PARTICIPATION_MENU_ID,
    removable: menu.order_ids[0] != null,
    isSoldOut: isMenuSoldOutInCart(item.event.event_id, menu.menu_id),
    limitRemaining: getMenuLimitRemainingInCart(item.event.event_id, menu.menu_id)?.remaining ?? null,
    canIncrement: canIncrementMenuCount(item.event.event_id, menu, item.groupedMenus),
    isUpdating: isMenuUpdating(item.event.event_id, menu),
  }))

const findGroupedMenu = (item: EnrichedCartItem, key: string): GroupedMenu | undefined =>
  item.groupedMenus.find((menu) => menu.group_key === key)

const onRemoveMenu = (item: EnrichedCartItem, key: string): void => {
  const orderId = findGroupedMenu(item, key)?.order_ids[0]
  if (orderId != null) {
    showDeleteConfirm(item.event, orderId)
  }
}

const onDecrementMenu = (item: EnrichedCartItem, key: string): void => {
  const menu = findGroupedMenu(item, key)
  if (menu != null) {
    void decrementMenuCount(item.event, menu)
  }
}

const onIncrementMenu = (item: EnrichedCartItem, key: string): void => {
  const menu = findGroupedMenu(item, key)
  if (menu != null) {
    void incrementMenuCount(item.event, menu)
  }
}
</script>

<template>
  <v-row v-if="enrichedCart != null && enrichedCart.length !== 0" justify="center">
    <v-col cols="12" md="8" sm="8" class="pa-0 mt-5">
      <div class="text-center text-h3 my-3">{{ $t('cart.title') }}</div>
      <div class="text-center my-3">{{ $t('cart.subtitle') }}</div>
    </v-col>
    <v-col v-for="cartItem in enrichedCart" :key="cartItem.event.event_id" cols="12" md="8" sm="8">
      <v-card class="pa-0 pa-md-10 ma-0 ma-md-5">
        <CartEventInfo
          :event="cartItem.event"
          :community-path="getCommunityPath(cartItem.event.community_account)"
          :event-path="getEventPath(cartItem.event.community_account, cartItem.event.event_id)"
          :hide-share-sns="hideShareSns"
        />
        <CartOrderMenuTable
          :rows="toCartOrderMenuRows(cartItem)"
          :show-off-amount="hasCartCommunityBill(cartItem.event)"
          :is-deleting="isDeleteProcessing"
          @remove="(key) => onRemoveMenu(cartItem, key)"
          @decrement="(key) => onDecrementMenu(cartItem, key)"
          @increment="(key) => onIncrementMenu(cartItem, key)"
        />
        <v-row
          v-if="hasCartEnterpriseSubsidy(cartItem.event) && !isNoOrderParticipationOnly(cartItem.orders)"
          class="text-center align-center"
        >
          <v-col cols="12" class="px-8 pb-2">
            <v-sheet rounded="lg" class="pa-4 cart-enterprise-subsidy-summary" border>
              <div
                v-if="cartItem.eventMonthLimit != null && cartItem.eventMonthRemaining != null"
                class="text-body-2 text-medium-emphasis mb-3 cart-enterprise-subsidy-month-budget"
              >
                <div class="font-weight-medium mb-1">
                  {{ $t('cart.event_month_subsidy_heading', [cartItem.eventMonthLabel]) }}
                </div>
                <div>
                  {{
                    $t('cart.event_month_subsidy_remaining_limit', [
                      priceString(cartItem.eventMonthRemaining),
                      priceString(cartItem.eventMonthLimit),
                    ])
                  }}
                </div>
              </div>
              <div class="d-flex justify-space-between text-body-2 text-medium-emphasis mb-2">
                <span>{{ $t('cart.order_total') }}</span>
                <span class="cart-subsidy-amount">¥{{ priceString(cartItem.totalMenuPrice) }}</span>
              </div>
              <div
                v-if="cartItem.totalDiscount > 0"
                class="d-flex justify-space-between text-body-2 text-discount mb-2"
              >
                <span>{{ $t('cart.company_subsidy_total') }}</span>
                <span class="cart-subsidy-amount">-¥{{ priceString(cartItem.totalDiscount) }}</span>
              </div>
              <v-divider class="my-3" />
              <div class="d-flex justify-space-between align-end">
                <span class="text-body-1 font-weight-medium">{{ $t('cart.your_payment') }}</span>
                <span class="text-h5 text-md-h4 font-weight-bold cart-subsidy-amount">
                  ¥{{ priceString(cartItem.totalPrice) }}
                </span>
              </div>
              <template v-if="userPaymentFeeForItem(cartItem) > 0">
                <div class="d-flex justify-space-between text-body-2 text-medium-emphasis mt-2">
                  <span class="d-inline-flex align-center ga-1">
                    {{ $t('cart.payment_fee') }}
                    <PaymentFeeNoteButton :note="$t('cart.payment_fee_note')" />
                  </span>
                  <span class="cart-subsidy-amount">¥{{ priceString(userPaymentFeeForItem(cartItem)) }}</span>
                </div>
                <div class="d-flex justify-space-between align-end mt-2">
                  <span class="text-body-1 font-weight-medium">{{ $t('cart.grand_total') }}</span>
                  <span class="text-h5 text-md-h4 font-weight-bold cart-subsidy-amount">
                    ¥{{ priceString(checkoutTotalForItem(cartItem)) }}
                  </span>
                </div>
              </template>
              <div v-if="cartItem.totalPrice === 0" class="mt-3">
                <v-alert variant="tonal" color="success" density="compact" class="mb-0 cart-subsidy-summary-alert">
                  {{ $t('cart.enterprise_subsidy_zero_payment') }}
                </v-alert>
              </div>
              <div v-else-if="cartItem.totalDiscount > 0 && cartItem.totalPrice > 0" class="mt-3">
                <v-alert variant="tonal" color="discount" density="compact" class="mb-0 cart-subsidy-summary-alert">
                  {{ $t('cart.enterprise_subsidy_month', [cartItem.eventMonthLabel]) }}
                </v-alert>
              </div>
              <div
                v-if="
                  cartItem.totalDiscount > 0 && cartItem.totalMenuPrice > cartItem.totalDiscount + cartItem.totalPrice
                "
                class="mt-2"
              >
                <v-alert variant="tonal" color="warning" density="compact" class="mb-0 cart-subsidy-summary-alert">
                  {{ $t('cart.enterprise_subsidy_partial', [cartItem.eventMonthLabel]) }}
                </v-alert>
              </div>
              <div v-if="cartItem.totalDiscount === 0 && cartItem.totalMenuPrice > 0" class="mt-2">
                <v-alert variant="tonal" color="warning" density="compact" class="mb-0 cart-subsidy-summary-alert">
                  {{ $t('cart.enterprise_subsidy_exceeded', [cartItem.eventMonthLabel]) }}
                </v-alert>
              </div>
            </v-sheet>
          </v-col>
        </v-row>
        <CartOrderTotals v-else :subtotal="cartItem.totalPrice" :fee="userPaymentFeeForItem(cartItem)" />

        <CartOrderActions
          :label="primaryCartButtonLabel(cartItem)"
          :loading="isOrderProcessing || formPresenceOf(cartItem.event) === 'loading'"
          @proceed="onPrimaryCartButton(cartItem)"
          @add-menu="router.push(getEventPath(cartItem.event.community_account, cartItem.event.event_id))"
        />
      </v-card>
    </v-col>
  </v-row>
  <v-row justify="center" v-else-if="enrichedCart != null && !isOrderProcessing">
    <v-col cols="auto" class="my-5" style="font-size: 18px"> {{ $t('cart.no_items_in_cart') }}</v-col>
  </v-row>
  <v-row v-else justify="center">
    <v-col cols="auto">
      <v-progress-circular indeterminate color="primary"></v-progress-circular>
    </v-col>
  </v-row>

  <ConfirmDialog
    v-model="openConfirmOrder"
    :is-confirm="true"
    :ok-click="startOrderProcess"
    :ok-loading-state="isOrderProcessing"
  >
    {{ confirmDialogMessage }}
  </ConfirmDialog>
  <ConfirmDialog
    v-model="openDeleteConfirm"
    :is-confirm="true"
    :ok-click="startDeleteProcess"
    :ok-loading-state="isDeleteProcessing"
  >
    {{ $t('cart.remove_from_cart') }}
  </ConfirmDialog>
  <ConfirmDialog v-model="isOpenAlert" :is-confirm="false">{{ alertMessage }}</ConfirmDialog>
  <ConfirmDialog
    v-model="openUserParameterConfirm"
    :is-confirm="true"
    :ok-click="() => router.push(getProfile(false))"
    :ok-text="$t('cart.go_to_setting')"
  >
    {{ targetUserParameter }}
  </ConfirmDialog>
</template>
<style scoped>
.cart-subsidy-amount {
  font-variant-numeric: tabular-nums;
}

.cart-enterprise-subsidy-summary {
  text-align: left;
}

/* Materio が .v-alert__content に font-size を直指定するため text-body-2 が効かない。本文相当に揃える */
.cart-subsidy-summary-alert :deep(.v-alert__content) {
  font-size: 0.875rem;
  line-height: 1.375rem;
}

@media (max-width: 959px) {
  .cart-subsidy-summary-alert :deep(.v-alert__content) {
    font-size: 0.75rem;
    line-height: 1.25rem;
  }
}
</style>
