<script setup lang="ts">
import logo from '@/assets/images/shokujii/shokujii_logo.png'
import { TwitterAuthProvider } from 'firebase/auth'
import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
import UserAvatar from '@shokujii/base/components/UserAvatar.vue'
import TemporaryProfileShuffleButton from '@/components/profile/TemporaryProfileShuffleButton.vue'
import { getHomePath, getProfile } from '@/router/utils'
import { getRedirectPath } from '@shokujii/base/utils/redirect'
import { useNotification } from '@shokujii/base/composable/notification'
import { isPopupCancelledError } from '@shokujii/base/utils/providerService'

const router = useRouter()

const notification = useNotification()
const { t: $t } = useI18n()

const isLoading = ref(false)

const isNewUser: boolean = history.state?.isNewUser ?? false

const currentUserStore = useCurrentUserStore()
const { user } = storeToRefs(currentUserStore)

// 仮の名前と画像を割り当てた人には、それを見せる内容に切り替える。印が無い人の内容は従来どおり（#2587）
const isTemporaryProfile = computed(() => user.value?.is_temporary_profile === true)

const labels = computed(() => {
  if (isTemporaryProfile.value) {
    return {
      title: $t('complete.new_user_title'),
      description: $t('complete.temporary_description'),
      selfButton: $t('complete.temporary_edit'),
      // X と連携しても仮の名前と画像は置き換わらないので、プロフィール登録とは書かない
      twitterButton: $t('complete.temporary_link_X'),
    }
  }
  const prefix = isNewUser ? 'new_user' : 'exists_user'
  return {
    title: $t(`complete.${prefix}_title`),
    description: $t(`complete.${prefix}_description`),
    selfButton: $t(`complete.${prefix}_selfButton`),
    twitterButton: $t('complete.profile_registration_X'),
  }
})

const isStarting = ref(false)
const handleStart = async () => {
  isStarting.value = true
  try {
    await router.push(getRedirectPath() ?? getHomePath())
  } finally {
    isStarting.value = false
  }
}

const isTwitterLinked = computed(() =>
  currentUserStore.providerData.some((p) => p.providerId === TwitterAuthProvider.PROVIDER_ID),
)

// ポップアップがブロックされないよう、ボタン押下から連携開始まで await を挟まない（#1965）
const handleTwitterLink = async () => {
  const snsName = $t(`sns_name['${TwitterAuthProvider.PROVIDER_ID}']`)
  try {
    isLoading.value = true
    await currentUserStore.linkProvider(TwitterAuthProvider.PROVIDER_ID)
    await router.push(getProfile(isNewUser))
  } catch (error) {
    if (isPopupCancelledError(error)) {
      notification.show($t('profile.linkage_cancelled', { snsName }), 'info')
      return
    }
    console.error(error)
    notification.show($t('profile.linkage_failed', { snsName }), 'error')
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <v-container>
    <v-row justify="center" class="mt-5 pa-0">
      <v-col lg="5" md="6" sm="10" cols="12" class="pa-0">
        <!-- 仮の名前の有無で内容が変わるので、ユーザーを読み終えるまで出さない -->
        <v-sheet v-if="user == null" class="rounded-lg py-14 d-flex justify-center">
          <v-progress-circular indeterminate color="primary" />
        </v-sheet>
        <v-sheet v-else class="rounded-lg py-14 px-sm-12 px-5">
          <v-container>
            <v-row justify="center">
              <v-img max-width="100" :src="logo"></v-img>
            </v-row>
            <v-row justify="center">
              <h1 class="my-3 text-h4 font-weight-bold">{{ labels.title }}</h1>
            </v-row>
            <v-row justify="center">
              <p class="pre-line my-5">
                {{ labels.description }}
              </p>
            </v-row>
          </v-container>

          <template v-if="isTemporaryProfile">
            <div class="d-flex flex-column align-center mb-8">
              <UserAvatar :user="user" :size="140" />
              <p class="text-h5 font-weight-bold text-center mt-4 mb-2">{{ user.user_name }}</p>
              <TemporaryProfileShuffleButton />
            </div>
            <v-btn class="mb-4" size="large" color="primary" block :loading="isStarting" @click="handleStart">
              {{ $t('complete.temporary_start') }}
            </v-btn>
            <v-btn class="mb-4" size="large" variant="outlined" block :to="getProfile(isNewUser)">
              {{ labels.selfButton }}
            </v-btn>
          </template>

          <v-btn
            class="mb-4"
            size="large"
            color="grey-900"
            block
            :disabled="isTwitterLinked"
            :loading="isLoading"
            @click="handleTwitterLink"
          >
            {{ labels.twitterButton }}
          </v-btn>
          <v-btn
            v-if="!isTemporaryProfile"
            class="mb-4"
            size="large"
            color="grey-900"
            block
            :loading="isLoading"
            :to="getProfile(isNewUser)"
          >
            {{ labels.selfButton }}
          </v-btn>
        </v-sheet>
      </v-col>
    </v-row>
  </v-container>
</template>
