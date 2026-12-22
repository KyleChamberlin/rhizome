#!/bin/sh
# mise postinstall for http:openscad. The upstream release is a disk image or an
# AppImage, neither of which mise unpacks; expose the binary as bin/openscad.
set -eu
cd "$MISE_TOOL_INSTALL_PATH"
mkdir -p bin

case "$(uname -s)" in
Darwin)
  mount=$(mktemp -d)
  hdiutil attach -quiet -nobrowse -readonly -mountpoint "$mount" ./*.dmg
  trap 'hdiutil detach -quiet "$mount"' EXIT
  cp -R "$mount"/OpenSCAD*.app OpenSCAD.app
  ln -sf ../OpenSCAD.app/Contents/MacOS/OpenSCAD bin/openscad
  rm ./*.dmg
  ;;
Linux)
  chmod +x ./*.AppImage
  ./*.AppImage --appimage-extract >/dev/null
  ln -sf ../squashfs-root/AppRun bin/openscad
  rm ./*.AppImage
  ;;
esac
