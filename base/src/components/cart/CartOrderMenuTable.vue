<script setup lang="ts">
import { mdiMinusCircleOutline, mdiPlusCircleOutline, mdiTrashCan } from '@mdi/js'
import MenuPriceBreakdown from '@shokujii/base/components/MenuPriceBreakdown.vue'
import { priceString } from '@shokujii/base/schemes/converter'
import type { CartOrderMenuRow } from '@shokujii/base/types/cartOrderMenu.js'

/** カート画面の【注文内容】の表。ログイン後と登録前のカート画面で共用する */
defineProps<{
  rows: CartOrderMenuRow[]
  /** 主催者のおごりがあるイベントで、おごり金額の列を出す */
  showOffAmount: boolean
  isDeleting: boolean
}>()

const emit = defineEmits<{
  remove: [key: string]
  decrement: [key: string]
  increment: [key: string]
}>()
</script>

<template>
  <div>
    <v-card-text class="card-text-style">
      {{ $t('cart.order_contents') }}
    </v-card-text>
    <v-row class="text-center align-center text-md-body-1 text-caption">
      <v-col cols="12" class="px-8">
        <v-card class="pa-0" elevation="1">
          <v-table>
            <thead>
              <tr>
                <th class="text-start cart-order-menu">{{ $t('cart.menu') }}</th>
                <th class="text-center" style="padding: 1px">{{ $t('cart.count') }}</th>
                <th class="text-center" style="padding: 1px">{{ $t('cart.unit_price') }}</th>
                <th v-if="showOffAmount" class="text-center" style="padding: 1px">
                  {{ $t('cart.off_amount') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.key">
                <td class="text-start cart-order-menu">
                  <MenuPriceBreakdown
                    v-if="row.priceLines.length > 0"
                    class="text-body-1"
                    :lines="row.priceLines"
                    :per-meal="row.count > 1"
                  />
                  <template v-else>{{ row.name }}</template>
                  <span v-if="row.isSoldOut" class="sold-out-label d-block text-caption">
                    {{ $t('event_menu.sold_out') }}
                  </span>
                  <span v-else-if="row.limitRemaining != null" class="menu-limit-label d-block text-caption">
                    {{
                      row.limitRemaining > 0
                        ? $t('event_menu.remaining_count', [row.limitRemaining])
                        : $t('event_menu.limit_sold_out')
                    }}
                  </span>
                </td>
                <td style="padding: 1px">
                  <div v-if="row.isNoOrderParticipation" class="d-flex align-center justify-center">
                    <v-btn
                      v-if="row.removable"
                      :icon="mdiTrashCan"
                      variant="text"
                      :loading="isDeleting"
                      @click="emit('remove', row.key)"
                    >
                    </v-btn>
                    <span class="mx-2">1</span>
                  </div>
                  <div v-else class="d-flex align-center justify-center">
                    <v-btn
                      v-if="row.count > 1"
                      :icon="mdiMinusCircleOutline"
                      variant="text"
                      :loading="row.isUpdating"
                      @click="emit('decrement', row.key)"
                    >
                    </v-btn>
                    <v-btn
                      v-else
                      :icon="mdiTrashCan"
                      variant="text"
                      :loading="isDeleting"
                      @click="emit('remove', row.key)"
                    >
                    </v-btn>
                    <span class="mx-2">{{ row.count }}</span>
                    <v-btn
                      :icon="mdiPlusCircleOutline"
                      variant="text"
                      :loading="row.isUpdating"
                      :disabled="!row.canIncrement"
                      @click="emit('increment', row.key)"
                    >
                    </v-btn>
                  </div>
                </td>
                <td class="text-center" style="padding: 1px">¥{{ priceString(row.menuPrice) }}</td>
                <td v-if="showOffAmount" class="text-center" style="padding: 1px">
                  <template v-if="row.totalDiscount > 0">¥{{ priceString(row.totalDiscount) }}</template>
                  <template v-else>—</template>
                </td>
              </tr>
            </tbody>
          </v-table>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.v-table {
  border: none !important;
}
.v-table th,
.v-table td {
  border: none !important;
}
.v-table thead th {
  border-bottom: none !important;
}
.v-table tbody tr {
  border-bottom: none !important;
}

.card-text-style {
  font-size: 14px !important;
  padding-bottom: 14px !important;
}

@media (max-width: 959px) {
  .card-text-style {
    font-size: 12px !important;
    padding-bottom: 12px !important;
  }
}

.sold-out-label {
  color: red;
}

.menu-limit-label {
  color: rgb(var(--v-theme-primary));
}

.cart-order-menu {
  text-align: start !important;
  padding: 10px 12px !important;
  vertical-align: middle;
}
</style>
