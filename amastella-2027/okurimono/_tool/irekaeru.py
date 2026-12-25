#!/usr/bin/env python3
"""包んだ贈り物の中身を1つだけ入れ替える（URLは変わらない）
使い方: python3 irekaeru.py 渡したURL letter=新しい手紙.pdf   （compass / months / letter / yuwa）"""
import sys, os, json, base64, secrets, subprocess, tempfile, glob
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image
bid, k = sys.argv[1].split('#')[1].split('.')[:2]; g, path = sys.argv[2].split('=', 1)
aes = AESGCM(base64.urlsafe_b64decode(k + '=')); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hako', bid)
d = open(out + '/box.bin', 'rb').read(); box = json.loads(aes.decrypt(d[:12], d[12:], b'box'))
def put(n, data):
    iv = secrets.token_bytes(12); open(f'{out}/{n}.bin', 'wb').write(iv + aes.encrypt(iv, data, n.encode()))
for i in range(len(box['books'][g]['pages'])): os.remove(f'{out}/{g}-{i+1}.bin')
pages = []
with tempfile.TemporaryDirectory() as t:
    subprocess.run(['pdftoppm', '-r', '144', '-jpeg', '-jpegopt', 'quality=84', path, t + '/p'], check=True)
    for i, f in enumerate(sorted(glob.glob(t + '/p*.jpg')), 1):
        w, h = Image.open(f).size
        x = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), path, '-'], capture_output=True, text=True).stdout
        pages.append({'w': w, 'h': h, 'text': ' '.join(x.split())}); put(f'{g}-{i}', open(f, 'rb').read())
put(g + '-pdf', open(path, 'rb').read()); box['books'][g]['pages'] = pages
put('box', json.dumps(box, ensure_ascii=False).encode()); print(g, len(pages), 'ページに入れ替えました')
