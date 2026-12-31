"""Local workstation launcher. Keep database and keys outside source control."""
import os, secrets, subprocess, sys, webbrowser, time
from http.client import HTTPConnection, HTTPException
from pathlib import Path

root = Path(__file__).resolve().parent
os.chdir(root)
local = root / '.local'
local.mkdir(exist_ok=True)
url = 'http://127.0.0.1:8091/'

def running():
    # Only reuse the local HYDRA server, not any listener on this port.
    conn = HTTPConnection('127.0.0.1', 8091, timeout=1)
    try:
        conn.request('GET', '/api/play/state')
        response = conn.getresponse()
        response.read(64)
        return response.status == 200 and response.getheader('X-Hydra-Play') == 'Bay07'
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()

def secret(name):
    key = local / name
    if not key.exists():
        key.write_text(secrets.token_hex(40), encoding='ascii')
    return key.read_text(encoding='ascii').strip()

def database():
    pg = local / 'node_modules/@embedded-postgres/windows-x64/native/bin'
    if not (pg/'initdb.exe').exists():
        subprocess.run(['npm.cmd','install','--prefix','.local','--ignore-scripts',
                        '@embedded-postgres/windows-x64@17.12.0-beta.19'],check=True)
    data = local / 'pg'
    password = secret('pg-key')
    if not (data/'PG_VERSION').exists():
        subprocess.run([pg/'initdb.exe','-D',data,'-U','hydra','-A','scram-sha-256',
                        '--pwfile',local/'pg-key','--locale=C','-E','UTF8'],check=True)
    ctl = [pg/'pg_ctl.exe','-D',data]
    if subprocess.run(ctl+['status'],stdout=subprocess.DEVNULL).returncode:
        subprocess.run(ctl+['-l',local/'postgres.log','-o','-h 127.0.0.1 -p 55437','start'],check=True)
    os.environ.update(POSTGRES_HOST='127.0.0.1',POSTGRES_PORT='55437',
                      POSTGRES_USER='hydra',POSTGRES_PASSWORD=password,POSTGRES_DB='postgres')

if __name__=='__main__':
    if len(sys.argv) == 1 and running():
        webbrowser.open(url)
        sys.exit(0)
    os.environ.update(DJANGO_SECRET_KEY=secret('django-key'),DJANGO_DEBUG='0')
    if not os.getenv('POSTGRES_HOST'):
        database()
    manage=[sys.executable,'backend/manage.py']
    if sys.argv[1:]:
        sys.exit(subprocess.call(manage+sys.argv[1:]))
    subprocess.run(['npm.cmd','run','build'],check=True)
    subprocess.run(manage+['migrate','--noinput'],check=True)
    server=subprocess.Popen(manage+['runserver','127.0.0.1:8091','--noreload'])
    try:
        for _ in range(100):
            if server.poll() is not None:
                sys.exit(server.returncode)
            if running():
                webbrowser.open(url)
                break
            time.sleep(.1)
        server.wait()
    finally:
        server.terminate()
