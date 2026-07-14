#!/bin/bash
# Build nativo Mac arm64 para GuiaFin
# Usa o binário do Electron já assinado (não re-assina os binários internos)
set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "→ Building app bundle (electron-builder)..."
node node_modules/.bin/electron-builder --mac --arm64 2>&1 | grep -E "packaging|building|error|done|⚠|✓|•" || true

ELECTRON_SRC="node_modules/electron/dist/Electron.app"
BUILDER_ASAR="dist/mac-arm64/GuiaFin.app/Contents/Resources/app.asar"
OUT_APP="/tmp/GuiaFin.app"

echo "→ Building native app from signed Electron binary..."
rm -rf "$OUT_APP"
cp -R "$ELECTRON_SRC" "$OUT_APP"
cp "$BUILDER_ASAR" "$OUT_APP/Contents/Resources/app.asar"
rm -f "$OUT_APP/Contents/Resources/default_app.asar"
cp "icon.icns" "$OUT_APP/Contents/Resources/electron.icns"

/usr/libexec/PlistBuddy -c "Set :CFBundleName GuiaFin" "$OUT_APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName GuiaFin" "$OUT_APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier com.scheng.guiafin" "$OUT_APP/Contents/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleIconFile electron.icns" "$OUT_APP/Contents/Info.plist"

xattr -cr "$OUT_APP"

# Re-assina apenas o bundle exterior (binários internos mantêm assinatura original)
cat > /tmp/fp_entitlements.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key><true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/>
  <key>com.apple.security.cs.disable-library-validation</key><true/>
  <key>com.apple.security.cs.allow-dyld-environment-variables</key><true/>
</dict>
</plist>
EOF

codesign --force --sign - --entitlements /tmp/fp_entitlements.plist \
  --preserve-metadata=flags,runtime,entitlements \
  "$OUT_APP" 2>&1 | tail -1

echo "→ Copying to Desktop..."
rm -rf ~/Desktop/GuiaFin.app
cp -R "$OUT_APP" ~/Desktop/GuiaFin.app
xattr -cr ~/Desktop/GuiaFin.app

echo "→ Creating DMG installer..."
VERSION=$(node -e "console.log(require('./package.json').version)")
DMG_PATH="$PROJECT_DIR/dist/GuiaFin-${VERSION}-arm64.dmg"
rm -f "$DMG_PATH"
hdiutil create -volname "GuiaFin" -srcfolder "$OUT_APP" -ov -format UDZO "$DMG_PATH" 2>&1 | tail -2

echo ""
echo "✅ Done!"
echo "   App: ~/Desktop/GuiaFin.app"
echo "   DMG: $DMG_PATH"
echo ""
echo "   Para instalar: abra o DMG e arraste GuiaFin.app para /Applications"
