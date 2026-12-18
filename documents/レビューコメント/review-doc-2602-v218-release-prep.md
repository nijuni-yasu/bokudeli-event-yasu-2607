# ブランチ doc/2602-v218-release-prep レビュー記録

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4972334763 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | リリース前ゲートが、本番 push 後の GATE-10 まで求めている<br>手順書のフェーズ 0-2（テスト項目書の GATE）<br>本番に出す前に本番の結果が要る、循環した手順になる<br>0-2 を GATE-01〜09 にし、GATE-10 は C-1 で扱うよう直した |
| [x] | RC-2 | 4972334748 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | ロールバックの注意点が、v2.17 に無い Deploy pipeline を前提にしている<br>手順書のロールバック節<br>v2.17 では個別の workflow が独立して走るので、Hosting だけ先に戻る。pipeline の re-run もできない<br>個別 workflow の確認と再実行、Function 削除の時期を書き直した |
| [x] | RC-3 | 4972334757 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | ロールバックで Rules が「自動では戻らない」と書いたが、実際は自動で戻る<br>手順書のロールバック節の firestore.rules の項<br>予約申請後の固定と is_approved の保護が外れることを、運用者が見落とす<br>自動で戻ることと、Rules だけ v2.18 に残す方法を書いた |

---

## 評価セッション（2026-12-18 12:10・review-comments-evaluate）

- **評価日時**: 2026-12-18 12:10 JST
- **評価者**: Claude Code（`/review-comments-evaluate` auto モード）
- **ブランチ名**: `doc/2602-v218-release-prep`
- **PR**: #2603
- **Outdated 除外件数**: 0
- **レビュー非該当スキップ件数**: 3（7828650224 レビュー依頼の定型文、7828651876 Codex の状態サマリ、6404033634 Codex のレビュー本文の定型文）
- **重複除外**: なし

### RC 一覧（サマリ）

| 対応 | RC | GitHub id | 評価 | ステータス | PRスコープ | ラベル | 種別 | 工数 | 要約 |
|:----:|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| [x] | RC-1 | 4972334763 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | リリース前ゲートが、本番 push 後の GATE-10 まで求めている<br>手順書のフェーズ 0-2（テスト項目書の GATE）<br>本番に出す前に本番の結果が要る、循環した手順になる<br>0-2 を GATE-01〜09 にし、GATE-10 は C-1 で扱うよう直した |
| [x] | RC-2 | 4972334748 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | ロールバックの注意点が、v2.17 に無い Deploy pipeline を前提にしている<br>手順書のロールバック節<br>v2.17 では個別の workflow が独立して走るので、Hosting だけ先に戻る。pipeline の re-run もできない<br>個別 workflow の確認と再実行、Function 削除の時期を書き直した |
| [x] | RC-3 | 4972334757 | 🟡 修正提案 | ✅ 対応済み | 📌 スコープ内 | 📑 仕様書 | 📄 ドキュメントのみ | S | ロールバックで Rules が「自動では戻らない」と書いたが、実際は自動で戻る<br>手順書のロールバック節の firestore.rules の項<br>予約申請後の固定と is_approved の保護が外れることを、運用者が見落とす<br>自動で戻ることと、Rules だけ v2.18 に残す方法を書いた |

---

**識別子**: RC-1（GitHub id: 4972334763）

**レビュワー**: Codex（chatgpt-codex-connector[bot]）

**指摘箇所**: `documents/デプロイ手順/デプロイ手順_v2.18_261224.md:95`

**該当コード（レビュー時点の diff）**:

