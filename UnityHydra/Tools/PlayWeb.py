"""Run the Unity player on this PC only. Serves only the built Web directory."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, sys, webbrowser, urllib.request, ctypes

web=Path(__file__).resolve().parents[1]/'Web'
class PlayerFiles(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.wasm':'application/wasm','.js':'text/javascript','.data':'application/octet-stream'}
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        self.send_header('X-Hydra-Player','Bay07')
        self.send_header('Cross-Origin-Opener-Policy','same-origin')
        self.send_header('Cross-Origin-Embedder-Policy','require-corp')
        super().end_headers()
    def list_directory(self,path):
        self.send_error(404)
    def log_message(self,*args):pass
def main():
    if not (web/'index.html').is_file(): raise RuntimeError('Unity Web build missing')
    for port in range(8077,8087):
        url='http://127.0.0.1:%d/'%port
        try:
            httpd=ThreadingHTTPServer(('127.0.0.1',port),partial(PlayerFiles,directory=str(web)))
        except OSError:
            try:
                with urllib.request.urlopen(urllib.request.Request(url,method='HEAD'),timeout=.5) as r:
                    if r.headers.get('X-Hydra-Player')!='Bay07':continue
            except OSError:continue
            if '--serve' not in sys.argv:webbrowser.open(url)
            return
        if '--serve' not in sys.argv:webbrowser.open(url)
        with httpd:httpd.serve_forever()
        return
    raise RuntimeError('Ports 8077-8086 unavailable')
if __name__=='__main__':
    try:main()
    except Exception as error:
        if os.name=='nt':ctypes.windll.user32.MessageBoxW(0,str(error),'HYDRA',16)
        else:raise
