#!/usr/bin/env python3
"""贈り物を鍵つきで包む（くろぴ用の道具）
使い方: python3 tsutsumu.py お名前 受け取りリンク compass=羅針盤.pdf months=道しるべ.pdf letter=手紙.pdf yuwa=ゆわ.pdf
hako/ に鍵のかかったファイルができて、最後に渡すリンクが出る。鍵とお名前は、コミットやメモに書かないこと。
必要: poppler-utils, pip install cryptography pillow"""
import sys, os, json, base64, secrets, subprocess, tempfile, glob
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image
TITLE = {'compass': '私の羅針盤', 'months': '12の道しるべ', 'letter': '手紙『2027年の私へ』', 'yuwa': 'ゆわからの手紙'}
FILE = {'compass': '私の羅針盤2027.pdf', 'months': '12の道しるべ2027.pdf', 'letter': '2027年の私へ.pdf', 'yuwa': 'ゆわからの手紙.pdf'}
name, app, pdfs = sys.argv[1], sys.argv[2], dict(a.split('=', 1) for a in sys.argv[3:])
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
bid = ''.join(secrets.choice('abcdefghijkmnpqrstuvwxyz23456789') for _ in range(12))
key = secrets.token_bytes(32); aes = AESGCM(key); out = os.path.join(root, 'hako', bid); os.makedirs(out)
def put(n, data):
    iv = secrets.token_bytes(12); open(os.path.join(out, n + '.bin'), 'wb').write(iv + aes.encrypt(iv, data, n.encode()))
books = {}
for g, path in pdfs.items():
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['pdftoppm', '-r', '144', '-jpeg', '-jpegopt', 'quality=84', path, d + '/p'], check=True)
        pages = []
        for i, f in enumerate(sorted(glob.glob(d + '/p*.jpg')), 1):
            w, h = Image.open(f).size
            t = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), path, '-'], capture_output=True, text=True).stdout
            pages.append({'w': w, 'h': h, 'text': ' '.join(t.split())}); put(f'{g}-{i}', open(f, 'rb').read())
    put(f'{g}-pdf', open(path, 'rb').read()); books[g] = {'title': TITLE[g], 'file': FILE[g], 'pages': pages}
put('box', json.dumps({'name': name, 'app': app, 'books': books}, ensure_ascii=False).encode())
print('https://yuwa-bloom-realm.github.io/yuwa-world/amastella-2027/okurimono/#' + bid + '.' + base64.urlsafe_b64encode(key).decode().rstrip('='))
