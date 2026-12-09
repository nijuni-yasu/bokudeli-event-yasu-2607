#!/usr/bin/env bash
# Issue の ai-go / ai-doing / ai-review ラベルに合わせて、Project の Status 列を動かす。
# クラウドのスケジュールタスクからは Project（GraphQL）を触れないため、列の更新はこのスクリプトが受け持つ。
#
# 必要な環境変数:
#   GH_TOKEN        Project の読み書きができるトークン（classic なら project と repo、fine-grained なら組織の Projects: Read and write）
#   PROJECT_OWNER   Project を持つ組織（例: nijuniinc）
#   PROJECT_NUMBER  Project の番号（例: 28）
#   ISSUE_NODE_ID   対象 Issue の node_id
#   LABELS          Issue に今付いているラベル（カンマ区切り）
#   EVENT_ACTION    labeled / unlabeled
#   EVENT_LABEL     付け外しされたラベル
#   BACKLOG_STATUS  （任意）差し戻すときの列の名前。既定は Backlog（#20 は Todo）
#
# 列の名前は、大文字と小文字を区別せずに探す（#20 は「In Progress」「In Review」のため）。
# 同じスクリプトを、AI-Go を使う各リポジトリの .github/scripts/ に写して使う。正本は nijuni-hq。
set -euo pipefail

has_label() { [[ ",${LABELS}," == *",$1,"* ]]; }

# ラベルから、移す先の列を決める。後ろの段階ほど優先する。
target=""
if has_label ai-review; then
  target="In review"
elif has_label ai-doing; then
  target="In progress"
elif has_label ai-go; then
  target="AI-Go"
elif [[ "${EVENT_ACTION}" == "unlabeled" && ( "${EVENT_LABEL}" == "ai-go" || "${EVENT_LABEL}" == "ai-doing" ) ]]; then
  # 着手せずに ai-go を外した（質問して戻した）とき、または作業できずに ai-doing を外したとき
  target="${BACKLOG_STATUS:-Backlog}"
fi

# ai-review を外したとき（PRを閉じて差し戻したとき）は、列を動かさない。人が決める。
if [[ -z "${target}" ]]; then
  echo "ai-go 系のラベルの変化ではないので、何もしません。"
  exit 0
fi

# Project と Status 列の ID を名前から引く（列の改名や Project の追加に強くするため）
project_json=$(gh api graphql -f query='
  query($owner: String!, $number: Int!) {
    organization(login: $owner) {
      projectV2(number: $number) {
        id
        field(name: "Status") {
          ... on ProjectV2SingleSelectField { id options { id name } }
        }
      }
    }
  }' -f owner="${PROJECT_OWNER}" -F number="${PROJECT_NUMBER}")

project_id=$(jq -r '.data.organization.projectV2.id' <<<"${project_json}")
field_id=$(jq -r '.data.organization.projectV2.field.id' <<<"${project_json}")
option_id=$(jq -r --arg name "${target}" '.data.organization.projectV2.field.options[] | select((.name | ascii_downcase) == ($name | ascii_downcase)) | .id' <<<"${project_json}" | head -n 1)

if [[ -z "${option_id}" ]]; then
  echo "::error::Project ${PROJECT_NUMBER} の Status に「${target}」列がありません。"
  exit 1
fi

# Issue が Project に入っていなければ足す（入っていれば既存の項目の ID が返る）
item_id=$(gh api graphql -f query='
  mutation($project: ID!, $content: ID!) {
    addProjectV2ItemById(input: {projectId: $project, contentId: $content}) { item { id } }
  }' -f project="${project_id}" -f content="${ISSUE_NODE_ID}" -q '.data.addProjectV2ItemById.item.id')

gh api graphql -f query='
  mutation($project: ID!, $item: ID!, $field: ID!, $option: String!) {
    updateProjectV2ItemFieldValue(input: {
      projectId: $project, itemId: $item, fieldId: $field,
      value: {singleSelectOptionId: $option}
    }) { projectV2Item { id } }
  }' -f project="${project_id}" -f item="${item_id}" -f field="${field_id}" -f option="${option_id}" >/dev/null

echo "Project ${PROJECT_NUMBER} の Status を「${target}」にしました。"
