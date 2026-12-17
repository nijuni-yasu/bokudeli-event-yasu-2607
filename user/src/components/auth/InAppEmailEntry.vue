<script setup lang="ts">
import { useNotification } from '@shokujii/base/composable/notification'
import { useValidators } from '@shokujii/base/composable/validators.js'
import { getRedirectPath } from '@shokujii/base/utils/redirect'
import type { AuthEntryMode } from '@/components/auth/AuthEntryLayout.vue'
import { getHomePath } from '@/router/utils'

/**
 * アプリ内ブラウザ（LINE など）で開いた /login と /register の入力欄（#2599）。
 * Google などは同じブラウザの中で終わらないので出さず、メールアドレスとパスコードだけにする。
 * 文言と見た目は、カート画面のダイアログ（GuestCartSignupDialog）のメールアドレスの入力にそろえる。
 * SNS を使いたい人のために、通常のブラウザで開くための URL のコピーを小さく置く。
 */
const props = defineProps<{
  mode: AuthEntryMode
  loading: boolean
}>()

const emit = defineEmits<{
  submit: [email: string]
}>()

const notification = useNotification()
const { t: $t } = useI18n()
const { requiredValidator, emailValidator } = useValidators()

const INPUT_ID = 'inapp-email'
const NOTE_ID = 'inapp-email-note'

const email = ref('')
const isValid = ref(false)

const submit = (): void => {
  if (!isValid.value || props.loading) {
    return
  }
  emit('submit', email.value)
}

/** ログインの前にいたページの URL をコピーする。通常のブラウザで開き直してもらう */
const copyUrl = async (): Promise<void> => {
  // セッションストレージから消さずに読む。メールアドレスでログインしたあとの戻り先にも使う
  // getUrlFromPath は VITE_ORIGIN_HOST に https:// が入った環境で https://https:// になるため、開いているサイトの origin を使う
  const url = new URL(getRedirectPath(false) ?? getHomePath(), window.location.origin).href
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
    } else {
      // クリップボードAPIが使えない環境向けのフォールバック実装
      const textarea = document.createElement('textarea')
      textarea.value = url
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.focus()
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      if (!ok) throw new Error('execCommand copy failed')
    }
    notification.show($t('login.inapp.copied'), 'success')
  } catch (error: unknown) {
    console.error(error)
    notification.show($t('login.inapp.copy_failed'), 'error')
  }
}
</script>

<template>
  <v-form v-model="isValid" @submit.prevent="submit">
    <label class="d-block mb-1 font-weight-bold" :for="INPUT_ID">{{ $t('login.email') }}</label>
    <v-text-field
      :id="INPUT_ID"
      v-model.trim="email"
      type="email"
      autocomplete="email"
      placeholder="example@example.com"
      :aria-describedby="NOTE_ID"
      :rules="[requiredValidator, emailValidator]"
    />
    <p :id="NOTE_ID" class="mt-1 mb-0 text-body-2">{{ $t('login.inapp.email_note') }}</p>
    <p
      class="my-4 text-body-2"
      v-html="mode === 'register' ? $t('login.inapp.terms_register') : $t('login.inapp.terms_login')"
    />
    <v-btn size="large" color="primary" block type="submit" :loading="loading" :disabled="!isValid">
      {{ $t('login.inapp.send_code') }}
    </v-btn>
  </v-form>
  <p class="mt-8 mb-0 text-body-2 text-medium-emphasis">
    {{ $t('login.inapp.open_in_browser') }}
    <button type="button" class="inapp-copy-url" @click="copyUrl">{{ $t('login.inapp.copy_url') }}</button>
  </p>
</template>

<style scoped>
.inapp-copy-url {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}
</style>
