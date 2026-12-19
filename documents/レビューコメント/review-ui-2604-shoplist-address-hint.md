# ブランチ ui/2604-shoplist-address-hint レビュー記録

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📏 規約 | 🔧 微修正 | S | 住所の案内を作る computed で `t()` を使い、テンプレートの `$t()` と混在していた<br>`user/src/pages/shoplist/index.vue` の `postalcodeHint`<br>規約（同一コンポーネントで t と $t を混在させない）に反する<br>他のページと同じく `const { t: $t } = useI18n()` にそろえた |

---

## 評価セッション（2026-12-19 15:33・shokujii-code-review）

- **評価日時**: 2026-12-19 15:33 JST
- **ブランチ名**: ui/2604-shoplist-address-hint
- **PR**: 未作成
- **Outdated 除外件数**: 該当なし
- **レビュー非該当スキップ件数**: 該当なし
- **重複除外**: なし

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | なし | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📏 規約 | 🔧 微修正 | S | 住所の案内を作る computed で `t()` を使い、テンプレートの `$t()` と混在していた<br>`user/src/pages/shoplist/index.vue` の `postalcodeHint`<br>規約（同一コンポーネントで t と $t を混在させない）に反する<br>他のページと同じく `const { t: $t } = useI18n()` にそろえた |

**識別子**: RC-1（GitHub id: なし・エージェントレビュー）

**レビュワー**: Claude Code（shokujii-code-review）

**指摘箇所**: `user/src/pages/shoplist/index.vue:10`

**該当コード（レビュー時点の diff）**:

```diff
+const { t } = useI18n()
 const { postalCodeValidator } = useValidators()
@@
+/** 郵便番号で場所が見つかったらその住所を、それ以外は入力の案内を欄の下に出す */
+const postalcodeHint = computed(() => {
+  const address = location.value?.address ?? ''
+  return address !== '' ? address : t('shoplist.postalcode_hint')
+})
```

**レビュワーのコメント（原文）**:

🟡 **修正提案** [🔧微修正/S]: `postalcodeHint` で `t()` を使い、同じコンポーネントのテンプレートは `$t()` を使っている（t と $t の混在）→ `const { t: $t } = useI18n()` にして `$t()` にそろえる

**コメント要約**:
住所の案内を作る computed で `t()` を使い、テンプレートの `$t()` と混在していた。
`user/src/pages/shoplist/index.vue` の `postalcodeHint`。
規約（同一コンポーネントで t と $t を混在させない）に反する。
他のページと同じく `const { t: $t } = useI18n()` にそろえた。

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 📏 規約

**変更種別**: 🔧 微修正

**想定工数**: S

**判断理由**: shokujii-code-review のチェックリスト「同一コンポーネント内で `t()` と `$t()` を混在させていないか」に当たる。`login.vue` などと同じ書き方にそろえれば済み、修正方針が一意なので自動修正した。

---

## 評価セッション（2026-12-19 15:40・review-comments-evaluate）

- **評価日時**: 2026-12-19 15:40 JST
- **ブランチ名**: ui/2604-shoplist-address-hint
- **PR**: #2605
- **対象**: 2026-12-19T06:36:08Z 以降のコメント（auto モード。watcher は partial: true で終了したが、Codex のレビューは完了している）
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 3（7862464526 レビュー依頼の定型文、7862465812 Codex Review Summary の状態表、7862480733 Codex 問題なし「Didn't find any major issues」）
- **重複除外**: なし
- **新規 RC なし**

---
