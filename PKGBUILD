# Maintainer: Pixileai Team <maintainers@pixileai.gg>
pkgname=pixileai-launcher
pkgver=2.4.0
pkgrel=1
pkgdesc="Modern customizable Minecraft launcher built for Arch Linux with Tauri v2, Rust, React & Tailwind CSS"
arch=('x86_64')
url="https://github.com/Maksim645-cuber/PixileaiLauncher"
license=('MIT')
depends=(
  'webkit2gtk-4.1'
  'gtk3'
  'libayatana-appindicator'
  'librsvg'
  'xdg-utils'
  'java-runtime'
)
makedepends=(
  'base-devel'
  'cargo'
  'rust'
  'nodejs'
  'npm'
)
optdepends=(
  'jre21-openjdk: Recommended Java 21 runtime for Minecraft 1.20.5+ and 1.21.x'
  'jre17-openjdk: Java 17 runtime for Minecraft 1.18–1.20.4'
  'jre8-openjdk: Legacy Java 8 runtime for Minecraft 1.16.5 and older'
  'java-runtime-common: Provides archlinux-java for system JVM switching'
)
options=('!lto')
source=()
sha256sums=()

prepare() {
  local _work="$srcdir/${pkgname}-build"
  rm -rf "$_work"
  mkdir -p "$_work"

  # Copy project into $_work using tar --exclude so makepkg works even when $srcdir is ./src
  tar -C "$startdir" \
    --exclude="./src/${pkgname}-build" \
    --exclude="./src-tauri/target" \
    --exclude="./src-tauri/gen/schemas" \
    --exclude="./node_modules" \
    --exclude="./dist" \
    --exclude="./pkg" \
    --exclude="./.git" \
    --exclude="./*.pkg.tar.*" \
    --exclude="./*.tsbuildinfo" \
    -cf - . | tar -C "$_work" -xf -

  cd "$_work"
  npm ci --no-audit --no-fund
}

build() {
  cd "$srcdir/${pkgname}-build"
  export CARGO_TARGET_DIR="$srcdir/${pkgname}-build/src-tauri/target"
  npm run tauri build -- --no-bundle
}

package() {
  cd "$srcdir/${pkgname}-build"

  # Native Rust + Tauri release binary
  install -Dm755 "src-tauri/target/release/pixileai-launcher" \
    "$pkgdir/usr/bin/pixileai-launcher"

  # Desktop entry
  install -Dm644 "pixileai-launcher.desktop" \
    "$pkgdir/usr/share/applications/pixileai-launcher.desktop"

  # Freedesktop hicolor icon theme sizes
  install -Dm644 "src-tauri/icons/32x32.png" \
    "$pkgdir/usr/share/icons/hicolor/32x32/apps/pixileai-launcher.png"
  install -Dm644 "src-tauri/icons/128x128.png" \
    "$pkgdir/usr/share/icons/hicolor/128x128/apps/pixileai-launcher.png"
  install -Dm644 "src-tauri/icons/256x256.png" \
    "$pkgdir/usr/share/icons/hicolor/256x256/apps/pixileai-launcher.png"
  install -Dm644 "src-tauri/icons/512x512.png" \
    "$pkgdir/usr/share/icons/hicolor/512x512/apps/pixileai-launcher.png"
  install -Dm644 "src-tauri/icons/icon.svg" \
    "$pkgdir/usr/share/icons/hicolor/scalable/apps/pixileai-launcher.svg"

  # License
  install -Dm644 "LICENSE" \
    "$pkgdir/usr/share/licenses/$pkgname/LICENSE"
}
