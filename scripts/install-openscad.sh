#!/bin/sh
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
  for image in ./*.AppImage; do
    chmod +x "$image"
    "$image" --appimage-extract >/dev/null
  done
  printf '#!/bin/sh\nexec "%s/squashfs-root/AppRun" "$@"\n' "$PWD" >bin/openscad
  chmod +x bin/openscad
  rm ./*.AppImage
  ;;
esac
