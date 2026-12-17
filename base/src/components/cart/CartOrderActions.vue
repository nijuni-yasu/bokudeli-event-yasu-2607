<script setup lang="ts">
import { mdiFoodForkDrink } from '@mdi/js'

/** カート画面の、注文に進むボタンとメニューを追加するボタン。ログイン後と登録前のカート画面で共用する */
defineProps<{
  label: string
  loading: boolean
}>()

const emit = defineEmits<{
  proceed: []
  'add-menu': []
}>()
</script>

<template>
  <div>
    <v-row class="justify-center">
      <v-col class="text-center">
        <v-btn
          class="mt-8 text-md-h4 text-h5"
          color="grey-900"
          size="x-large"
          :loading="loading"
          rounded="pill"
          elevation="5"
          width="85%"
          @click="emit('proceed')"
        >
          {{ label }}
        </v-btn>
      </v-col>
    </v-row>

    <v-row class="justify-center">
      <v-col class="text-center">
        <v-btn
          :prepend-icon="mdiFoodForkDrink"
          class="mb-8 text-md-h5 text-subtitle-1"
          color="grey-600"
          variant="text"
          size="small"
          rounded="pill"
          elevation="0"
          @click="emit('add-menu')"
        >
          {{ $t('cart.add_more_menu') }}
        </v-btn>
      </v-col>
    </v-row>
  </div>
</template>
