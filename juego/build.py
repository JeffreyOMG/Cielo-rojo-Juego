#!/usr/bin/env python3
# build.py — arma los archivos que carga el juego (carpeta dist/) uniendo los fragmentos y genera INDICE_FUNCIONES.txt.
#
#   historias/<historia>/<capitulo>/mundo/**/*.js       ->  dist/<historia>_<capitulo>_mundo.js
#   historias/<historia>/<capitulo>/trama/**/*.js       ->  dist/<historia>_<capitulo>_trama.js
#   historias/<historia>/<capitulo>/personajes/**/*.js  ->  dist/<historia>_<capitulo>_personajes.js
#   motor/<nombre>/*.js   (carpeta con fragmentos)      ->  dist/motor_<nombre>.js
#
#   historias/<historia>/historia.json                  ->  datos de la historia (título, sinopsis) para el menú
#   historias/<historia>/<capitulo>/capitulo.json       ->  MANIFIESTO del capítulo (título, página, fases, finales, qué personajes previos usa...)
#        todos los manifiestos juntos                   ->  dist/capitulos.js   (lo lee el menú: el motor no tiene ningún capítulo escrito a mano)
#        motor/pagina.tpl.html + cada manifiesto        ->  index.html (cap. 1), capitulo2.html, capitulo3.html... (una página por capítulo)
# Agregar un capítulo = crear su carpeta con capitulo.json + mundo/trama/personajes. No se toca el motor.
#
# Los fragmentos se unen por orden de ruta (01_, 02_, ...). La primera línea de cada fragmento que empieza con
# "// ═══" es solo una etiqueta para humanos: NO pasa al archivo armado, así que lo que corre es exactamente el código.
# Se ejecuta solo al abrir JUGAR_REFUGIO_YA.bat (o a mano: COMPILAR.bat).
import os, re, sys, json, shutil, subprocess

RAIZ = os.path.dirname(os.path.abspath(__file__))
HIST = os.path.join(RAIZ, 'historias')
MOTOR = os.path.join(RAIZ, 'motor')
DIST = os.path.join(RAIZ, 'dist')
TIPOS = ['mundo', 'trama', 'personajes']
DECL = re.compile(r'^(\s*)(?:(?:async\s+)?function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+([A-Za-z_$][\w$]*)|class\s+([A-Za-z_$][\w$]*))')
SEC = re.compile(r'^\s*//\s*(?:[-=]{3,}\s*)(.+?)(?:\s*[-=]{3,})?\s*$')

def leer(p):
    with open(p, 'r', encoding='utf-8', newline='') as f:
        return f.read()

def fragmentos(carpeta):
    out = []
    for dp, dn, fn in os.walk(carpeta):
        dn.sort()
        for f in sorted(fn):
            if f.endswith('.js'):
                out.append(os.path.join(dp, f))
    return sorted(out, key=lambda p: os.path.relpath(p, carpeta).replace(os.sep, '/'))

def sin_etiqueta(txt):
    if txt.startswith('// ═══'):
        i = txt.find('\n')
        return '' if i < 0 else txt[i + 1:]
    return txt

def armar(partes):
    return ''.join(sin_etiqueta(leer(p)) for p in partes)

VERSION_TXT = os.path.join(RAIZ, 'version.txt')
PLANTILLA = os.path.join(MOTOR, 'pagina.tpl.html')

def leer_json(p):
    with open(p, 'r', encoding='utf-8-sig') as f:
        return json.load(f)

def leer_historias():
    """Devuelve (historias, errores). Cada historia: dict de historia.json + 'dir' + 'caps' (manifiestos ordenados por n)."""
    historias, errores = [], []
    if not os.path.isdir(HIST):
        return historias, errores
    for h in sorted(os.listdir(HIST)):
        hd = os.path.join(HIST, h)
        if not os.path.isdir(hd):
            continue
        hj = os.path.join(hd, 'historia.json')
        if not os.path.isfile(hj):
            errores.append('historias/%s/ no tiene historia.json (título y sinopsis para el menú)' % h); continue
        try:
            hist = leer_json(hj)
        except ValueError as e:
            errores.append('historias/%s/historia.json: JSON inválido (%s)' % (h, e)); continue
        hist['dir'] = h
        hist['caps'] = []
        for cdir in sorted(os.listdir(hd)):
            cj = os.path.join(hd, cdir, 'capitulo.json')
            if not os.path.isfile(cj):
                if os.path.isdir(os.path.join(hd, cdir)):
                    errores.append('historias/%s/%s/ no tiene capitulo.json' % (h, cdir))
                continue
            try:
                cap = leer_json(cj)
            except ValueError as e:
                errores.append('historias/%s/%s/capitulo.json: JSON inválido (%s)' % (h, cdir, e)); continue
            for k in ('n', 'titulo'):
                if k not in cap:
                    errores.append('historias/%s/%s/capitulo.json: falta "%s"' % (h, cdir, k))
            cap['dir'] = cdir
            hist['caps'].append(cap)
        ns = [c.get('n') for c in hist['caps']]
        if len(set(ns)) != len(ns):
            errores.append('historias/%s: hay dos capítulos con el mismo "n" (%s)' % (h, ns))
        hist['caps'].sort(key=lambda c: c.get('n', 0))
        for c in hist['caps']:
            for prev in c.get('personajes_previos', []):
                if prev not in [x['dir'] for x in hist['caps']]:
                    errores.append('%s: personajes_previos pide "%s" y no existe' % (c['dir'], prev))
        historias.append(hist)
    historias.sort(key=lambda h: (h.get('orden', 50), h['dir']))
    return historias, errores

