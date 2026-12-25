// 贈り物ページの共通部品（お名前とリンクは、URLの # のうしろに入ります。ここには保存されません）
window.OKURI = (function(){
  const HOSTS = ['google.com', 'yuwa-bloom-realm.github.io', 'claude.ai', 'canva.com', 'canva.link', 'dropbox.com', 'youtu.be', 'youtube.com'];
  // 知っている場所の https リンクだけを通す
  function okUrl(u){
    try {
      const x = new URL(String(u || '').trim());
      return x.protocol === 'https:' && HOSTS.some(h => x.hostname === h || x.hostname.endsWith('.' + h)) ? x.href : '';
    } catch (e) { return ''; }
  }
  function pack(o){
    const b = new TextEncoder().encode(JSON.stringify([o.name, o.compass, o.letter, o.app]));
    return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(s){
    try {
      const b = atob(decodeURIComponent(s).replace(/-/g, '+').replace(/_/g, '/'));
      const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
      if (!Array.isArray(a)) return null;
      return { name: String(a[0] || '').slice(0, 30), compass: okUrl(a[1]), letter: okUrl(a[2]), app: okUrl(a[3]) };
    } catch (e) { return null; }
  }
  return { okUrl, pack, unpack };
})();
