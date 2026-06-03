#!/bin/bash
set -e

# ==================================================
# GitHub Pages デプロイスクリプト
# 使い方: ./deploy.sh <リポジトリ名>
# ==================================================

GITHUB_USER="ske80225-lab"
REPO_NAME="$1"

if [ -z "$REPO_NAME" ]; then
  echo "エラー: リポジトリ名を引数で指定してください"
  echo "使い方: ./deploy.sh <リポジトリ名>"
  exit 1
fi

# --------------------------------------------------
# 1. gh CLI と認証の確認
# --------------------------------------------------
echo ">> gh CLI と認証を確認中..."
if ! command -v gh &> /dev/null; then
  echo "エラー: gh CLI がインストールされていません"
  echo "  brew install gh でインストールしてください"
  exit 1
fi

if ! gh auth status &> /dev/null; then
  echo "エラー: gh CLI が認証されていません"
  echo "  gh auth login で認証してください"
  exit 1
fi
echo "   OK"

# --------------------------------------------------
# 2. .git がなければ git init -b main
# --------------------------------------------------
if [ ! -d ".git" ]; then
  echo ">> git リポジトリを初期化中..."
  git init -b main
  echo "   OK"
else
  echo ">> git リポジトリは既に存在します (スキップ)"
fi

# --------------------------------------------------
# 3. .gitignore がなければ生成
# --------------------------------------------------
if [ ! -f ".gitignore" ]; then
  echo ">> .gitignore を生成中..."
  cat > .gitignore << 'EOF'
.DS_Store
.claude/
EOF
  echo "   OK"
else
  echo ">> .gitignore は既に存在します (スキップ)"
fi

# --------------------------------------------------
# 4. git add . → git commit
# --------------------------------------------------
echo ">> ファイルをステージング中..."
git add .

if git diff --cached --quiet; then
  echo "   コミットするファイルがありません (スキップ)"
else
  echo ">> コミット中..."
  git commit -m "Initial commit"
  echo "   OK"
fi

# --------------------------------------------------
# 5. gh repo create → push
# --------------------------------------------------
echo ">> GitHub リポジトリを作成して push 中..."
if gh repo view "${GITHUB_USER}/${REPO_NAME}" &> /dev/null; then
  echo "   リポジトリは既に存在します。リモートを確認して push します..."
  if ! git remote get-url origin &> /dev/null; then
    git remote add origin "https://github.com/${GITHUB_USER}/${REPO_NAME}.git"
  fi
  git push -u origin main
else
  gh repo create "${REPO_NAME}" --public --source=. --push
fi
echo "   OK"

# --------------------------------------------------
# 6. GitHub Pages を有効化（main ブランチ / root）
# --------------------------------------------------
echo ">> GitHub Pages を有効化中..."
PAGES_RESPONSE=$(gh api \
  --method POST \
  -H "Accept: application/vnd.github+json" \
  "/repos/${GITHUB_USER}/${REPO_NAME}/pages" \
  -f "source[branch]=main" \
  -f "source[path]=/" \
  2>&1) || true

if echo "$PAGES_RESPONSE" | grep -q '"url"'; then
  echo "   OK"
elif echo "$PAGES_RESPONSE" | grep -qi "already enabled\|already exists\|409"; then
  echo "   GitHub Pages は既に有効です (スキップ)"
else
  echo "   注意: Pages の有効化レスポンス: $PAGES_RESPONSE"
fi

# --------------------------------------------------
# 7. 公開 URL を表示
# --------------------------------------------------
echo ""
echo "======================================"
echo "  デプロイ完了!"
echo "  リポジトリ: https://github.com/${GITHUB_USER}/${REPO_NAME}"
echo "  公開 URL:   https://${GITHUB_USER}.github.io/${REPO_NAME}/"
echo "  ※ Pages の反映には数分かかる場合があります"
echo "======================================"
