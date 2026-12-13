# ブランチ dev/2584-temp-profile レビュー記録

**記載方針**: レビュワーのコメントは原文のまま記録する。評価・ステータスは `/review-comments-evaluate` と `/shokujii-code-review` の共通区分に従う。

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4902307608 | 🟡 修正提案 | 📤 #2583 別Issue化 | 📤 スコープ外 | 👤 UX | 🆕 新機能 | M | 仮の画像30枚がまだ無く、新規登録した人の画像は既定のアイコンになる<br>`common/src/utils/buildThumbnailsLinks.ts` が返す `avatar-presets/` の URL<br>注文完了メールでは画像がリンク切れになる。本 PR だけを本番に出すと起きる<br>画像は既存の #2583 で作る。本番には #2583 と一緒か、その後に出す |

---

## 評価セッション（2026-12-13 13:24・review-comments-evaluate）

- **評価日時**: 2026-12-13 13:24 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto モード）
- **ブランチ名**: `dev/2584-temp-profile`
- **PR**: #2595（対象 HEAD: 1499cf947）
- **REVIEW_REQUEST_SINCE**: 2026-12-13T04:18:58Z
- **partial**: true（監視スクリプトの判定。実際には Codex が 1499cf947 のレビューを完了し、指摘なしと返している）
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 3
  - 7665791900: レビュー依頼の定型文（手順 12）
  - 7665793077: Codex Review Summary（状態表示のみ）
  - 7665825674: Codex「Didn't find any major issues」（問題なしのみ）
- **重複除外**: なし
- **新規 RC なし**

---

## 評価セッション（2026-12-13 17:04・review-comments-evaluate）

- **評価日時**: 2026-12-13 17:04 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto モード）
- **ブランチ名**: `dev/2584-temp-profile`
- **PR**: #2595（対象 HEAD: ba9ad9313）
- **REVIEW_REQUEST_SINCE**: 2026-12-13T08:00:13Z（RC-1 は前回のセッションの後、2026-12-13T04:27:35Z に ec95466f5 へ投稿されたもの。未評価だったのでここで評価する）
- **partial**: true（監視スクリプトの判定。実際には Codex が ba9ad9313 のレビューを完了し、指摘なしと返している）
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 3
  - 7668597298: レビュー依頼の定型文
  - 7668619166: Codex「Didn't find any major issues」（ba9ad9313 に対する結果。問題なしのみ）
  - 6317652966: 接続案内だけのレビュー本文（RC-1 の親）
- **重複除外**: なし

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4902307608 | 🟡 修正提案 | 📤 #2583 別Issue化 | 📤 スコープ外 | 👤 UX | 🆕 新機能 | M | 仮の画像30枚がまだ無く、新規登録した人の画像は既定のアイコンになる<br>`common/src/utils/buildThumbnailsLinks.ts` が返す `avatar-presets/` の URL<br>注文完了メールでは画像がリンク切れになる。本 PR だけを本番に出すと起きる<br>画像は既存の #2583 で作る。本番には #2583 と一緒か、その後に出す |

---

**識別子**: RC-1（GitHub id: 4902307608）

**レビュワー**: Codex（chatgpt-codex-connector[bot]）

**指摘箇所**: `common/src/utils/buildThumbnailsLinks.ts:43`

**該当コード（レビュー時点の diff）**:

```diff
@@ -31,12 +34,30 @@ const SIZE_LIST: {
   },
 ]
 
+/**
+ * 仮の画像（`user/public/avatar-presets/`）の URL を作る。
+ * @param appOrigin 画像を配信する user アプリの origin（末尾スラッシュなし）。user アプリの画面では空文字でよい
+ */
+export const buildAvatarPresetLinks = (key: AvatarPresetKey, appOrigin: string): ThumbnailLinks => {
+  const base = `${appOrigin}/avatar-presets/${key}`
+  return { large: `${base}.png`, medium: `${base}_128.png`, small: `${base}_128.png` }
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  プリセット画像を配信できる状態にしてから自動割り当てを有効にする**

このコミットをそのままデプロイすると、仮画像が割り当てられた新規ユーザーの画像は表示できません。対象コミットの全ファイルを検索し、`user/public` とビルド・デプロイ処理も確認しましたが、ここで参照する `avatar-presets/{key}.png` と `{key}_128.png` は存在せず、生成・取得する工程もありません。Functions は既に無条件で `preset:` を保存するため、登録完了画面では「画像を用意しました」と案内しながら既定アイコンになり、注文完了メールの画像もリンク切れになります。画像作成が別 Issue #2583 であっても、必要な画像を同梱するか、画像の配信が完了するまで自動割り当てを無効にしてください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**: 仮の画像30枚がまだ無く、新規登録した人の画像は既定のアイコンになる<br>`common/src/utils/buildThumbnailsLinks.ts` が返す `avatar-presets/` の URL<br>注文完了メールでは画像がリンク切れになる。本 PR だけを本番に出すと起きる<br>画像は既存の #2583 で作る。本番には #2583 と一緒か、その後に出す

**評価**: 🟡 修正提案

**ステータス**: 📤 #2583 別Issue化

**PRスコープ**: 📤 スコープ外

**ラベル**: 👤 UX

**変更種別**: 🆕 新機能

**想定工数**: M

**判断理由**: 指摘のとおり、画像のファイルはこの PR に無い。画像の作成は設計の時点で #2583 に分けてあり（資料20の 8章）、本 PR では扱わない。届くまでの表示は既定のアイコンで、名前の割り当てと注文の流れには影響しない。一方、注文完了メールの画像は表示されず、登録直後の説明文「仮の名前と画像を用意しました。」も画像の部分は事実と合わないので、本番には #2583 と一緒か、その後に出す。PR 本文の「人が確認すべき点」に同じ条件を書いてある。#2583 と #2584 のマイルストーンはどちらも v2.19。

---

## 評価セッション（2026-12-13 17:44・review-comments-evaluate）

- **評価日時**: 2026-12-13 17:44 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto モード）
- **ブランチ名**: `dev/2584-temp-profile`
- **PR**: #2595（対象 HEAD: 7cfca377b）
- **REVIEW_REQUEST_SINCE**: 2026-12-13T08:39:32Z
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 2
  - 7669105690: レビュー依頼の定型文
  - 7669128776: Codex「Didn't find any major issues」（問題なしのみ）
- **重複除外**: 4902307608 → 既存 RC-1、差分なし
- **新規 RC なし**
