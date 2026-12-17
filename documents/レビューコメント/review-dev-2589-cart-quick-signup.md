# ブランチ dev/2589-cart-quick-signup レビュー記録

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4903376443 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💰 金銭, 🐛 実害 | 🔧 微修正 | M | 応答だけが届かなかったとき、控えが残り、次の読み込みや「もう一度試す」で同じ数量をもう一度追加する<br>`guestCartReplay.ts` の呼び直し<br>選んだ数量より多い注文がカートに入る<br>呼ぶ前に印を残し、一度呼んだ行は自動で呼び直さない。サーバー側の冪等キーは Functions の変更になるので行わない |
| [x] | RC-2 | 4903376446 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 👤 UX, 🐛 実害 | 🔧 微修正 | S | 呼び直したタブ以外に、断られた理由と「もう一度試す」が出ない<br>`guestCartSync.ts` の結果の持ち方<br>見ているタブでは、選んだメニューが説明なく消える<br>結果を BroadcastChannel でほかのタブへ配る |
| [x] | RC-3 | 4903430092 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💰 金銭, 🐛 実害 | 🔧 微修正 | S | 別タブがカートへ追加している途中で、見ているタブが通常のカートと注文ボタンを出す<br>`guestCartSync.ts` のロックの取り方<br>選んだ内容の一部だけで注文が進むことがある<br>ほかのタブが終わるまで待ち、その間は読み込み中の表示にする |
| [x] | RC-4 | 4903430095 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💾 データ, 🐛 実害 | 🔧 微修正 | S | 呼び直しの途中で別の人がログインすると、残りの行がその人のカートに入る<br>`guestCartSync.ts` と `guestCartReplay.ts` の呼び直し<br>1つの控えが2人のカートに分かれ、控えからも消える<br>1行ごとに始めたときと同じ人かを確かめ、変わっていたら止める |
| [x] | RC-5 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | Google のログインが失敗しても、ダイアログを閉じてカート画面を開き直す<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>案内の alert のあと、ログインしていないのにダイアログが消える<br>ログインしていないときは何もせず、ダイアログを残す |
| [x] | RC-6 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | Google のログインを待つ間に画面が移っても、カート画面へ戻してしまう<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>移った先の画面からカート画面へ引き戻される<br>押したときの画面を控え、今の画面と違えば何もしない |
| [x] | RC-7 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | メールアドレスで新規登録したあとのプロフィール編集への遷移で、例外を受け止めていない<br>`GuestCartSignupDialog.vue` の `onSignedIn`<br>ルーターのガードが例外を出すと、未処理の Promise の拒否になる<br>`try/catch` で受け止めてログに残す |

---

## 評価セッション（2026-12-13 18:45・review-comments-evaluate）

- **評価日時**: 2026-12-13 18:45 JST
- **評価者**: Claude Code（`/review-comments-evaluate`）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 3（レビュー依頼の定型文、Codex の総評2件）
- **重複除外**: なし
- **手順 4a 自動修正**: RC-1〜2（🚨 2件 / 🟡 0件）

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4903376443 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💰 金銭, 🐛 実害 | 🔧 微修正 | M | 応答だけが届かなかったとき、控えが残り、次の読み込みや「もう一度試す」で同じ数量をもう一度追加する<br>`guestCartReplay.ts` の呼び直し<br>選んだ数量より多い注文がカートに入る<br>呼ぶ前に印を残し、一度呼んだ行は自動で呼び直さない。サーバー側の冪等キーは Functions の変更になるので行わない |
| [x] | RC-2 | 4903376446 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 👤 UX, 🐛 実害 | 🔧 微修正 | S | 呼び直したタブ以外に、断られた理由と「もう一度試す」が出ない<br>`guestCartSync.ts` の結果の持ち方<br>見ているタブでは、選んだメニューが説明なく消える<br>結果を BroadcastChannel でほかのタブへ配る |

---

**識別子**: RC-1（GitHub id: 4903376443）

