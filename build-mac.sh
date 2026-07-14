#!/bin/bash
set -e

APP_NAME="FinançasPro"
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
DIST_DIR="$PROJECT_DIR/dist/mac-arm64"
APP_PATH="$DIST_DIR/$APP_NAME.app"

echo "→ Building $APP_NAME..."
cd "$PROJECT_DIR"
node node_modules/.bin/electron-builder --mac --arm64 2>&1 | grep -E "packaging|building|error|skip|done|⚠|✓|•"

echo ""
echo "→ Removing quarantine attributes..."
xattr -cr "$APP_PATH"

echo "→ Signing entitlements..."
cat > /tmp/fp_entitlements.plist << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>com.apple.security.cs.allow-jit</key><true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/>
  <key>com.apple.security.cs.disable-library-validation</key><true/>
  <key>com.apple.security.cs.allow-dyld-environment-variables</key><true/>
  <key>com.apple.security.get-task-allow</key><true/>
</dict>
</plist>
EOF

# Sign from inside out
echo "→ Signing frameworks..."
find "$APP_PATH/Contents/Frameworks" -name "*.framework" -o -name "*.dylib" | while read f; do
  codesign --force --sign - "$f" 2>/dev/null || true
done

echo "→ Signing helper apps..."
for helper in "FinançasPro Helper" "FinançasPro Helper (GPU)" "FinançasPro Helper (Renderer)" "FinançasPro Helper (Plugin)"; do
  HPATH="$APP_PATH/Contents/Frameworks/${helper}.app"
  if [ -d "$HPATH" ]; then
    xattr -cr "$HPATH"
    codesign --force --sign - --entitlements /tmp/fp_entitlements.plist "$HPATH" 2>&1 | grep -v "^$" || true
  fi
done

echo "→ Signing main binary..."
codesign --force --sign - --entitlements /tmp/fp_entitlements.plist \
  "$APP_PATH/Contents/MacOS/$APP_NAME" 2>&1 | grep -v "^$" || true

echo "→ Signing app bundle..."
codesign --force --sign - --entitlements /tmp/fp_entitlements.plist \
  "$APP_PATH" 2>&1 | grep -v "^$" || true

echo ""
echo "→ Verifying..."
codesign -v "$APP_PATH" 2>&1 && echo "✓ Signature valid" || echo "⚠ Signature issue"

echo ""
echo "→ Copying to Desktop..."
rm -rf ~/Desktop/"$APP_NAME.app"
cp -R "$APP_PATH" ~/Desktop/"$APP_NAME.app"
xattr -cr ~/Desktop/"$APP_NAME.app"

echo ""
echo "→ Creating DMG installer..."
hdiutil create -volname "$APP_NAME" \
  -srcfolder "$APP_PATH" \
  -ov -format UDZO \
  "$PROJECT_DIR/dist/${APP_NAME}-1.0.0-arm64.dmg" 2>&1 | tail -3

echo ""
echo "✅ Done! App at: ~/Desktop/$APP_NAME.app"
echo "   DMG at: $PROJECT_DIR/dist/${APP_NAME}-1.0.0-arm64.dmg"
