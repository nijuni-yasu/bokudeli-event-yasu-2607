<script setup lang="ts">
import { mdiTrashCan } from '@mdi/js'
import PaymentFeeNoteButton from '@shokujii/base/components/PaymentFeeNoteButton.vue'
import { priceString } from '@shokujii/base/schemes/converter'
import { useEventStore } from '@shokujii/base/stores/event.js'
import { convertStoragePathToURL } from '@shokujii/base/utils/storage.js'
import { convertToDatetimeWeekdayShort, convertToTimeString } from '@shokujii/common/utils/datetime.js'
import { isWithinOrderDeadline } from '@shokujii/common/utils/orderDeadline.js'
import { getEventCoverStoragePath } from '@shokujii/common/utils/storagePaths.js'
import { getEventPath } from '@/router/utils'
import {
  buildGuestCartLine,
  isNoOrderParticipationOnly,
  summarizeGuestCartEvent,
  type GuestCartItem,
  type GuestCartPurpose,
} from '@/utils/guestCart'

/** 登録前のカート画面の、イベント1件分（#1716） */
const props = defineProps<{
  eventId: string
  items: GuestCartItem[]
}>()

const emit = defineEmits<{
  remove: [itemId: string]
  /** 注文期限を過ぎた、中止された、または見つからないイベント。注文できないので控えから消してもらう */
  unavailable: []
  /** 注文（または参加）に進むボタンを押した。ログインのダイアログを開いてもらう */
  proceed: [purpose: GuestCartPurpose]
}>()

const { t: $t } = useI18n()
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

// ログイン後のカート画面と同じ項目と計算で出す（おごり、システム利用料、合計）
const totals = computed(() => summarizeGuestCartEvent(lines.value, eventStore.event ?? undefined))

const purpose = computed<GuestCartPurpose>(() => (isNoOrderParticipationOnly(props.items) ? 'participation' : 'order'))
</script>

<template>
  <v-card v-if="!isUnavailable" class="pa-4 pa-sm-8">
    <div v-if="eventStore.event == null" class="d-flex justify-center py-8">
      <v-progress-circular indeterminate color="primary" />
    </div>
    <template v-else>
      <v-img
        class="rounded mb-4"
        cover
        aspect-ratio="1.91"
        :src="
          convertStoragePathToURL(getEventCoverStoragePath(eventStore.event.community_id, eventStore.event.event_id))
        "
      />
      <router-link
        :to="getEventPath(eventStore.event.community_account, eventStore.event.event_id)"
        class="text-h5 font-weight-bold text-decoration-none"
      >
        {{ eventStore.event.event_name }}
      </router-link>
      <dl class="guest-cart-event-info text-body-2 mt-2 mb-4">
        <dt>{{ $t('event_details.date') }}</dt>
        <dd>
          {{ convertToDatetimeWeekdayShort(eventStore.event.event_start_datetime) }}
          〜
          {{ convertToTimeString(eventStore.event.event_end_datetime) }}
        </dd>
        <dt>{{ $t('event_details.deadline') }}</dt>
        <dd>{{ convertToDatetimeWeekdayShort(eventStore.event.event_deadline_datetime) }}</dd>
      </dl>
    </template>
    <v-divider />
    <ul class="guest-cart-lines">
      <li v-for="line in lines" :key="line.id" class="guest-cart-line py-3">
        <div class="guest-cart-line__menu">
          <div class="text-body-1">{{ line.name }}</div>
          <div class="text-body-2 text-medium-emphasis">¥{{ priceString(line.unitPrice) }} × {{ line.count }}</div>
          <div v-if="line.discount > 0" class="text-body-2 text-medium-emphasis">
            {{ $t('cart.off_amount') }} -¥{{ priceString(line.discount) }}
          </div>
        </div>
        <div class="text-body-1 text-no-wrap">¥{{ priceString(line.totalPrice) }}</div>
        <v-btn
          :icon="mdiTrashCan"
          variant="text"
          size="small"
          :aria-label="$t('guest_cart.remove_line', { menu: line.name })"
          @click="emit('remove', line.id)"
        />
      </li>
    </ul>
    <v-divider />
    <dl v-if="eventStore.event != null" class="guest-cart-totals mt-4">
      <template v-if="totals.fee > 0">
        <dt>{{ $t('cart.subtotal') }}</dt>
        <dd>¥{{ priceString(totals.subtotal) }}</dd>
        <dt class="d-inline-flex align-center justify-end ga-1">
          {{ $t('cart.payment_fee') }}
          <PaymentFeeNoteButton :note="$t('cart.payment_fee_note')" />
        </dt>
        <dd>¥{{ priceString(totals.fee) }}</dd>
        <dt class="guest-cart-totals__total">{{ $t('cart.grand_total') }}</dt>
        <dd class="guest-cart-totals__total text-h4 font-weight-bold">¥{{ priceString(totals.total) }}</dd>
      </template>
      <template v-else>
        <dt class="guest-cart-totals__total">{{ $t('cart.total') }}</dt>
        <dd class="guest-cart-totals__total text-h4 font-weight-bold">¥{{ priceString(totals.total) }}</dd>
      </template>
    </dl>
    <v-btn
      class="mt-6"
      color="primary"
      size="large"
      block
      :disabled="eventStore.event == null"
      @click="emit('proceed', purpose)"
    >
      {{ purpose === 'participation' ? $t('guest_cart.proceed_participation') : $t('guest_cart.proceed_order') }}
    </v-btn>
  </v-card>
</template>

<style scoped lang="scss">
.guest-cart-event-info {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 16px;

  dt {
    color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  }
}

.guest-cart-totals {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: baseline;
  gap: 4px 16px;
  margin: 0;

  dt {
    text-align: end;
  }

  dd {
    margin: 0;
    text-align: end;
  }
}

.guest-cart-totals__total {
  margin-top: 4px;
}

.guest-cart-lines {
  list-style: none;
  padding: 0;
}

.guest-cart-line {
  display: flex;
  align-items: center;
  gap: 12px;
}

.guest-cart-line__menu {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
