<script setup lang="ts">
import PaymentFeeNoteButton from '@shokujii/base/components/PaymentFeeNoteButton.vue'
import { priceString } from '@shokujii/base/schemes/converter'

/** カート画面の、イベント1件分の合計。ログイン後と登録前のカート画面で共用する（企業の補助のイベントは除く） */
defineProps<{
  /** おごりを引いたあとの、メニューの合計 */
  subtotal: number
  /** システム利用料。かからないときは 0 */
  fee: number
}>()
</script>

<template>
  <v-card-text class="text-right">
    <template v-if="fee > 0">
      <div class="d-flex justify-end align-center">
        <span class="text-right ma-2 text-body-1">{{ $t('cart.subtotal') }}</span>
        <span class="text-right my-2 ml-2 text-body-1">¥</span>
        <span class="text-right ma-2 text-h6">{{ priceString(subtotal) }}</span>
      </div>
      <div class="d-flex justify-end align-center">
        <span class="text-right ma-2 text-body-1 d-inline-flex align-center ga-1">
          {{ $t('cart.payment_fee') }}
          <PaymentFeeNoteButton :note="$t('cart.payment_fee_note')" />
        </span>
        <span class="text-right my-2 ml-2 text-body-1">¥</span>
        <span class="text-right ma-2 text-h6">{{ priceString(fee) }}</span>
      </div>
      <div class="d-flex justify-end align-center">
        <span class="text-right ma-2 text-h6">{{ $t('cart.grand_total') }}</span>
        <span class="text-right my-2 ml-2 text-h6">¥</span>
        <span class="text-right ma-2 text-h3 text-md-h2 font-weight-bold">{{ priceString(subtotal + fee) }}</span>
      </div>
    </template>
    <template v-else>
      <span class="text-right ma-2 text-h6">{{ $t('cart.total') }}</span>
      <span class="text-right my-2 ml-2 text-h6">¥</span>
      <span class="text-right ma-2 text-h3 text-md-h2 font-weight-bold">{{ priceString(subtotal) }}</span>
    </template>
  </v-card-text>
</template>
