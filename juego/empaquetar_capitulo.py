#!/usr/bin/env python3
# empaquetar_capitulo.py — arma un ZIP chico con UN solo capítulo (para pasárselo a la IA sin mandar el proyecto completo).
#
#   python empaquetar_capitulo.py              lista los capítulos disponibles
#   python empaquetar_capitulo.py 2            empaqueta el capítulo 2        (también: cap2_la_plaza)
#   python empaquetar_capitulo.py todos        un zip por cada capítulo
#   python empaquetar_capitulo.py general      el proyecto COMPLETO (motor + todos los capítulos) en un solo zip
#   python empaquetar_capitulo.py todo         general + un zip por capítulo (los 3 de una vez)
#
# El zip queda en paquetes/REFUGIO_<capitulo>_v<versión>.zip y trae, dentro de la carpeta raíz cielo-rojo-3d/:
#   - historias/<historia>/<capitulo>/   (mundo, trama, personajes, capitulo.json, LEEME_CAPITULO.md si existe)
#   - docs/CONTEXTO_IA.md y INDICE_FUNCIONES.txt   (el mapa del motor, para que la IA sepa qué existe sin ver el motor)
#   - LEEME_ESTE_PAQUETE.txt                       (qué es, cómo se devuelve, de qué otro capítulo depende)
# La IA devuelve solo los archivos que tocó, con la misma ruta: se copian encima del proyecto y se abre JUGAR_REFUGIO_YA.bat.
import os, sys, json, zipfile

RAIZ = os.path.dirname(os.path.abspath(__file__))
HIST = os.path.join(RAIZ, 'historias')
SALIDA = os.path.join(RAIZ, 'paquetes')
RAIZ_ZIP = 'cielo-rojo-3d'
EXTRAS = ['docs/CONTEXTO_IA.md', 'INDICE_FUNCIONES.txt']

def version():
    try:
        with open(os.path.join(RAIZ, 'version.txt'), encoding='utf-8') as f:
            return f.read().strip() or '0'
    except OSError:
        return '0'

def capitulos():
    out = []
    for h in sorted(os.listdir(HIST)) if os.path.isdir(HIST) else []:
        for c in sorted(os.listdir(os.path.join(HIST, h))):
            mj = os.path.join(HIST, h, c, 'capitulo.json')
            if os.path.isfile(mj):
                with open(mj, encoding='utf-8-sig') as f:
                    out.append((h, c, json.load(f)))
    return sorted(out, key=lambda t: (t[0], t[2].get('n', 0)))

def archivos(carpeta):
    for dp, dn, fn in os.walk(carpeta):
        dn[:] = sorted(d for d in dn if d != '__pycache__')
        for f in sorted(fn):
            if not f.endswith(('.pyc', '.tmp')):
                yield os.path.join(dp, f)

def leeme(h, c, m, deps, total_kb):
    L = []
    L.append('PAQUETE DEL CAPÍTULO %s · %s   (historia «%s», carpeta historias/%s/%s/)' % (m.get('n'), m.get('titulo'), h, h, c))
    L.append('=' * 90)
    L.append('Qué es: SOLO este capítulo del juego REFUGIO YA (%.0f KB), sin el motor ni los demás capítulos.' % total_kb)
    L.append('')
    L.append('PARA LA IA')
    L.append('  - Leé primero docs/CONTEXTO_IA.md (mapa del motor y reglas de trabajo) y, si existe, LEEME_CAPITULO.md de esta carpeta.')
    L.append('  - INDICE_FUNCIONES.txt lista TODAS las funciones del juego (motor incluido) con archivo:línea. El motor NO viene en este zip:')
    L.append('    si necesitás ver o cambiar algo de motor/, pedile ese archivo al usuario por nombre.')
    L.append('  - Editá solo archivos de historias/%s/%s/. Los fragmentos son partes de un archivo más grande: no cambies nombres ni números.' % (h, c))
    L.append('  - Para algo nuevo, creá un fragmento nuevo con el número siguiente. Devolvé SOLO los archivos que tocaste, con su ruta completa.')
    L.append('  - capitulo.json es el manifiesto: título, página HTML, fases del menú, finales. Si cambiás fases o finales, cambialo ahí (no en el menú).')
    if deps:
        L.append('')
        L.append('DEPENDENCIAS')
        for d in deps:
            L.append('  - Este capítulo reutiliza los personajes de «%s» (se cargan antes que los suyos): sus funciones, p. ej. Characters.makeShadow, existen en tiempo de ejecución.' % d)
            L.append('    Ese capítulo no viene en este zip: si hace falta verlo, pedí historias/%s/%s/personajes/ al usuario.' % (h, d))
    L.append('')
    L.append('PARA EL USUARIO')
    L.append('  Cuando la IA te devuelva archivos: copialos encima de tu proyecto (misma ruta, mismo nombre) y abrí JUGAR_REFUGIO_YA.bat.')
    L.append('  Él arma todo solo (build.py). Si solo querés comprobar errores: COMPILAR.bat. Para empaquetar otro capítulo: EMPAQUETAR_CAPITULO.bat.')
    return '\n'.join(L) + '\n'

