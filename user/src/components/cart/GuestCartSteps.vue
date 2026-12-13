<script setup lang="ts">
/** 登録前のカート画面で、注文の確定までに何が残っているかを示す（#2591） */
const { t: $t } = useI18n()

const steps = computed(() => [
  { key: 'menu', label: $t('guest_cart.step_menu'), state: 'done' },
  { key: 'email', label: $t('guest_cart.step_email'), state: 'current' },
  { key: 'order', label: $t('guest_cart.step_order'), state: 'upcoming' },
])
</script>

<template>
  <ol class="guest-cart-steps">
    <li
      v-for="step in steps"
      :key="step.key"
      :class="`guest-cart-steps__item guest-cart-steps__item--${step.state}`"
      :aria-current="step.state === 'current' ? 'step' : undefined"
    >
      {{ step.label }}
    </li>
  </ol>
</template>

<style scoped lang="scss">
.guest-cart-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  list-style: none;
  padding: 0;
}

.guest-cart-steps__item {
  position: relative;
  padding-top: 24px;
  font-size: 0.8125rem;
  line-height: 1.4;
  text-align: center;

  // 丸。線の上に重ねる
  &::before {
    position: absolute;
    z-index: 1;
    top: 4px;
    left: 50%;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: rgb(var(--v-theme-grey-400));
    content: '';
    transform: translateX(-50%);
  }

  // 前の段階からの線
  &:not(:first-child)::after {
    position: absolute;
    top: 9px;
    right: 50%;
    width: 100%;
    height: 2px;
    background: rgb(var(--v-theme-grey-400));
    content: '';
  }
}

.guest-cart-steps__item--done::before,
.guest-cart-steps__item--current::before,
.guest-cart-steps__item--current::after {
  background: rgb(var(--v-theme-primary)) !important;
}

.guest-cart-steps__item--current {
  font-weight: bold;

  &::before {
    box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.2);
  }
}
</style>
