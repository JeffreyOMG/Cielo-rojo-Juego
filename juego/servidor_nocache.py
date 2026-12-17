# Servidor local para desarrollo: el navegador SIEMPRE ve los archivos nuevos (js/html/css), pero no vuelve a bajar lo que no cambia.
#   v184: antes todo iba con "no-store" (cada recarga volvía a descargar fuentes, imágenes del menú y voces). Ahora:
#     - código (html/js/css/json): "no-cache" = el navegador pregunta si cambió (si no, responde 304 sin cuerpo) -> siempre actualizado y casi gratis
#     - assets/ (imágenes, fuentes, voces): se guardan 1 día; si cambiás un archivo de assets/, recargá con Ctrl+F5 (o usá LIMPIAR_CACHE_Y_JUGAR.bat)
import sys, http.server, socketserver

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        ruta = self.path.split('?', 1)[0].lower()
        if ruta.startswith('/assets/') and not ruta.endswith(('.html', '.js', '.css', '.json')):
            self.send_header("Cache-Control", "public, max-age=86400")
        else:
            self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()
    def log_message(self, *a):
        pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(("127.0.0.1", port), H) as s:
    print("Servidor local en http://127.0.0.1:%d" % port)
    s.serve_forever()
