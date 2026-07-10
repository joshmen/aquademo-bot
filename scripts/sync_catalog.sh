#!/usr/bin/env bash
# Sincroniza / verifica los espejos del catálogo compartido.
#
#   scripts/sync_catalog.sh          -> verifica que los espejos TS estén al día (exit 1 si no)
#   scripts/sync_catalog.sh --write  -> regenera los espejos TS desde shared/catalog.ts
#
# `api/Services/Catalog.cs` es el espejo en C# y NO se genera desde aquí: se compara a mano.
# Los espejos existen porque admin/ y widget/ se empaquetan con Dockerfiles que solo copian
# su propio directorio, así que no pueden importar desde shared/.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
src="$root/shared/catalog.ts"

# Los espejos solo difieren en la cabecera: 16 líneas en la fuente, 8 en cada espejo.
SRC_HEADER_LINES=16
MIRROR_HEADER_LINES=8

mirror_header() {
  local pkg="$1"
  cat <<EOF
/**
 * Catálogo AquaDemo — ESPEJO GENERADO. No editar aquí.
 *
 * Fuente única: \`shared/catalog.ts\` en la raíz del monorepo. Este archivo es una
 * copia porque \`$pkg/\` se empaqueta con un Dockerfile que solo copia \`$pkg/\`,
 * así que no puede importar fuera de su raíz. Edita \`shared/catalog.ts\` y cópialo
 * de nuevo a los tres espejos (admin, widget, api/Services/Catalog.cs).
 */
EOF
}

status=0
for pkg in admin widget; do
  mirror="$root/$pkg/src/lib/catalog.ts"

  if [ "${1:-}" = "--write" ]; then
    { mirror_header "$pkg"; tail -n "+$((SRC_HEADER_LINES + 1))" "$src"; } > "$mirror"
    echo "escrito  $pkg/src/lib/catalog.ts"
  elif tail -n "+$((MIRROR_HEADER_LINES + 1))" "$mirror" | diff -q - <(tail -n "+$((SRC_HEADER_LINES + 1))" "$src") > /dev/null; then
    echo "ok       $pkg/src/lib/catalog.ts"
  else
    echo "DESFASE  $pkg/src/lib/catalog.ts (corre: scripts/sync_catalog.sh --write)" >&2
    status=1
  fi
done

exit "$status"
