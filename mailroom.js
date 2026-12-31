// Render the visitor's own card here. Hall needs neither a font request nor a copy of the draft.
(async () => {
  'use strict';
  if (parent===window) return;
  const {hall,pending,collect}=postOffice;
  const id=location.hash.slice(1);
  const send=(type,extra={},transfer=[])=>parent.postMessage({type,id,...extra},hall,transfer);
  async function image(src) {
    const img=new Image();
    img.src=src;
    await img.decode();
    return img;
  }
  async function print(text,sentAt) {
    const [paper,seal]=await Promise.all([
      image('assets/props/postcard.webp'),image('assets/hall/rain.svg?v=c6826d6'),
      document.fonts.load('45px Post').catch(()=>{})
    ]);
    const canvas=document.createElement('canvas');
    canvas.width=1710;
    canvas.height=895;
    const c=canvas.getContext('2d');
    c.fillStyle='#ead9b6';
    c.fillRect(0,0,1710,895);
    c.drawImage(paper,0,0);
    c.fillStyle='#393127';
    c.font='italic 51px Georgia,serif';
    ['To my future self','RaineyMisty & Co.','Museum'].forEach((line,i)=>c.fillText(line,1094,475+i*90));
    const date=new Date(sentAt);
    const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
    c.font='bold 32px Georgia,serif';
    c.fillStyle='#813922';
    c.fillText('MUSEUM   ·   '+day,1094,750);
    c.fillStyle='#393127';
    let lines;
    for (let size=46;size>=1;size--) {
      c.font=size+'px Post, KaiTi, serif';
      lines=[''];
      for (const char of text) {
        if (char==='\n') lines.push('');
        else if (c.measureText(lines.at(-1)+char).width>838) lines.push(char);
        else lines[lines.length-1]+=char;
      }
      if (lines.length*size*1.48<=475) {
        lines.forEach((line,i)=>c.fillText(line,86,72+size*(1.1+i*1.48)));
        break;
      }
    }
    c.translate(1351,243);
    c.rotate(-14*Math.PI/180);
    c.globalCompositeOperation='multiply';
    c.drawImage(seal,-154,-154,308,308);
    return createImageBitmap(canvas);
  }
  async function handoff() {
    const card=pending();
    if (!card || card.id!==id) return send('mail-empty');
    const sentAt=card.sentAt || card.until-86400000;
    const bitmap=await print(card.text,sentAt);
    if (pending()?.id!==id) { bitmap.close(); return send('mail-empty'); }
    await new Promise(resolve=>{
      const done=()=>{clearTimeout(timer);removeEventListener('message',accept);resolve();};
      function accept(event) {
        if (event.origin!==hall || event.source!==parent ||
            event.data?.type!=='mail-received' || event.data.id!==id) return;
        collect(id);
        send('mail-complete');
        done();
      }
      const timer=setTimeout(done,10000);
      addEventListener('message',accept);
      send('mail-card',{bitmap,text:card.text,sentAt},[bitmap]);
    });
  }
  try {
    if (navigator.locks) await navigator.locks.request('museum-mail',handoff);
    else await handoff();
  } catch { send('mail-error'); }
})();
