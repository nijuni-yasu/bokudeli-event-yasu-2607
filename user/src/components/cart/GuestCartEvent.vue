<script setup lang="ts">
import { mdiTrashCan } from '@mdi/js'
import { priceString } from '@shokujii/base/schemes/converter'
import { useEventStore } from '@shokujii/base/stores/event.js'
import { convertStoragePathToURL } from '@shokujii/base/utils/storage.js'
import { convertToDatetimeWeekdayShort, convertToTimeString } from '@shokujii/common/utils/datetime.js'
import { isWithinOrderDeadline } from '@shokujii/common/utils/orderDeadline.js'
import { getEventCoverStoragePath } from '@shokujii/common/utils/storagePaths.js'
import { getEventPath } from '@/router/utils'
import { buildGuestCartLine, type GuestCartItem } from '@/utils/guestCart'

/** 登録前のカート画面の、イベント1件分（#1716） */
const props = defineProps<{
  eventId: string
  items: GuestCartItem[]
}>()

const emit = defineEmits<{
  remove: [itemId: string]
  /** 注文期限を過ぎた、中止された、または見つからないイベント。注文できないので控えから消してもらう */
  unavailable: []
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
    ),
  ),
)

const subtotal = computed(() => lines.value.reduce((sum, line) => sum + line.totalPrice, 0))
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
    <div class="d-flex justify-end align-baseline ga-3 mt-4">
      <span class="text-body-1">{{ $t('cart.subtotal') }}</span>
      <span class="text-h4 font-weight-bold">¥{{ priceString(subtotal) }}</span>
    </div>
    <p class="mt-1 mb-0 text-end text-body-2 text-medium-emphasis">{{ $t('guest_cart.discount_note') }}</p>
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