def pagina_de(cap):
    return cap.get('pagina') or ('index.html' if cap.get('n') == 1 else 'capitulo%s.html' % cap.get('n'))

def registro_js(historias):
    """dist/capitulos.js: lo mismo que el menú tenía escrito a mano (STORIES, PHASES, ENDINGS...), pero repartido por capítulo."""
    out = []
    for h in historias:
        caps = []
        for c in h['caps']:
            fin = c.get('fin', {})
            caps.append({
                'n': c['n'], 'title': c['titulo'], 'sub': c.get('sub', ''), 'ready': bool(c.get('listo', True)),
                'page': pagina_de(c), 'intro': bool(c.get('intro', False)), 'resume': bool(c.get('reanuda_en_punto_de_control', False)),
                'phases': c.get('fases', {}), 'phaseOrder': c.get('orden_fases', []), 'doneAtPhase': c.get('completa_en_fase'),
                'checkpoints': c.get('puntos_de_control', {}), 'endings': c.get('finales', {}),
                'end': {'delayMs': fin.get('demora_ms', 700), 'canStay': bool(fin.get('permite_seguir', False)), 'stats': fin.get('stats', [])},
            })
        for p in h.get('capitulos_pendientes', []):
            if p['n'] not in [c['n'] for c in caps]:   # cuando el capítulo existe de verdad, el cartel «Próximamente» se retira solo
                caps.append({'n': p['n'], 'title': p['titulo'], 'sub': p.get('sub', ''), 'ready': False})
        caps.sort(key=lambda c: c['n'])
        out.append({'id': h['id'], 'title': h['titulo'], 'tag': h.get('etiqueta', ''), 'blurb': h.get('sinopsis', ''),
                    'locked': bool(h.get('bloqueada', False)), 'chapters': caps})
    return ('// GENERADO por build.py desde historias/*/historia.json y historias/*/*/capitulo.json. NO EDITAR: cambiá el capitulo.json.\n'
            'window.REFUGIO_CAPS = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n')

def generar_paginas(historias, v):
    """Una página HTML por capítulo a partir de motor/pagina.tpl.html. Devuelve la lista de páginas escritas."""
    if not os.path.isfile(PLANTILLA):
        print('Aviso: falta motor/pagina.tpl.html; no se generan páginas.'); return []
    tpl = leer(PLANTILLA)
    tpl = re.sub(r'^<!--.*?-->\s*', '', tpl, count=1, flags=re.S)       # el cartel de la plantilla no pasa a la página
    escritas = []
    for h in historias:
        for c in h['caps']:
            if not c.get('listo', True):
                continue
            def sc(nombre):
                return '<script type="refugio/lazy" src="dist/%s_%s_%s.js?v=%s"></script>' % (h['dir'], c['dir'], nombre, v)
            def hay(cd, tipo):
                return os.path.isfile(os.path.join(DIST, '%s_%s_%s.js' % (h['dir'], cd, tipo)))
            mundo = ['<!-- %s · mundo (armado por build.py desde historias/%s/%s/mundo/) -->' % (c['dir'], h['dir'], c['dir']), sc('mundo')] if hay(c['dir'], 'mundo') else []
            pers = []
            for cd in c.get('personajes_previos', []) + [c['dir']]:
                if hay(cd, 'personajes'):
                    pers.append('<script type="refugio/lazy" src="dist/%s_%s_personajes.js?v=%s"></script>' % (h['dir'], cd, v))
            if pers:
                pers.insert(0, '<!-- personajes: %s -->' % ' + '.join(c.get('personajes_previos', []) + [c['dir']]))
            trama = ['<!-- %s · trama (misiones y eventos) -->' % c['dir'], sc('trama')] if hay(c['dir'], 'trama') else []
            html = (tpl.replace('{{TITULO_PAGINA}}', c.get('titulo_pagina') or ('REFUGIO YA · Capítulo %s · %s' % (c['n'], c['titulo'])))
                       .replace('{{TITULO_INTRO}}', c.get('titulo_intro') or ('CAPÍTULO %s · %s' % (c['n'], c['titulo'].upper())))
                       .replace('{{HISTORIA_ID}}', h['id']).replace('{{N}}', str(c['n'])).replace('{{V}}', v)
                       .replace('{{SCRIPTS_MUNDO}}', '\n'.join(mundo)).replace('{{SCRIPTS_PERSONAJES}}', '\n'.join(pers)).replace('{{SCRIPTS_TRAMA}}', '\n'.join(trama)))
            html = html.replace('\n\n\n', '\n\n')
            pag = pagina_de(c)
            with open(os.path.join(RAIZ, pag), 'w', encoding='utf-8', newline='') as f:
                f.write(html)
            escritas.append(pag)
    return escritas


