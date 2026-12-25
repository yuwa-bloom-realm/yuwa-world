// 贈り物ページの共通部品（お名前とリンクは、URLの # のうしろに入ります。ここには保存されません）
window.OKURI = (function(){
  const HOSTS = ['google.com', 'yuwa-bloom-realm.github.io', 'claude.ai', 'canva.com', 'canva.link', 'dropbox.com', 'youtu.be', 'youtube.com'];
  const KEYS = ['compass', 'months', 'letter', 'yuwa', 'app'];
  // 知っている場所の https リンクだけを通す
  function okUrl(u){
    try {
      const x = new URL(String(u || '').trim());
      return x.protocol === 'https:' && HOSTS.some(h => x.hostname === h || x.hostname.endsWith('.' + h)) ? x.href : '';
    } catch (e) { return ''; }
  }
  function pack(o){
    const b = new TextEncoder().encode(JSON.stringify([o.name].concat(KEYS.map(k => o[k] || ''))));
    return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(s){
    try {
      const b = atob(decodeURIComponent(s).replace(/-/g, '+').replace(/_/g, '/'));
      const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
      if (!Array.isArray(a)) return null;
      const o = { name: String(a[0] || '').slice(0, 30) };
      (a.length === 4 ? ['compass', 'letter', 'app'] : KEYS).forEach((k, i) => o[k] = okUrl(a[i + 1]));   // 4つ入りは、はじめのころのリンク
      return o;
    } catch (e) { return null; }
  }
  return { okUrl, pack, unpack, KEYS };
})();