```diff
…（diff 先頭省略・16 行）
+
+---
+
+## 本リリースの主な変更
+
+業態・席プラン（#537）は**含まない**。v2.19 で出す（[17_業態と料金改定の実装・リリース計画.md](../04_飲食店向け/17_業態と料金改定の実装・リリース計画.md)）。
+
+| 領域 | 内容 | 参照 |
+| --- | --- | --- |
+| **飲食店一覧と店舗ページ** | `/shoplist`（飲食店一覧）と `/s/**`（店舗ページ）を公開し、店舗からイベント作成を始められる。SEO 用の Function 2 本と Hosting の rewrite を足す | [#963](https://github.com/nijuniinc/bokudeli-event-new/issues/963)（PR #2547） |
+| **受取時刻と注文期限** | 主催者が受取時刻（受取枠の終わり）を指定できる。主催者が注文期限をお店の期限より早められる。予約申請の後は、日時と `partner_id` を Rules で固定する | [#1427](https://github.com/nijuniinc/bokudeli-event-new/issues/1427)、[#1797](https://github.com/nijuniinc/bokudeli-event-new/issues/1797)（PR #2539 / #2541 を含む #2542） |
+| **イベント管理の概要** | 概要タブを 2 カラムにし、設定内容の一覧を出す | [#2529](https://github.com/nijuniinc/bokudeli-event-new/issues/2529)、[#2549](https://github.com/nijuniinc/bokudeli-event-new/issues/2549) |
+| **飲食店の選択と営業時間** | 注文できない店舗を理由付きで表示する。営業時間の判定を「受取枠が営業時間と少しでも重なる」にそろえ、イベントのコピーも同じ判定にする。受取日時と注文期限の選択欄の初期値とヒント文を直す | [#1534](https://github.com/nijuniinc/bokudeli-event-new/issues/1534)、[#2546](https://github.com/nijuniinc/bokudeli-event-new/issues/2546)、[#2551](https://github.com/nijuniinc/bokudeli-event-new/issues/2551) |
+| **未ログインのカートとその場での登録** | 未ログインでもカートに追加でき、カート画面でメールアドレスとコードで登録・ログインして注文できる | [#2589](https://github.com/nijuniinc/bokudeli-event-new/issues/2589)、[#1716](https://github.com/nijuniinc/bokudeli-event-new/issues/1716)（PR #2597） |
+| **新規登録の名前と画像** | メールで新規登録するときに名前を入力してもらう。ユーザー画像は仮の画像（食べ物のイラスト 30 枚）を自動で入れる。注文完了メールと名札 PDF にも出る | [#2598](https://github.com/nijuniinc/bokudeli-event-new/issues/2598)、[#2584](https://github.com/nijuniinc/bokudeli-event-new/issues/2584)、[#2583](https://github.com/nijuniinc/bokudeli-event-new/issues/2583) |
+| **ログイン** | アプリ内ブラウザでも、メールアドレスとパスコードで登録・ログインできる。SNS 認証をポップアップにし、ブロックされたときだけリダイレクトにする。エンプラ版の手動ログアウトの失敗を直す | [#2599](https://github.com/nijuniinc/bokudeli-event-new/issues/2599)、[#1965](https://github.com/nijuniinc/bokudeli-event-new/issues/1965)、[#2348](https://github.com/nijuniinc/bokudeli-event-new/issues/2348) |
+| **セキュリティ診断の残り** | 名札・チラシ PDF の権限確認、コミュニティ問い合わせの送信者をサーバーで決める、`deleteUserAccount` がエンプラ従業員を拒否、コミュニティの `is_approved` を変えられるのは support だけ、LINE 一斉配信の HTTP 版を削除 | [#2440](https://github.com/nijuniinc/bokudeli-event-new/issues/2440)、[#2441](https://github.com/nijuniinc/bokudeli-event-new/issues/2441)、[#2451](https://github.com/nijuniinc/bokudeli-event-new/issues/2451)、[#2452](https://github.com/nijuniinc/bokudeli-event-new/issues/2452)、[#2433](https://github.com/nijuniinc/bokudeli-event-new/issues/2433)（PR #2522） |
+| **画像** | Storage 画像に `cacheControl` を付け、アルバムと開催内容の画像を 1 年キャッシュにする。`resizeStorageImage` を一時エラーで再試行する | [#2303](https://github.com/nijuniinc/bokudeli-event-new/issues/2303)、[#2518](https://github.com/nijuniinc/bokudeli-event-new/issues/2518) |
+| **その他** | コミュニティ URL がルール外でも設定を保存できる。`stripeWebhook` の例外に Stripe イベント ID を記録する | [#2530](https://github.com/nijuniinc/bokudeli-event-new/issues/2530)、PR #2520（#1968 の調査用） |
+| **CI** | `production` への push で `Deploy pipeline` が Functions → Hosting の順にデプロイする。本番では今回が初回 | [#2202](https://github.com/nijuniinc/bokudeli-event-new/issues/2202)、[#2226](https://github.com/nijuniinc/bokudeli-event-new/issues/2226)、[#2273](https://github.com/nijuniinc/bokudeli-event-new/issues/2273)（PR #2525） |
+
+差分の要点:
+
+- **`firestore.rules`**: 変更あり（予約申請後の日時の固定、`is_approved` の変更は support だけ）。`Deploy firestore` が走る
+- **`firestore.indexes.json` / `storage.rules`**: 差分なし
+- **`firebase.json`**: Hosting に `/shoplist` と `/s/**` の rewrite と、`/shoplist/` → `/shoplist` の 301 を追加
+- **Function の追加**: `handleShopListSeoRequest`、`handleShopSeoRequest`
+- **Function の削除**: `broadcast_event_message_request`（**本番の Functions デプロイの前に、人が手で削除する。A-2**）
+- **スキーマ**: `events` に optional の Timestamp を 3 つ足す（`event_pickup_end_datetime`、`event_shop_deadline_datetime`、`event_organizer_deadline_datetime`）。必須にした項目は無く、Firestore の migration は不要。`users.user_image_url` に `preset:{key}` の形の値が入るようになる
+- **Secret・環境変数・SendGrid テンプレート**: 追加なし。メールの配達日時と注文期限の文面はコードで組み立てる
+- **`package.json` / `package-lock.json`**: 依存の差分なし（B-1 で version だけ変える）
+
+### スコープ外（本リリースでは実施しない）
+
+- 業態・席プラン（#2559、#2562〜#2565）。v2.19 で出す
+- 固定パス画像（cover / icon）の 1 年キャッシュ（#2526）。1 時間のまま
+- 本番で `stripeWebhook` が 500 を返す件の原因の修正（#1968）。今回はログの追加だけ
+- SendGrid のクリックトラッキングでリンクが http になる件（#2533）
+- メンテナンスモード、Terraform
+
+---
+
+## 実行順序の要点
+
+```text
+[0 ゲート] development の Deploy pipeline / Deploy firestore が success
+  → テスト項目書の GATE がすべて Pass
+
+[A 事前] Firestore の手動バックアップ
+  → 本番の broadcast_event_message_request を手で削除
+
+[B 当日（夜）] release/2.18.0 を development にマージ
+  → マージ後 HEAD にタグ v2.18.0
+  → main / production / タグを push（production で本番デプロイ）
+  → Deploy pipeline（Functions → Hosting）と Deploy firestore の success を確認
+
+[C 後] 本番の確認（店舗ページ、ログイン、注文、PDF）
+  → Storage の cacheControl の backfill（task 0050）
+  → 当日と翌朝のエラーとログ
+```
+
+| バッチ | 実行タイミング |
+| --- | --- |
+| `bokudeli-event-batch` task 0050（既存 Storage 画像の `cacheControl`） | **本番の Hosting デプロイの後**（C-3）。アルバムの URL にバージョンが付く前に 1 年にすると、差し替えが反映されなくなるため |
+
+---
+
+## フェーズ 0：Go / No-Go（リリース前ゲート）
+
+対象コードは development に入っている。バージョン PR は `package.json` / `package-lock.json` の番号だけを変える。
+
+### 0-1. development のデプロイ
+
+- [x] `Deploy pipeline`（`bc5ffc6b4`。2026-12-17 18:30 JST 開始、success）
+- [x] `Deploy firestore`（`35e51e243`。2026-12-05 success。以降 `firestore.rules` の変更なし）
+- [ ] development の Cloud Functions に `handleShopListSeoRequest` / `handleShopSeoRequest` があり、`broadcast_event_message_request` が無い（`firebase functions:list --project bokudeli-event-test`）
+
+### 0-2. テスト項目書
+
+- [ ] [v2.18_テスト項目書.md](../テスト方針・テスト項目書/v2.18/v2.18_テスト項目書.md) の GATE がすべて Pass（AI 先行の確認と、人の確認の両方）
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  リリース前ゲートから本番デプロイ後の確認を除外する**

🟡 修正提案：フェーズ 0 で GATE を「すべて Pass」にすることを要求していますが、テスト項目書の GATE-10 は「production push 後、§17（本番の確認）が Pass」です。このままでは、本番 push に進むために本番 push 後の結果が必要になる循環した手順です。事前条件を GATE-01〜09 に限定し、GATE-10 はフェーズ C の完了条件として扱ってください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**:

- リリース前ゲートが、本番 push 後の GATE-10 まで求めている
- 手順書のフェーズ 0-2（テスト項目書の GATE）
- 本番に出す前に本番の結果が要る、循環した手順になる
- 0-2 を GATE-01〜09 にし、GATE-10 は C-1 で扱うよう直した

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 📑 仕様書

**変更種別**: 📄 ドキュメントのみ

**想定工数**: S

**判断理由**: 指摘どおり。項目書の GATE-10 は production push 後の確認で、フェーズ 0 の条件に入れると循環する。0-2 を GATE-01〜09 に限り、C-1 で §17 と GATE-10 を確かめるよう直した。文書だけの修正で、📌 + S + 📄 のため自動修正した

---

**識別子**: RC-2（GitHub id: 4972334748）

**レビュワー**: Codex（chatgpt-codex-connector[bot]）

**指摘箇所**: `documents/デプロイ手順/デプロイ手順_v2.18_261224.md:261`

**該当コード（レビュー時点の diff）**:

```diff
…（diff 先頭省略・182 行）
+
+| Workflow | 発火理由 | 確認 |
+| --- | --- | --- |
+| Deploy pipeline | `production` への push。本番では初回のため、比較元は push 前の SHA（`v2.17.0`） | `plan` → Functions → Hosting 4 本（user / partner / enterprise / support）。**Functions が success になってから Hosting が出る** |
+| Deploy firestore | `firestore.rules` | success |
+| Deploy storage / terms | 発火しない | `storage.rules` と terms は無変更 |
+
+- [ ] `Deploy pipeline` の Functions が success（完了時刻: ＿＿＿＿）
+- [ ] `Deploy pipeline` の Hosting 4 本が success（完了時刻: ＿＿＿＿）。失敗したら、その job を re-run する
+- [ ] `Deploy firestore` が success
+- [ ] Functions が orphan で abort したら、A-2 が済んでいるかを確かめ、削除してから re-run する
+
+`resizeStorageImage` に `retry: true` を足したため、初回デプロイで failure policy の確認が出る。CI の関数名指定の `--force` で通る（PR #2519）。
+
+---
+
+## フェーズ C：デプロイ後
+
+### C-1. 本番の確認
+
+テスト項目書の「本番の確認」の節を、本番（https://shokujii.jp）で行う。要点:
+
+- [ ] Cloud Functions に `handleShopListSeoRequest` / `handleShopSeoRequest` がある（asia-northeast1）。`broadcast_event_message_request` が無い
+- [ ] `/shoplist` と、店舗ページ 1 件（`/s/...`）が表示される。`/shoplist/` が `/shoplist` に 301 で移る
+- [ ] 既存アカウントでログインし、既存の注文履歴が出る
+- [ ] 主催者のイベント管理の概要タブが 2 カラムで、設定内容が出る
+- [ ] 名札 PDF を、管理しているイベントで取得できる
+- [ ] `package.json` の version が 2.18.0 である
+
+### C-2. Firestore Rules
+
+- [ ] Firebase Console の Rules の公開日時が、B-3 の `Deploy firestore` の時刻である
+
+### C-3. Storage の cacheControl の backfill（#2303。人が実行する）
+
+`bokudeli-event-batch` の `docs/0050_storage_cache_control.md` に従う。**B-3 の Hosting が success になってから**始める（アルバムの URL にバージョンが付く前に 1 年にすると、差し替えが反映されなくなる）。対象はアルバム・開催内容の画像・ユーザーアイコン・エンタープライズのロゴで、`cacheControl` だけを書き換える。
+
+- [ ] dry run の件数を記録した（対象 ＿＿＿＿ 件）
+- [ ] 本実行の失敗が 0
+- [ ] check で残件 0
+- [ ] #2303 の完了条件にチェックを入れた
+
+### C-4. エラーとログ（デプロイ当日と翌朝）
+
+- [ ] デプロイ後 1 時間、Cloud Logging の ERROR が普段より増えていない（`/gcp-logging-error-analysis` で確認できる）
+- [ ] `reportClientError` に、ログイン（ポップアップのブロック、パスコード）と、カートの呼び直しのエラーが増えていない
+- [ ] Firestore の `PERMISSION_DENIED` が、イベントの保存で増えていない（Rules の変更による）
+- [ ] 翌朝の `storageBackupDaily` / `firestoreExportDaily` が success
+
+### C-5. 様子見
+
+- [ ] 主催者から「イベントを保存できない」という問い合わせが無い（予約申請後に日時を変えられないのは仕様）
+- [ ] 参加者から「ログインできない」「カートの中身が消えた」という問い合わせが無い
+- [ ] 店舗ページが Search Console に出始めた（数日〜数週間かかる）
+
+### C-6. 終了
+
+- [ ] 関係者へ完了を共有した
+- [ ] マイルストーン v2.18 の Issue がすべて閉じている。閉じたら、マイルストーン v2.18 を閉じる
+
+---
+
+## ロールバック
+
+戻す先は **`v2.17.0`**。手順の正本は [デプロイ手順.md](./デプロイ手順.md) のロールバック節。
+
+```bash
+git fetch origin --tags
+git branch -f production v2.17.0
+git branch -f main v2.17.0
+git push origin production --force-with-lease
+git push origin main --force-with-lease
+```
+
+- [ ] 問題が出たときだけ実施する。`v2.18.0` タグは削除しない
+- [ ] `development` は戻さない
+
+注意点:
+
+- **Functions を戻すと、そのままでは `Deploy pipeline` が失敗し、Hosting も戻らない。** v2.17 の `index.ts` に無い `handleShopListSeoRequest` / `handleShopSeoRequest` が本番に残り、orphan の確認で abort する。人が先に次を実行してから、失敗した job を re-run する
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  ロールバック先の独立したデプロイ構成に合わせて手順を修正する**

🟡 修正提案：記載された戻し先 `v2.17.0`（`2067b33d1`）には `.github/workflows/deploy_pipeline.yml` がなく、同コミットの `deploy_functions.yml` と `deploy_user.yml` などはそれぞれ `production` への push で独立して起動します。そのため、ロールバック時には Functions の失敗を待たずに Hosting が戻る可能性があり、ここで案内している「失敗した pipeline の job を re-run」も実行できません。障害対応中に新旧の Functions・画面が混在するため、v2.17 の workflow 構成を前提に、削除のタイミングと個別 workflow の確認・再実行手順を記載してください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**:

- ロールバックの注意点が、v2.17 に無い Deploy pipeline を前提にしている
- 手順書のロールバック節
- v2.17 では個別の workflow が独立して走るので、Hosting だけ先に戻る。pipeline の re-run もできない
- 個別 workflow の確認と再実行、Function 削除の時期を書き直した

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 📑 仕様書

**変更種別**: 📄 ドキュメントのみ

**想定工数**: S

**判断理由**: 指摘どおり。`git show v2.17.0` で、v2.17.0 に `deploy_pipeline.yml` が無く、`deploy_functions.yml` / `deploy_user.yml` などが `production` への push で個別に起動することを確かめた。push の直前に `handleShop*` を削除すること、workflow ごとに結果を見て re-run または手動実行することを書いた。📌 + S + 📄 のため自動修正した

---

**識別子**: RC-3（GitHub id: 4972334757）

**レビュワー**: Codex（chatgpt-codex-connector[bot]）

**指摘箇所**: `documents/デプロイ手順/デプロイ手順_v2.18_261224.md:269`

**該当コード（レビュー時点の diff）**:

```diff
…（diff 先頭省略・190 行）
+- [ ] `Deploy pipeline` の Hosting 4 本が success（完了時刻: ＿＿＿＿）。失敗したら、その job を re-run する
+- [ ] `Deploy firestore` が success
+- [ ] Functions が orphan で abort したら、A-2 が済んでいるかを確かめ、削除してから re-run する
+
+`resizeStorageImage` に `retry: true` を足したため、初回デプロイで failure policy の確認が出る。CI の関数名指定の `--force` で通る（PR #2519）。
+
+---
+
+## フェーズ C：デプロイ後
+
+### C-1. 本番の確認
+
+テスト項目書の「本番の確認」の節を、本番（https://shokujii.jp）で行う。要点:
+
+- [ ] Cloud Functions に `handleShopListSeoRequest` / `handleShopSeoRequest` がある（asia-northeast1）。`broadcast_event_message_request` が無い
+- [ ] `/shoplist` と、店舗ページ 1 件（`/s/...`）が表示される。`/shoplist/` が `/shoplist` に 301 で移る
+- [ ] 既存アカウントでログインし、既存の注文履歴が出る
+- [ ] 主催者のイベント管理の概要タブが 2 カラムで、設定内容が出る
+- [ ] 名札 PDF を、管理しているイベントで取得できる
+- [ ] `package.json` の version が 2.18.0 である
+
+### C-2. Firestore Rules
+
+- [ ] Firebase Console の Rules の公開日時が、B-3 の `Deploy firestore` の時刻である
+
+### C-3. Storage の cacheControl の backfill（#2303。人が実行する）
+
+`bokudeli-event-batch` の `docs/0050_storage_cache_control.md` に従う。**B-3 の Hosting が success になってから**始める（アルバムの URL にバージョンが付く前に 1 年にすると、差し替えが反映されなくなる）。対象はアルバム・開催内容の画像・ユーザーアイコン・エンタープライズのロゴで、`cacheControl` だけを書き換える。
+
+- [ ] dry run の件数を記録した（対象 ＿＿＿＿ 件）
+- [ ] 本実行の失敗が 0
+- [ ] check で残件 0
+- [ ] #2303 の完了条件にチェックを入れた
+
+### C-4. エラーとログ（デプロイ当日と翌朝）
+
+- [ ] デプロイ後 1 時間、Cloud Logging の ERROR が普段より増えていない（`/gcp-logging-error-analysis` で確認できる）
+- [ ] `reportClientError` に、ログイン（ポップアップのブロック、パスコード）と、カートの呼び直しのエラーが増えていない
+- [ ] Firestore の `PERMISSION_DENIED` が、イベントの保存で増えていない（Rules の変更による）
+- [ ] 翌朝の `storageBackupDaily` / `firestoreExportDaily` が success
+
+### C-5. 様子見
+
+- [ ] 主催者から「イベントを保存できない」という問い合わせが無い（予約申請後に日時を変えられないのは仕様）
+- [ ] 参加者から「ログインできない」「カートの中身が消えた」という問い合わせが無い
+- [ ] 店舗ページが Search Console に出始めた（数日〜数週間かかる）
+
+### C-6. 終了
+
+- [ ] 関係者へ完了を共有した
+- [ ] マイルストーン v2.18 の Issue がすべて閉じている。閉じたら、マイルストーン v2.18 を閉じる
+
+---
+
+## ロールバック
+
+戻す先は **`v2.17.0`**。手順の正本は [デプロイ手順.md](./デプロイ手順.md) のロールバック節。
+
+```bash
+git fetch origin --tags
+git branch -f production v2.17.0
+git branch -f main v2.17.0
+git push origin production --force-with-lease
+git push origin main --force-with-lease
+```
+
+- [ ] 問題が出たときだけ実施する。`v2.18.0` タグは削除しない
+- [ ] `development` は戻さない
+
+注意点:
+
+- **Functions を戻すと、そのままでは `Deploy pipeline` が失敗し、Hosting も戻らない。** v2.17 の `index.ts` に無い `handleShopListSeoRequest` / `handleShopSeoRequest` が本番に残り、orphan の確認で abort する。人が先に次を実行してから、失敗した job を re-run する
+
+  ```bash
+  firebase functions:delete handleShopListSeoRequest handleShopSeoRequest \
+    --region asia-northeast1 --project bokudeli-event-dev
+  ```
+
+- **`broadcast_event_message_request` は戻る。** v2.17 の `index.ts` にあるため、Functions のデプロイで作り直される（呼び出し元の検証が無い HTTP 版。#2433 の状態に戻る）
+- **`firestore.rules` は自動では戻らない。** `Deploy firestore` は `firestore.rules` の変更でしか走らない。v2.18 の Rules のままでも v2.17 の画面は動くが、戻すときは Actions の `Deploy firestore` を手動実行する。「Use workflow from」で `production`（v2.17.0 に戻したもの）を、environment で `production` を選ぶ（選んだブランチの `firestore.rules` がデプロイされる）
```

**レビュワーのコメント（原文）**:

**<sub><sub>![P2 Badge](https://img.shields.io/badge/P2-yellow?style=flat)</sub></sub>  ロールバックで Rules も自動的に戻ることを明記する**

🟡 修正提案：この手順で `production` を v2.18 から v2.17 に戻すと、両バージョンで異なる `firestore.rules` も変更対象になります。戻し先 `2067b33d1` の `.github/workflows/deploy_firestore.yml` は `production` への push と `firestore.rules` の変更を発火条件にしているため、Rules は手動実行を待たずに自動デプロイされます。「自動では戻らない」という説明では、予約申請後の固定や `is_approved` の保護も自動的に外れることを運用者が見落とします。自動で戻る前提の確認手順に修正し、Rules を維持したい場合は別の対応が必要であることを明記してください。

Useful? React with 👍 / 👎.

<!-- codex-code-review-finding:v1 -->

**コメント要約**:

- ロールバックで Rules が「自動では戻らない」と書いたが、実際は自動で戻る
- 手順書のロールバック節の firestore.rules の項
- 予約申請後の固定と is_approved の保護が外れることを、運用者が見落とす
- 自動で戻ることと、Rules だけ v2.18 に残す方法を書いた

**評価**: 🟡 修正提案

**ステータス**: ✅ 対応済み

**PRスコープ**: 📌 スコープ内

**ラベル**: 📑 仕様書

**変更種別**: 📄 ドキュメントのみ

**想定工数**: S

**判断理由**: 指摘どおり。v2.17.0 の `deploy_firestore.yml` も `production` への push と `firestore.rules` の変更で発火する。ロールバックの push では Rules に差分があるので、自動で v2.17 の Rules に戻る。保護が外れることと、`Deploy firestore` を `development` から手動実行して v2.18 の Rules に戻す方法を書いた。📌 + S + 📄 のため自動修正した