def main():
    os.makedirs(DIST, exist_ok=True)
    trabajos = []   # (salida, [fragmentos])
    if os.path.isdir(HIST):
        for h in sorted(os.listdir(HIST)):
            for cap in sorted(c for c in os.listdir(os.path.join(HIST, h)) if os.path.isdir(os.path.join(HIST, h, c))) if os.path.isdir(os.path.join(HIST, h)) else []:
                for t in TIPOS:
                    ps = fragmentos(os.path.join(HIST, h, cap, t))
                    if ps:
                        trabajos.append(('%s_%s_%s.js' % (h, cap, t), ps))
    if os.path.isdir(MOTOR):
        for d in sorted(os.listdir(MOTOR)):
            if os.path.isdir(os.path.join(MOTOR, d)):
                ps = fragmentos(os.path.join(MOTOR, d))
                if ps:
                    trabajos.append(('motor_%s.js' % d, ps))
    esperados, errores, indice = set(), [], []
    node = shutil.which('node')
    for nombre, ps in trabajos:
        esperados.add(nombre)
        txt = armar(ps)
        with open(os.path.join(DIST, nombre), 'w', encoding='utf-8', newline='') as f:
            f.write(txt)
        estado = ''
        if node:
            r = subprocess.run([node, '--check', os.path.join(DIST, nombre)], capture_output=True, text=True)
            if r.returncode:
                estado = '  ¡ERROR DE SINTAXIS!'; errores.append((nombre, r.stderr.strip()))
            else:
                estado = '  sintaxis OK'
        print('%-46s %3d fragmentos %7.1f KB%s' % ('dist/' + nombre, len(ps), len(txt) / 1024, estado))
        for p in ps:
            rel = os.path.relpath(p, RAIZ).replace(os.sep, '/')
            for i, ln in enumerate(leer(p).split('\n')):
                m = DECL.match(ln)
                if m and len(m.group(1)) <= 8:
                    nom = m.group(2) or m.group(3) or m.group(4)
                    if len(nom) >= 3:   # evita variables de 1-2 letras ($, el, g...)
                        indice.append((nom, rel, i + 1))
                else:
                    s = SEC.match(ln)
                    if s and len(re.findall(r'[A-Za-zÁÉÍÓÚáéíóú]', s.group(1))) >= 5:
                        indice.append(('[sección] ' + s.group(1).strip(), rel, i + 1))
    historias, errores_man = leer_historias()
    for e in errores_man:
        errores.append(('manifiestos', e))
    if historias and not errores_man:
        esperados.add('capitulos.js')
        with open(os.path.join(DIST, 'capitulos.js'), 'w', encoding='utf-8', newline='') as f:
            f.write(registro_js(historias))
        if node:
            r = subprocess.run([node, '--check', os.path.join(DIST, 'capitulos.js')], capture_output=True, text=True)
            if r.returncode:
                errores.append(('capitulos.js', r.stderr.strip()))
        v = (leer(VERSION_TXT).strip() if os.path.isfile(VERSION_TXT) else '1')
        paginas = generar_paginas(historias, v)
        print('%-46s %3d capítulos  %s' % ('dist/capitulos.js', sum(len(h['caps']) for h in historias), '-> páginas: ' + ', '.join(paginas)))
    for f in os.listdir(DIST):
        if f.endswith('.js') and f not in esperados:
            os.remove(os.path.join(DIST, f))
    with open(os.path.join(RAIZ, 'INDICE_FUNCIONES.txt'), 'w', encoding='utf-8') as f:
        f.write('ÍNDICE AUTOMÁTICO (lo regenera build.py): nombre de función/constante/sección  ->  archivo:línea\n')
        f.write('Buscá con Ctrl+F el nombre que necesitás y mandá SOLO ese archivo.\n\n')
        for nom, rel, ln in sorted(indice, key=lambda x: (x[0].lower(), x[1])):
            f.write('%-44s %s:%d\n' % (nom, rel, ln))
    for nombre, msg in errores:
        print('\n--- ERROR en %s ---\n%s' % (nombre, msg))
    if not trabajos:
        print('No encontré fragmentos. Nada que armar.')
    return 1 if errores else 0

if __name__ == '__main__':
    sys.exit(main())
