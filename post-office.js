// Only a mailed card gets a claim number. A draft never crosses origins.
const postOffice = (() => {
  const key='museum.outbox.v1';
  const hall='https://www.raineymisty.com';
  function pending() {
    try {
      const card=JSON.parse(localStorage.getItem(key));
      if (card?.sealed && typeof card.text==='string' && card.text.length<=220 &&
          /^[0-9a-f-]{36}$/.test(card.id) && card.until>Date.now()) return card;
      if (card) localStorage.removeItem(key);
    } catch {}
  }
  function address() {
    const card=pending();
    return hall+'/'+(card ? '#museum-mail='+card.id : '');
  }
  function send(text) {
    if (pending()) return '还有一张待取的明信片，请先去 Hall 取件。';
    try {
      const id=crypto.randomUUID();
      const sentAt=Date.now();
      localStorage.setItem(key,JSON.stringify({id,text,sentAt,sealed:true,until:sentAt+86400000}));
    } catch { return '浏览器无法暂存，明信片仍在物品栏。'; }
  }
  function collect(id) {
    if (pending()?.id===id) localStorage.removeItem(key);
  }
  return {pending,address,send,collect,hall,key};
})();
