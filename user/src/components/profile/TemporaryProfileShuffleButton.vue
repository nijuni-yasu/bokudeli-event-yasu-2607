<script setup lang="ts">
import { mdiRefresh } from '@mdi/js'
import { useNotification } from '@shokujii/base/composable/notification'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import { User } from '@shokujii/common/schemas/User.js'
import { pickTemporaryProfile } from '@shokujii/common/utils/temporaryProfile.js'

/**
 * 仮の名前と画像を別のものに変えるボタン（#2584）。押すたびに保存し、「仮のまま」の印は外さない。
 * 印がある人にだけ表示する（判定は呼び出し側）。
 */

/** 保存中は true。呼び出し側で、保存による更新と本人の入力を区別するのに使う */
const isShuffling = defineModel<boolean>('shuffling', { default: false })

const currentUserStore = useCurrentUserStore()
const notification = useNotification()
const { t: $t } = useI18n()

const shuffle = async () => {
  const user = currentUserStore.user
  if (user == null || isShuffling.value) {
    return
  }
  isShuffling.value = true
  try {
    // 表示は users の購読で変わる。保存に失敗したときも、購読が元の値に戻す
    await currentUserStore.updateUser(new User(user.id, { ...toRaw(user), ...pickTemporaryProfile(user.user_name) }))
  } catch (error) {
    console.error(error)
    notification.show($t('profile.fail_shuffle_temporary_profile'), 'error')
  } finally {
    isShuffling.value = false
  }
}
</script>

<template>
  <v-btn variant="text" color="primary" :prepend-icon="mdiRefresh" :loading="isShuffling" @click="shuffle">
    {{ $t('profile.shuffle_temporary_profile') }}
  </v-btn>
</template>
