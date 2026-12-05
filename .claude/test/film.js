// Steps the Phaser loop by hand and lays captured frames out in a grid. Dev-only test helper.
window.film = async (selector, every, from, to, crop=[60,430,620,400]) => {
  const g = window.game, c = document.querySelector('canvas'); g.loop.stop();
  let t = window.__t = (window.__t || performance.now()); const shots = [];
  const realNow = window.__now ||= Date.now.bind(Date); const base = window.__base ||= realNow() - t; Date.now = () => Math.round(base + t);
  const step = async () => { t += 1000/60; g.step(t, 1000/60); await new Promise(r => { const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0) }) };
  for (let i=0;i<10;i++) await step();
  if (typeof selector === 'function') selector(); else if (selector) document.querySelector(selector).click();
  const start = t; let ended = null;
  for (let i=0; t-start < to; i++) { await step(); const at = t-start;
    if (ended === null && !document.querySelector('[data-busy]')) ended = Math.round(at);
    if (at >= from && Math.floor(at/every) !== Math.floor((at-1000/60)/every)) { const o=document.createElement('canvas'); o.width=crop[2]; o.height=crop[3]; o.getContext('2d').drawImage(c,...crop,0,0,crop[2],crop[3]); shots.push([Math.round(at),o]) } }
  window.__t = t; document.querySelector('#sheet')?.remove();
  const cols=3, o=document.createElement('canvas'); o.id='sheet'; o.width=crop[2]*cols; o.height=crop[3]*Math.ceil(shots.length/cols); const x=o.getContext('2d');
  shots.forEach(([at,s],i)=>{ x.drawImage(s,(i%cols)*crop[2],Math.floor(i/cols)*crop[3]); x.font='30px sans-serif'; x.fillStyle='#c00'; x.fillText(at,(i%cols)*crop[2]+8,Math.floor(i/cols)*crop[3]+30) });
  o.style='position:fixed;left:0;top:0;width:100vw;z-index:99'; document.body.append(o);
  return { ended, shots: shots.length, text: document.querySelector('#room-feedback').textContent, bond: document.querySelector('#bond').textContent };
};