**レビュワー**: Codex

**指摘箇所**: `user/src/utils/guestCartReplay.ts:79`

**該当コード（レビュー時点の diff）**:

```diff
@@ -0,0 +1,86 @@
+import { FirebaseError } from 'firebase/app'
+import type { AddToCartRequest } from '@shokujii/common/apis/order.js'
+import { getUserFacingFailedPreconditionMessage } from '@shokujii/common/utils/failedPreconditionMessage.js'
+import type { GuestCartItem } from '@/utils/guestCart'
+
+/** addToCart が断ったときのコード。もう一度呼んでも入らない。これ以外は通信の失敗などとみなす */
+const REJECTED_CODES = [
+  'functions/failed-precondition',
+  'functions/invalid-argument',
+  'functions/not-found',
+  'functions/permission-denied',
+]
+
+/** getUserFacingFailedPreconditionMessage に無い addToCart の文言のうち、利用者にそのまま見せてよいもの */
+const USER_FACING_MESSAGES = [
+  '注文期限を過ぎています',
+  '定員に達しています',
+  'イベントがキャンセルされたため、カートに追加できません',
+  'イベントが見つかりません',
+  '注文なし参加は既に追加されています',
+]
+
+export type RejectedGuestCartItem = {
+  id: string
+  menu_name: string
+  /** サーバーが返した理由。利用者に見せられる文言でないときは null */
+  reason: string | null
+}
+
+/** @returns 断られたときは理由。もう一度試せる失敗のときは undefined */
+export const resolveRejectedReason = (error: unknown): string | null | undefined => {
+  if (!(error instanceof FirebaseError) || !REJECTED_CODES.includes(error.code)) {
+    return undefined
+  }
+  return (
+    getUserFacingFailedPreconditionMessage(error.message) ??
+    USER_FACING_MESSAGES.find((message) => error.message.includes(message)) ??
+    null
+  )
+}
+
+const toAddToCartRequest = (item: GuestCartItem): AddToCartRequest => ({
+  community_id: item.community_id,
+  event_id: item.event_id,
+  menus: [
+    {
+      menu_id: item.menu_id,
+      count: item.count,
+      // 登録までに価格が変わっていたら、サーバーに断らせる
+      presented_menu_price: item.presented_menu_price,
+      ...(item.selected_items != null ? { selected_items: item.selected_items } : {}),
+    },
+  ],
+})
+
+/**
+ * 控えた内容を、ログインした人のカートに1行ずつ順番に追加する（#2592）。
+ * まとめて呼ぶと、1行が断られただけで全部が入らなくなる。
+ * 入った行と断られた行は控えから消し、もう一度試せる失敗の行は残す。
+ */
+export const replayGuestCart = async (
+  guestCart: { getLatest: () => readonly GuestCartItem[]; remove: (id: string) => void },
+  addToCart: (request: AddToCartRequest) => Promise<unknown>,
+): Promise<{ rejected: RejectedGuestCartItem[]; hasRetryable: boolean }> => {
+  const rejected: RejectedGuestCartItem[] = []
+  let hasRetryable = false
+  for (const { id } of [...guestCart.getLatest()]) {
+    const item = guestCart.getLatest().find((latest) => latest.id === id)
+    if (item == null) {
+      continue
+    }
+    try {
+      await addToCart(toAddToCartRequest(item))
+    } catch (error: unknown) {
+      console.warn('Error adding a guest cart item:', error)
+      const reason = resolveRejectedReason(error)
+      if (reason === undefined) {
+        hasRetryable = true
+        continue
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  通信失敗後の再送で同じカート行を二重追加しないようにする**

🚨 必須修正: サーバーで追加が完了したあとに応答だけが通信断やタイムアウトで届かなかった場合、この分岐では控えが残るため、「もう一度試す」やページの再読み込みで同じ数量が再追加されます。呼び出し先の `functions/default/src/memberOrders.ts:244-263` はリクエストごとに数量分の注文を新規作成し、既存行との重複排除を行わないため、利用者が選んだ数量より多い内容で注文に進めてしまいます。控えの行 ID を再送時も共通の冪等キーとしてサーバーに渡して処理済み判定を行うなど、応答を受信できなかった場合にも安全に再試行できる仕組みが必要です。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**: 応答だけが届かなかったとき、控えが残り、次の読み込みや「もう一度試す」で同じ数量をもう一度追加する<br>`guestCartReplay.ts` の呼び直し<br>選んだ数量より多い注文がカートに入る<br>呼ぶ前に印を残し、一度呼んだ行は自動で呼び直さない。サーバー側の冪等キーは Functions の変更になるので行わない

**評価**: 🚨 必須修正

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 💰 金銭, 🐛 実害

**変更種別**: 🔧 微修正

**想定工数**: M

**判断理由**: サーバーの `addToCart` は呼ぶたびに注文を作り、重複を除かない。応答が届かない場合に加え、呼んでいる途中でページを読み込み直しても起きるので、指摘は正しい。提案された冪等キーは Functions と API の変更になり、Functions を変えないという #2589 の決まりに反する。そこで、呼ぶ前に `attempted_at` を残し、一度呼んだ行は自動では呼び直さないようにした。お知らせでカートを見るよう案内し、利用者が「もう一度試す」を押したときだけ呼ぶ。利用者がカートを見ずに押した場合の二重追加は残る。

---

**識別子**: RC-2（GitHub id: 4903376446）

**レビュワー**: Codex

**指摘箇所**: `user/src/stores/guestCartSync.ts:67`

**該当コード（レビュー時点の diff）**:

```diff
@@ -0,0 +1,124 @@
+import { computed, ref, shallowRef, watch } from 'vue'
+import { defineStore } from 'pinia'
+import { addToCart } from '@shokujii/base/apis/order'
+import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
+import { useUserStore, type UserStore } from '@shokujii/base/stores/user.js'
+import { isEnterpriseUserFromClaims } from '@shokujii/base/utils/enterpriseUserClaims.js'
+import { useGuestCartStore } from '@/stores/guestCart'
+import { replayGuestCart, type RejectedGuestCartItem } from '@/utils/guestCartReplay'
+
+const LOCK_NAME = 'shokujii:guest_cart_sync'
+
+/** 複数のタブで同時にログインしたとき、同じ行を二重に追加しないよう、1つのタブだけで走らせる */
+const runInOneTab = async (run: () => Promise<void>): Promise<void> => {
+  if (navigator.locks == null) {
+    await run()
+    return
+  }
+  await navigator.locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
+    if (lock != null) {
+      await run()
+    }
+  })
+}
+
+/**
+ * ログインしたら、ブラウザに控えた内容でカート追加を呼び直す（#2592）。
+ * どの画面でログインしても走るよう、レイアウトから使い始める。
+ */
+export const useGuestCartSyncStore = defineStore('guestCartSync', () => {
+  const currentUserStore = useCurrentUserStore()
+  const guestCartStore = useGuestCartStore()
+
+  /** カート画面でログインの処理が続いている間は true */
+  const isSigningIn = ref(false)
+  const isSyncing = ref(false)
+  const rejectedItems = ref<RejectedGuestCartItem[]>([])
+  const hasRetryable = ref(false)
+
+  const uid = computed(() => currentUserStore.firebaseUser?.uid ?? null)
+  const userStore = shallowRef<UserStore | null>(null)
+  /** users の文書があるか。読み込み中は null */
+  const userExists = computed(() => userStore.value?.exists ?? null)
+
+  /** 入らなかったメニューの知らせが残っているか */
+  const hasNotice = computed(() => rejectedItems.value.length > 0 || hasRetryable.value)
+
+  /** 控えた内容がカートに入るのを待っているか。待つ間は、まだ空のカートを見せない */
+  const isPreparing = computed(
+    () => isSyncing.value || (uid.value != null && userExists.value == null && guestCartStore.count > 0),
+  )
+
+  const sync = async (): Promise<void> => {
+    const user = currentUserStore.firebaseUser
+    if (user == null || isSyncing.value || guestCartStore.getLatest().length === 0) {
+      return
+    }
+    isSyncing.value = true
+    hasRetryable.value = false
+    try {
+      // エンタープライズの利用者はこのアプリを使えない（router のガードと同じ）
+      if (isEnterpriseUserFromClaims((await user.getIdTokenResult()).claims)) {
+        return
+      }
+      await runInOneTab(async () => {
+        const result = await replayGuestCart(guestCartStore, addToCart)
+        rejectedItems.value = [...rejectedItems.value, ...result.rejected]
+        hasRetryable.value = result.hasRetryable
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  カート追加に失敗した結果をほかのタブにも共有する**

🚨 必須修正: 複数タブを開いた状態でログインし、操作中でないタブが Web Lock を取得した場合、売り切れなどで断られた行は共有の localStorage から削除されますが、その理由は処理したタブの `rejectedItems` にしか保存されません。操作中のタブでは `guestCart.ts` の storage イベントで行の削除だけが反映され、`GuestCartNotice` を表示する `hasNotice` は false のままなので、選んだ商品が説明なく消えます。通信失敗の場合も、そのタブには再試行ボタンが出ません。ロックを取得しなかったタブにも結果を配信・保存し、現在操作しているカート画面で失敗理由と再試行操作を確認できるようにしてください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**: 呼び直したタブ以外に、断られた理由と「もう一度試す」が出ない<br>`guestCartSync.ts` の結果の持ち方<br>見ているタブでは、選んだメニューが説明なく消える<br>結果を BroadcastChannel でほかのタブへ配る

**評価**: 🚨 必須修正

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 👤 UX, 🐛 実害

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: 結果は処理したタブのメモリにしか無く、ほかのタブでは行が消えるだけだった。BroadcastChannel で結果を配り、同じ利用者でログインしているタブのカート画面にお知らせと「もう一度試す」を出す。カート画面以外のトーストも、結果が届いたときに出すようにした。

---

## 評価セッション（2026-12-13 18:56・review-comments-evaluate）

- **評価日時**: 2026-12-13 18:56 JST
- **評価者**: Claude Code（`/review-comments-evaluate`）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 2（レビュー依頼の定型文、Codex の総評）
- **重複除外**: なし
- **手順 4a 自動修正**: RC-3〜4（🚨 2件 / 🟡 0件）

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-3 | 4903430092 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💰 金銭, 🐛 実害 | 🔧 微修正 | S | 別タブがカートへ追加している途中で、見ているタブが通常のカートと注文ボタンを出す<br>`guestCartSync.ts` のロックの取り方<br>選んだ内容の一部だけで注文が進むことがある<br>ほかのタブが終わるまで待ち、その間は読み込み中の表示にする |
| [x] | RC-4 | 4903430095 | 🚨 必須修正 | ✅ 対応済み | 📌 スコープ内 | 💾 データ, 🐛 実害 | 🔧 微修正 | S | 呼び直しの途中で別の人がログインすると、残りの行がその人のカートに入る<br>`guestCartSync.ts` と `guestCartReplay.ts` の呼び直し<br>1つの控えが2人のカートに分かれ、控えからも消える<br>1行ごとに始めたときと同じ人かを確かめ、変わっていたら止める |

---

**識別子**: RC-3（GitHub id: 4903430092）

**レビュワー**: Codex

**指摘箇所**: `user/src/stores/guestCartSync.ts:30`

**該当コード（レビュー時点の diff）**:

```diff
@@ -0,0 +1,169 @@
+import { computed, ref, shallowRef, watch } from 'vue'
+import { defineStore } from 'pinia'
+import { addToCart } from '@shokujii/base/apis/order'
+import { useCurrentUserStore } from '@shokujii/base/stores/currentUser.js'
+import { useUserStore, type UserStore } from '@shokujii/base/stores/user.js'
+import { isEnterpriseUserFromClaims } from '@shokujii/base/utils/enterpriseUserClaims.js'
+import { useGuestCartStore } from '@/stores/guestCart'
+import { replayGuestCart, type RejectedGuestCartItem } from '@/utils/guestCartReplay'
+
+const LOCK_NAME = 'shokujii:guest_cart_sync'
+const CHANNEL_NAME = 'shokujii:guest_cart_sync'
+
+/** 呼び直したタブから、ほかのタブへ配る結果 */
+type SyncResultMessage = {
+  uid: string
+  rejectedItems: RejectedGuestCartItem[]
+  hasRetryable: boolean
+}
+
+/** 複数のタブで同時にログインしたとき、同じ行を二重に追加しないよう、1つのタブだけで走らせる */
+const runInOneTab = async (run: () => Promise<void>): Promise<void> => {
+  if (navigator.locks == null) {
+    await run()
+    return
+  }
+  await navigator.locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
+    if (lock != null) {
+      await run()
+    }
+  })
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  別タブでのカート同期が完了するまで注文操作を待機させる**

🚨 必須修正: 複数タブでログインし、操作中でないタブがロックを取得すると、操作中のタブでは `lock === null` のまま即座に戻り、`finally` で `isSyncing` が false になります。ユーザー文書も取得済みなので `isPreparing` も false となり、別タブの `replayGuestCart` がまだ各行を追加している途中で通常のカートと注文ボタンが表示されます。`base/src/components/pages/cart.vue` の注文処理は、その時点の注文 ID を使うため、利用者が同期途中に注文すると選択した内容の一部だけで注文が進み、残りが後からカートに追加されます。結果のお知らせだけでなく同期中の状態もタブ間で共有するか、ロック取得側の処理完了を待ってから通常のカートを表示してください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**: 別タブがカートへ追加している途中で、見ているタブが通常のカートと注文ボタンを出す<br>`guestCartSync.ts` のロックの取り方<br>選んだ内容の一部だけで注文が進むことがある<br>ほかのタブが終わるまで待ち、その間は読み込み中の表示にする

**評価**: 🚨 必須修正

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 💰 金銭, 🐛 実害

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: ロックを取れなかったタブは何もせずに終わり、読み込み中の表示もそこで消えていた。ロックを待つ形に変え、ほかのタブが終わるまで `isSyncing` を保つ。裏のタブが OS に止められてロックを離さない場合に備え、20秒で待つのをやめて走らせる。一度呼んだ行には RC-1 の印があるため、二重には呼ばない。`user/tests/stores/guestCartSync.test.ts` で確かめた。

---

**識別子**: RC-4（GitHub id: 4903430095）

**レビュワー**: Codex

**指摘箇所**: `user/src/stores/guestCartSync.ts:98`

**該当コード（レビュー時点の diff）**:

```diff
+
+/** 複数のタブで同時にログインしたとき、同じ行を二重に追加しないよう、1つのタブだけで走らせる */
+const runInOneTab = async (run: () => Promise<void>): Promise<void> => {
+  if (navigator.locks == null) {
+    await run()
+    return
+  }
+  await navigator.locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
+    if (lock != null) {
+      await run()
+    }
+  })
+}
+
+/**
+ * ログインしたら、ブラウザに控えた内容でカート追加を呼び直す（#2592）。
+ * どの画面でログインしても走るよう、レイアウトから使い始める。
+ */
+export const useGuestCartSyncStore = defineStore('guestCartSync', () => {
+  const currentUserStore = useCurrentUserStore()
+  const guestCartStore = useGuestCartStore()
+
+  /** カート画面でログインの処理が続いている間は true */
+  const isSigningIn = ref(false)
+  const isSyncing = ref(false)
+  const rejectedItems = ref<RejectedGuestCartItem[]>([])
+  const hasRetryable = ref(false)
+
+  const uid = computed(() => currentUserStore.firebaseUser?.uid ?? null)
+  const userStore = shallowRef<UserStore | null>(null)
+  /** users の文書があるか。読み込み中は null */
+  const userExists = computed(() => userStore.value?.exists ?? null)
+
+  /** 入らなかったメニューの知らせが残っているか */
+  const hasNotice = computed(() => rejectedItems.value.length > 0 || hasRetryable.value)
+
+  /** 控えた内容がカートに入るのを待っているか。待つ間は、まだ空のカートを見せない */
+  const isPreparing = computed(
+    () => isSyncing.value || (uid.value != null && userExists.value == null && guestCartStore.count > 0),
+  )
+
+  // 呼び直すのは1つのタブだけなので、利用者が見ているのが別のタブでも結果が分かるように配る
+  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME)
+  channel?.addEventListener('message', ({ data }: MessageEvent<SyncResultMessage>) => {
+    if (data.uid === uid.value) {
+      rejectedItems.value = data.rejectedItems
+      hasRetryable.value = data.hasRetryable
+    }
+  })
+
+  const publishResult = (): void => {
+    if (uid.value == null) {
+      return
+    }
+    const message: SyncResultMessage = {
+      uid: uid.value,
+      // リアクティブなオブジェクトは postMessage で送れない
+      rejectedItems: rejectedItems.value.map((item) => ({ ...item })),
+      hasRetryable: hasRetryable.value,
+    }
+    channel?.postMessage(message)
+  }
+
+  const sync = async ({ includeAttempted = false }: { includeAttempted?: boolean } = {}): Promise<void> => {
+    const user = currentUserStore.firebaseUser
+    if (user == null || isSyncing.value || guestCartStore.getLatest().length === 0) {
+      return
+    }
+    isSyncing.value = true
+    hasRetryable.value = false
+    try {
+      // エンタープライズの利用者はこのアプリを使えない（router のガードと同じ）
+      if (isEnterpriseUserFromClaims((await user.getIdTokenResult()).claims)) {
+        return
+      }
+      await runInOneTab(async () => {
+        const result = await replayGuestCart(guestCartStore, addToCart, { includeAttempted })
+        rejectedItems.value = [...rejectedItems.value, ...result.rejected]
+        hasRetryable.value = result.hasRetryable
+        publishResult()
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  同期中にログイン利用者が変わったら残りの追加を中止する**

🚨 必須修正: 複数行の同期中にログアウトして別アカウントへログインすると、開始時の `user` は権限確認にしか使われず、進行中の `replayGuestCart` は停止しません。渡している `base/apis/order.ts` の `addToCart` は呼び出すたびに現在の認証情報を使うため、先頭の行を利用者 A、残りの行を利用者 B のカートへ追加し、どちらの行も控えから削除してしまいます。実際に先頭の追加を待機させて UID を A から B に切り替えると、後続の追加が B として実行されることを確認しました。同期開始時の UID を保持し、各行を処理する前に同じ利用者か確認して、変わっていれば未送信の行を残して中止してください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**: 呼び直しの途中で別の人がログインすると、残りの行がその人のカートに入る<br>`guestCartSync.ts` と `guestCartReplay.ts` の呼び直し<br>1つの控えが2人のカートに分かれ、控えからも消える<br>1行ごとに始めたときと同じ人かを確かめ、変わっていたら止める

**評価**: 🚨 必須修正

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 💾 データ, 🐛 実害

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: `addToCart` は呼んだ時点の認証情報を使うので、指摘は正しい。1行ごとに始めたときの uid と比べ、変わっていれば残りに手を付けずに止める。残りは新しくログインした人の分として追加し直し、前の人の結果は見せない。`user/tests/stores/guestCartSync.test.ts` で確かめた。

---

## 評価セッション（2026-12-16 19:30・shokujii-code-review）

- **評価日時**: 2026-12-16 19:30 JST
- **評価者**: Claude Code（`/shokujii-code-review`）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **対象**: カート画面のログインのダイアログを、#2589 の決定事項（2026-12-16）に合わせた差分
- **Outdated 除外件数**: 該当なし
- **レビュー非該当スキップ件数**: 該当なし
- **手順 3b 自動修正**: RC-5〜6（🚨 0件 / 🟡 2件）

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-5 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | Google のログインが失敗しても、ダイアログを閉じてカート画面を開き直す<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>案内の alert のあと、ログインしていないのにダイアログが消える<br>ログインしていないときは何もせず、ダイアログを残す |
| [x] | RC-6 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | Google のログインを待つ間に画面が移っても、カート画面へ戻してしまう<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>移った先の画面からカート画面へ引き戻される<br>押したときの画面を控え、今の画面と違えば何もしない |

---

**識別子**: RC-5（GitHub id: なし・エージェントレビュー）

**レビュワー**: Claude Code（shokujii-code-review）

**指摘箇所**: `user/src/components/cart/GuestCartSignupDialog.vue:143`

**該当コード（レビュー時点の diff）**:

```diff
+      // 同じメールアドレスの別の方法で登録済みなら、自動連携の画面へ移る。終わるとカート画面に戻る
+      if (result.navigation != null) {
+        await navigateAfterSnsAuth(result.navigation)
+        return
+      }
+      // 新しく登録した人も、名前と画像の確認を挟まずにカート画面へ戻す。
+      // 画面は移らないが、ログインした人に応じたルーターのガード（エンタープライズの利用者の制限など）は通す
+      isOpen.value = false
+      await router.replace({ path: route.path, query: route.query, force: true })
+      await navigateAfterSnsAuth(undefined)
```

**レビュワーのコメント（原文）**:

🟡 **修正提案** [🔧微修正/S]: `startSnsAuthEntry` は、失敗して `resolveAuthErrorNavigation` が alert を出したときも `navigation: undefined` で返す。このままだと成功と同じ扱いになり、ログインしていないのにダイアログを閉じてカート画面を開き直す → `getAuth().currentUser` が無ければ何もせず、ダイアログを残す。

**コメント要約**: Google のログインが失敗しても、ダイアログを閉じてカート画面を開き直す<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>案内の alert のあと、ログインしていないのにダイアログが消える<br>ログインしていないときは何もせず、ダイアログを残す

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 👤 UX

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: 失敗の案内は `resolveAuthErrorNavigation` が出しているので、ダイアログ側では閉じずに残せばよい。メールアドレスで続け直せる。

---

**識別子**: RC-6（GitHub id: なし・エージェントレビュー）

**レビュワー**: Claude Code（shokujii-code-review）

**指摘箇所**: `user/src/components/cart/GuestCartSignupDialog.vue:143`

**該当コード（レビュー時点の diff）**:

```diff
+      // 同じメールアドレスの別の方法で登録済みなら、自動連携の画面へ移る。終わるとカート画面に戻る
+      if (result.navigation != null) {
+        await navigateAfterSnsAuth(result.navigation)
+        return
+      }
+      // 新しく登録した人も、名前と画像の確認を挟まずにカート画面へ戻す。
+      // 画面は移らないが、ログインした人に応じたルーターのガード（エンタープライズの利用者の制限など）は通す
+      isOpen.value = false
+      await router.replace({ path: route.path, query: route.query, force: true })
+      await navigateAfterSnsAuth(undefined)
```

**レビュワーのコメント（原文）**:

🟡 **修正提案** [🔧微修正/S]: Google のポップアップを待つ間に画面が移った場合も、`route.path` でカート画面を開き直す（ルーティング・ナビゲーションガードのチェック項目「非同期処理の完了後に `router.replace` を行う場合、開始時の path と一致するか確認」） → 押したときの path を控え、今の画面と違えば何もしない。

**コメント要約**: Google のログインを待つ間に画面が移っても、カート画面へ戻してしまう<br>`GuestCartSignupDialog.vue` の `continueWithGoogle`<br>移った先の画面からカート画面へ引き戻される<br>押したときの画面を控え、今の画面と違えば何もしない

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 👤 UX

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: ダイアログは×以外で閉じないので起きにくいが、チェックリストの決まりに合わせる。メールアドレスの確定（`CartPassCodePanel`）も同じ確かめ方をしている。

---

## 評価セッション（2026-12-16 19:45・review-comments-evaluate）

- **評価日時**: 2026-12-16 19:45 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **対象**: 2026-12-16T10:06:31Z 以降のレビュー（レビューされたコミット `9aa286617`）
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 2（レビュー依頼の定型文、Codex の「Didn't find any major issues」）
- **新規 RC なし**
- **補足**: watcher は partial（Codex の応答を limits/connect と区別できなかった）で終わったが、Codex は HEAD をレビューし、指摘なしと返している

---

## 評価セッション（2026-12-17 12:10・shokujii-code-review）

- **評価日時**: 2026-12-17 12:10 JST
- **評価者**: Claude Code（`/shokujii-code-review`）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **対象**: カート画面で新しく登録した人に、Google でもメールアドレスでもプロフィール編集を通す差分（2026-12-17 の見直し）
- **Outdated 除外件数**: 該当なし
- **レビュー非該当スキップ件数**: 該当なし
- **手順 3b 自動修正**: RC-7（🚨 0件 / 🟡 1件）

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-7 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 👤 UX | 🔧 微修正 | S | メールアドレスで新規登録したあとのプロフィール編集への遷移で、例外を受け止めていない<br>`GuestCartSignupDialog.vue` の `onSignedIn`<br>ルーターのガードが例外を出すと、未処理の Promise の拒否になる<br>`try/catch` で受け止めてログに残す |

---

**識別子**: RC-7（GitHub id: なし・エージェントレビュー）

**レビュワー**: Claude Code（shokujii-code-review）

**指摘箇所**: `user/src/components/cart/GuestCartSignupDialog.vue:129`

**該当コード（レビュー時点の diff）**:

```diff
-const onSignedIn = (mode: PassCodeMode): void => {
+const onSignedIn = async (mode: PassCodeMode): Promise<void> => {
+  isOpen.value = false
   if (mode === 'register') {
-    panel.value = 'name'
-    return
+    // プロフィール編集の「この内容で始める」で、カート画面に戻す
+    setRedirectPath(getCartPath())
+    await router.push(getProfile(true))
   }
-  isOpen.value = false
 }
```

**レビュワーのコメント（原文）**:

🟡 **修正提案** [🔧微修正/S]: イベントハンドラから呼ぶ非同期処理に `try/catch` が無い。ルーターのガードが例外を出すと、未処理の Promise の拒否になる → `router.push` を `try/catch` で囲み、ログに残す。

**コメント要約**: メールアドレスで新規登録したあとのプロフィール編集への遷移で、例外を受け止めていない<br>`GuestCartSignupDialog.vue` の `onSignedIn`<br>ルーターのガードが例外を出すと、未処理の Promise の拒否になる<br>`try/catch` で受け止めてログに残す

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 👤 UX

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: チェックリストの「イベントハンドラから呼ぶ非同期処理に try/catch があるか」に当たる。遷移に失敗してもログインは済んでおり、カート画面に留まるだけなので、ログに残せば足りる。

---

## 評価セッション（2026-12-17 12:35・review-comments-evaluate）

- **評価日時**: 2026-12-17 12:35 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto）
- **ブランチ名**: `dev/2589-cart-quick-signup`
- **PR**: https://github.com/nijuniinc/bokudeli-event-new/pull/2597
- **対象**: 2026-12-17T03:09:32Z 以降のレビュー（レビューされたコミット `3966e0455`）
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 2（レビュー依頼の定型文、Codex の「Didn't find any major issues」）
- **新規 RC なし**
- **補足**: watcher は partial で終わったが、Codex は HEAD をレビューし、指摘なしと返している
