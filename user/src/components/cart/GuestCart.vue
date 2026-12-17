<script setup lang="ts">
import GuestCartEvent from '@/components/cart/GuestCartEvent.vue'
import { getLogin } from '@/router/utils'
import { useGuestCartStore } from '@/stores/guestCart'
import type { GuestCartItem, GuestCartPurpose } from '@/utils/guestCart'

/**
 * 登録前のカート画面（#1716）。ログイン後は base のカート画面に切り替わる。見た目はログイン後と同じにする。
 * 注文に進むボタンを押すと、カート画面がログインのダイアログを開く（#2589）。
 */
const emit = defineEmits<{
  proceed: [purpose: GuestCartPurpose]
}>()

const guestCartStore = useGuestCartStore()
const { t: $t } = useI18n()

const itemsByEvent = computed(() => {
  const groups = new Map<string, GuestCartItem[]>()
  for (const item of guestCartStore.items) {
    groups.set(item.event_id, [...(groups.get(item.event_id) ?? []), item])
  }
  return [...groups]
})
</script>

<template>
  <v-row justify="center">
    <v-col v-if="itemsByEvent.length === 0" cols="12" class="my-5 text-center">
      <p class="text-h6">{{ $t('cart.no_items_in_cart') }}</p>
      <v-btn variant="text" color="primary" :to="getLogin()">{{ $t('navigation.login') }}</v-btn>
    </v-col>
    <template v-else>
      <v-col cols="12" md="8" sm="8" class="pa-0 mt-5">
        <div class="text-center text-h3 my-3">{{ $t('cart.title') }}</div>
        <div class="text-center my-3">{{ $t('cart.subtitle') }}</div>
      </v-col>
      <v-col v-for="[eventId, items] in itemsByEvent" :key="eventId" cols="12" md="8" sm="8">
        <GuestCartEvent
          :event-id="eventId"
          :items="items"
          @remove="guestCartStore.remove"
          @change-count="guestCartStore.changeCount"
          @unavailable="guestCartStore.removeEvent(eventId)"
          @proceed="(purpose) => emit('proceed', purpose)"
        />
      </v-col>
    </template>
  </v-row>
</template>
