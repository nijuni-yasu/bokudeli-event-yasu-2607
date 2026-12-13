<script setup lang="ts">
import { INVALID_MENU_PRICE_MESSAGE } from '@shokujii/common/utils/menuOption.js'
import { useGuestCartStore } from '@/stores/guestCart'
import { useGuestCartSyncStore } from '@/stores/guestCartSync'

/** ログイン後、カートに入らなかったメニューを知らせる。閉じるまで出す（#2592） */
const guestCartStore = useGuestCartStore()
const guestCartSyncStore = useGuestCartSyncStore()
const { t: $t } = useI18n()

const reasonText = (reason: string | null): string => {
  if (reason === INVALID_MENU_PRICE_MESSAGE) {
    return $t('guest_cart.reason_price_changed')
  }
  return reason ?? $t('guest_cart.reason_unknown')
}
</script>

<template>
  <v-row v-if="guestCartSyncStore.hasNotice" justify="center">
    <v-col cols="12" md="8" sm="8">
      <v-alert
        type="warning"
        variant="tonal"
        closable
        :close-label="$t('guest_cart.close_notice')"
        :title="$t('guest_cart.not_added_title')"
        @click:close="guestCartSyncStore.dismiss"
      >
        <ul class="ps-5">
          <li v-for="item in guestCartSyncStore.rejectedItems" :key="item.id" class="text-break">
            {{ item.menu_name }}
            <div class="text-body-2">{{ reasonText(item.reason) }}</div>
          </li>
          <template v-if="guestCartSyncStore.hasRetryable">
            <li v-for="item in guestCartStore.items" :key="item.id" class="text-break">
              {{ item.menu_name }}
              <div class="text-body-2">{{ $t('guest_cart.reason_retryable') }}</div>
            </li>
          </template>
        </ul>
        <template v-if="guestCartSyncStore.hasRetryable">
          <p class="mt-3 mb-0 text-body-2">{{ $t('guest_cart.retry_hint') }}</p>
          <v-btn class="mt-3" color="primary" size="small" @click="guestCartSyncStore.retry">
            {{ $t('guest_cart.retry') }}
          </v-btn>
        </template>
      </v-alert>
    </v-col>
  </v-row>
</template>
