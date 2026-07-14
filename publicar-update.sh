#!/bin/bash
# GuiaFin — Publicar nova versão
# Uso: ./publicar-update.sh 1.1.0
# Requer: export GH_TOKEN=ghp_... (ou criar ~/.guiafin-token)

set -e
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

# Ler token de variável de ambiente ou ficheiro local
if [ -z "$GH_TOKEN" ] && [ -f ~/.guiafin-token ]; then
  GH_TOKEN=$(cat ~/.guiafin-token)
fi

if [ -z "$GH_TOKEN" ]; then
  echo "❌ Token não encontrado."
  echo "   Cria o ficheiro: echo 'SEU_TOKEN' > ~/.guiafin-token"
  exit 1
fi

# Versão do argumento ou lê do package.json
if [ -n "$1" ]; then
  NEW_VERSION="$1"
  python3 -c "
import json
with open('package.json','r') as f: p=json.load(f)
p['version']='$NEW_VERSION'
with open('package.json','w') as f: json.dump(p,f,indent=2,ensure_ascii=False)
print('✓ Versão atualizada para $NEW_VERSION')
"
else
  NEW_VERSION=$(python3 -c "import json; print(json.load(open('package.json'))['version'])")
  echo "→ Versão atual: $NEW_VERSION"
fi

echo ""
echo "→ A construir e publicar v$NEW_VERSION..."
node node_modules/.bin/electron-builder --win nsis --x64 --publish always 2>&1 | grep -E "building|uploading|creating|skipped|error" | grep -v "duplicate"

echo ""
echo "→ A publicar release no GitHub..."
sleep 3

DRAFT_ID=$(curl -sk -H "Authorization: token $GH_TOKEN" \
  "https://api.github.com/repos/Wanderson-Scheng/Financas-pro-releases/releases" \
  | python3 -c "
import json,sys
releases=json.load(sys.stdin,strict=False)
drafts=[r for r in releases if r['draft'] and r['tag_name']=='v$NEW_VERSION']
if drafts:
    best=max(drafts, key=lambda r: len(r.get('assets',[])))
    print(best['id'])
    for d in drafts:
        if d['id']!=best['id']: print('DEL:'+str(d['id']))
" 2>/dev/null)

echo "$DRAFT_ID" | grep "^DEL:" | while read line; do
  curl -sk -X DELETE -H "Authorization: token $GH_TOKEN" \
    "https://api.github.com/repos/Wanderson-Scheng/Financas-pro-releases/releases/${line#DEL:}" > /dev/null
done

MAIN_ID=$(echo "$DRAFT_ID" | grep -v "^DEL:" | head -1)

if [ -n "$MAIN_ID" ]; then
  RESULT=$(curl -sk -X PATCH \
    -H "Authorization: token $GH_TOKEN" \
    -H "Content-Type: application/json" \
    --data "{\"draft\":false,\"name\":\"GuiaFin v$NEW_VERSION\"}" \
    "https://api.github.com/repos/Wanderson-Scheng/Financas-pro-releases/releases/$MAIN_ID")

  URL=$(echo "$RESULT" | python3 -c "import json,sys; r=json.load(sys.stdin,strict=False); print(r.get('html_url','erro'))" 2>/dev/null)
  echo ""
  echo "✅ Publicado: $URL"
  echo "   Os clientes Windows recebem o update automaticamente."
else
  echo "⚠️  Release já publicado ou sem alterações."
fi