def empaquetar(h, c, m):
    os.makedirs(SALIDA, exist_ok=True)
    deps = m.get('personajes_previos', [])
    base = os.path.join(HIST, h, c)
    lista = [(p, os.path.relpath(p, RAIZ).replace(os.sep, '/')) for p in archivos(base)]
    for hname in m.get('herramientas', []):   # pruebas propias del capítulo (capitulo.json > herramientas)
        hp = os.path.join(RAIZ, 'docs', 'herramientas', hname)
        if os.path.isfile(hp):
            lista.append((hp, 'docs/herramientas/' + hname))
        else:
            print('  aviso: capitulo.json pide la herramienta %s y no existe' % hname)
    for e in EXTRAS:
        if os.path.isfile(os.path.join(RAIZ, e)):
            lista.append((os.path.join(RAIZ, e), e))
        else:
            print('  aviso: falta %s (corré build.py primero para generar INDICE_FUNCIONES.txt)' % e)
    kb = sum(os.path.getsize(p) for p, _ in lista) / 1024
    nombre = os.path.join(SALIDA, 'REFUGIO_%s_v%s.zip' % (c, version()))
    with zipfile.ZipFile(nombre, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p, rel in lista:
            z.write(p, RAIZ_ZIP + '/' + rel)
        z.writestr(RAIZ_ZIP + '/LEEME_ESTE_PAQUETE.txt', leeme(h, c, m, deps, kb))
    print('%-34s %3d archivos  %6.0f KB  ->  %s  (%.0f KB comprimido)' % (c, len(lista) + 1, kb, os.path.relpath(nombre, RAIZ), os.path.getsize(nombre) / 1024))
    for d in deps:
        print('    ojo: usa los personajes de «%s»; ese capítulo tiene que estar en tu proyecto (ya lo está si copiás encima).' % d)

def general():
    """Zip con TODO el proyecto (motor, assets, todos los capítulos, herramientas). Excluye paquetes/ y basura."""
    os.makedirs(SALIDA, exist_ok=True)
    nombre = os.path.join(SALIDA, 'REFUGIO_GENERAL_v%s.zip' % version())
    n = 0
    with zipfile.ZipFile(nombre, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for dp, dn, fn in os.walk(RAIZ):
            dn[:] = sorted(d for d in dn if d not in ('paquetes', '__pycache__', '.git', 'node_modules'))
            for f in sorted(fn):
                if f.endswith(('.pyc', '.tmp')):
                    continue
                p = os.path.join(dp, f)
                z.write(p, RAIZ_ZIP + '/' + os.path.relpath(p, RAIZ).replace(os.sep, '/'))
                n += 1
    print('%-34s %3d archivos  ->  %s  (%.0f KB comprimido)' % ('GENERAL', n, os.path.relpath(nombre, RAIZ), os.path.getsize(nombre) / 1024))

def main(args):
    cs = capitulos()
    if not cs:
        print('No encontré capítulos (historias/*/*/capitulo.json).'); return 1
    if not args:
        print('Capítulos disponibles:')
        for h, c, m in cs:
            print('  %s  ·  %-22s %s%s' % (m.get('n'), c, m.get('titulo'), '' if m.get('listo', True) else '  (no listo)'))
        print('\nUso: python empaquetar_capitulo.py <número | carpeta | todos | general | todo>')
        return 0
    q = args[0].strip().lower()
    if q in ('general', 'todo'):
        general()
        if q == 'general':
            return 0
        q = 'todos'
    elegidos = cs if q == 'todos' else [t for t in cs if q == t[1].lower() or q == str(t[2].get('n'))]
    if not elegidos:
        print('No encontré el capítulo «%s». Corré sin argumentos para ver la lista.' % args[0]); return 1
    for h, c, m in elegidos:
        empaquetar(h, c, m)
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
