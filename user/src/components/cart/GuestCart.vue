<script setup lang="ts">
import GuestCartEvent from '@/components/cart/GuestCartEvent.vue'
import GuestCartSignup from '@/components/cart/GuestCartSignup.vue'
import { getLogin } from '@/router/utils'
import { useGuestCartStore } from '@/stores/guestCart'
import type { GuestCartItem } from '@/utils/guestCart'

/** 登録前のカート画面（#1716）。ログイン後は base のカート画面に切り替わる */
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
      <v-col cols="12" md="8" sm="8" class="mt-5 text-center text-h3">{{ $t('cart.title') }}</v-col>
      <v-col v-for="[eventId, items] in itemsByEvent" :key="eventId" cols="12" md="8" sm="8">
        <GuestCartEvent
          :event-id="eventId"
          :items="items"
          @remove="guestCartStore.remove"
          @unavailable="guestCartStore.removeEvent(eventId)"
        />
      </v-col>
      <v-col cols="12" md="8" sm="8">
        <GuestCartSignup />
      </v-col>
    </template>
  </v-row>
</template>
