<script setup lang="ts">
import { NO_ORDER_PARTICIPATION_MENU_ID } from '@shokujii/common/schemas/EventItemType.js'
import { isWithinOrderDeadline } from '@shokujii/common/utils/orderDeadline.js'
import CartEventInfo from '@shokujii/base/components/cart/CartEventInfo.vue'
import CartOrderActions from '@shokujii/base/components/cart/CartOrderActions.vue'
import CartOrderMenuTable from '@shokujii/base/components/cart/CartOrderMenuTable.vue'
import CartOrderTotals from '@shokujii/base/components/cart/CartOrderTotals.vue'
import ConfirmDialog from '@shokujii/base/components/ConfirmDialog.vue'
import { useEventStore } from '@shokujii/base/stores/event.js'
import type { CartOrderMenuRow } from '@shokujii/base/types/cartOrderMenu.js'
import { getCommunityPath, getEventPath } from '@/router/utils'
import {
  buildGuestCartLine,
  isNoOrderParticipationOnly,
  summarizeGuestCartEvent,
  type GuestCartItem,
  type GuestCartPurpose,
} from '@/utils/guestCart'

/**
 * 登録前のカート画面の、イベント1件分（#1716）。
 * 見た目はログイン後のカート画面と同じ部品で出し、ボタンの文言だけを変える（#2589）。
 */
const props = defineProps<{
  eventId: string
  items: GuestCartItem[]
}>()

const emit = defineEmits<{
  remove: [itemId: string]
  'change-count': [itemId: string, count: number]
  /** 注文期限を過ぎた、中止された、または見つからないイベント。注文できないので控えから消してもらう */
  unavailable: []
  /** 注文（または参加）に進むボタンを押した。ログインのダイアログを開いてもらう */
  proceed: [purpose: GuestCartPurpose]
}>()

const { t: $t } = useI18n()
const router = useRouter()
const eventStore = useEventStore(props.eventId)

// イベントページから来たとき、そのページが閉じる際に購読を止めるため張り直す
onMounted(() => {
  eventStore.ensureSubscribed()
})

const isUnavailable = computed(() => {
  const event = eventStore.event
  if (event == null) {
    return eventStore.exists === false
  }
  return event.isCanceled() || !isWithinOrderDeadline(event.event_deadline_datetime)
})

watch(
  isUnavailable,
  (unavailable) => {
    if (unavailable) {
      emit('unavailable')
    }
  },
  { immediate: true },
)

const lines = computed(() =>
  props.items.map((item) =>
    buildGuestCartLine(
      item,
      eventStore.menus?.find((menu) => menu.menu_id === item.menu_id),
      eventStore.event ?? undefined,
    ),
  ),
)

const rows = computed<CartOrderMenuRow[]>(() =>
  lines.value.map((line) => ({
    key: line.id,
    name: line.name,
    priceLines: line.priceLines,
    count: line.count,
    menuPrice: line.unitPrice,
    totalDiscount: line.discount,
    isNoOrderParticipation: line.menuId === NO_ORDER_PARTICIPATION_MENU_ID,
    removable: true,
    isSoldOut: line.isSoldOut,
    // 数量の上限は、ログイン後にカートへ入れるときにサーバーが確かめる
    limitRemaining: null,
    canIncrement: !line.isSoldOut,
    isUpdating: false,
  })),
)

const showOffAmount = computed(
  () => eventStore.event?.event_payment === 'community_bill' && eventStore.event.community_bill_settings != null,
)

// ログイン後のカート画面と同じ計算で出す（おごり、システム利用料、合計）
const totals = computed(() => summarizeGuestCartEvent(lines.value, eventStore.event ?? undefined))

const purpose = computed<GuestCartPurpose>(() => (isNoOrderParticipationOnly(props.items) ? 'participation' : 'order'))

const changeCount = (itemId: string, diff: number): void => {
  const line = lines.value.find((target) => target.id === itemId)
  if (line != null) {
    emit('change-count', itemId, line.count + diff)
  }
}

const removingItemId = ref<string | null>(null)
const isRemoveConfirmOpen = computed({
  get: () => removingItemId.value != null,
  set: (open) => {
    if (!open) {
      removingItemId.value = null
    }
  },
})

const confirmRemove = (): void => {
  if (removingItemId.value != null) {
    emit('remove', removingItemId.value)
  }
}
</script>

<template>
  <v-card v-if="!isUnavailable" class="pa-0 pa-md-10 ma-0 ma-md-5">
    <div v-if="eventStore.event == null" class="d-flex justify-center py-8">
      <v-progress-circular indeterminate color="primary" />
    </div>
    <template v-else>
      <CartEventInfo
        :event="eventStore.event"
        :community-path="getCommunityPath(eventStore.event.community_account)"
        :event-path="getEventPath(eventStore.event.community_account, eventStore.event.event_id)"
      />
      <CartOrderMenuTable
        :rows="rows"
        :show-off-amount="showOffAmount"
        :is-deleting="false"
        @remove="(itemId) => (removingItemId = itemId)"
        @decrement="(itemId) => changeCount(itemId, -1)"
        @increment="(itemId) => changeCount(itemId, 1)"
      />
      <CartOrderTotals :subtotal="totals.subtotal" :fee="totals.fee" />
      <CartOrderActions
        :label="purpose === 'participation' ? $t('guest_cart.proceed_participation') : $t('guest_cart.proceed_order')"
        :loading="false"
        @proceed="emit('proceed', purpose)"
        @add-menu="router.push(getEventPath(eventStore.event.community_account, eventStore.event.event_id))"
      />
    </template>
    <ConfirmDialog v-model="isRemoveConfirmOpen" :is-confirm="true" :ok-click="confirmRemove">
      {{ $t('cart.remove_from_cart') }}
    </ConfirmDialog>
  </v-card>
</template>
