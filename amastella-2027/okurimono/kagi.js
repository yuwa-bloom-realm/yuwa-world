// 鍵つきの贈り物を開ける部品。鍵はリンクの # のうしろにだけあり、ここには置いていません。
window.KAGI = (function(){
  const RE = /^([a-z0-9]{12})\.([\w-]{43})/;
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  function parse(h){ const m = RE.exec(String(h || '').replace(/^#/, '')); return m ? { id: m[1], key: m[2], tag: m[0] } : null; }
  async function open(base, k){
    const key = await crypto.subtle.importKey('raw', b64(k.key), 'AES-GCM', false, ['decrypt']);
    async function get(name){
      const r = await fetch(base + 'hako/' + k.id + '/' + name + '.bin', { cache: 'no-cache' });   // 入れ替えたら、すぐ新しいほうを出す
      if (!r.ok) throw new Error('fetch ' + r.status);
      const d = new Uint8Array(await r.arrayBuffer());
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.subarray(0, 12), additionalData: new TextEncoder().encode(name) }, key, d.subarray(12));
    }
    const box = JSON.parse(new TextDecoder().decode(await get('box')));
    return { box, get };
  }
  return { parse, open };
})();
