const q  = s => document.querySelector(s);
const qa = s => Array.from(document.querySelectorAll(s));
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F = id => { const e = q(`[data-fixed="${id}"]`); return e ? e.textContent.replace(/\s+/g,' ').trim() : ''; };
const V = id => { const e = q('#' + id); return e ? e.value.trim() : ''; };
const J = (...a) => a.map(x => (x || '').trim()).filter(Boolean).join(' ');
const INC = id => { const e = q(`[data-inc="${id}"]`); return e ? e.checked : true; };
const TOG = id => { const e = q(`[data-tog="${id}"]`); return e.classList.contains('on') ? e.dataset.on : e.dataset.off; };
const OPT = g => qa(`[data-group="${g}"].on`).map(e => e.dataset.opt).join(' و ');

function collect(){
  const head = [F('g1'), F('g2')].filter(Boolean);
  const sections = [
    { title: 'صبح', lines: [
      J(F('a1'), V('wake'), F('a2')),
      TOG('breakfast'),
      TOG('shower'),
      OPT('phys')
    ]},
    { title: 'کار و برنامه‌نویسی', lines: [
      INC('code')   ? F('code')   : '',
      INC('design') ? F('design') : '',
      INC('laptop') ? J(F('l1'), V('hours'), F('l2')) : '',
      INC('guitar') ? J(F('gt1'), V('guitar'), F('gt2')) : ''
    ]},
    { title: 'ظهر و بعدازظهر', lines: [
      J(F('lunch1'), V('lunch'), F('lunch2')),
      INC('nap') ? F('nap') : ''
    ]},
    { title: 'تغذیه و ورزش', lines: [
      J(F('pre'), V('pre_v')),
      J(F('mid'), V('mid_v')),
      J(F('post'), V('post_v'))
    ]},
    { title: 'شب', lines: [
      J(F('din1'), V('dinner'), F('din2')),
      J(F('sl1'), V('sleep'), F('sl2'))
    ]}
  ].map(s => ({ title: s.title, lines: s.lines.filter(Boolean) })).filter(s => s.lines.length);
  const ck = qa('.chk').filter(b => b.classList.contains('on'))
    .map(b => F('c-' + b.dataset.chk)).filter(Boolean);
  const close = F('close');
  return { head, sections, ck, close };
}

function render(){
  const { head, sections, ck, close } = collect();
  let html = '';
  if (head[0]) html += `<p class="greet">${esc(head[0])}</p>`;
  if (head[1]) html += `<p class="intro">${esc(head[1])}</p>`;
  html += sections.map(s =>
    `<section class="sec"><h3>${esc(s.title)}</h3>` +
    s.lines.map(t => `<div class="ln">${esc(t)}</div>`).join('') +
    `</section>`).join('');
  if (ck.length) html += `<section class="sec"><h3>تیک‌های امروز</h3><div class="ticks">` +
    ck.map(t => `<div class="tick"><span class="mk">✔</span>${esc(t)}</div>`).join('') +
    `</div></section>`;
  if (close) html += `<div class="close">${esc(close)}</div>`;
  q('#out').innerHTML = html;
}

function plainText(){
  const { head, sections, ck, close } = collect();
  return [
    head.join('\n'),
    sections.map(s => s.lines.join('\n')).join('\n'),
    ck.map(t => '✅ ' + t).join('\n'),
    close
  ].filter(Boolean).join('\n\n');
}

function toast(msg){
  const t = q('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._h);
  toast._h = setTimeout(() => t.classList.remove('show'), 1600);
}

async function copyText(){
  const text = plainText();
  try {
    await navigator.clipboard.writeText(text);
    toast('متن کپی شد ✅');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    toast(ok ? 'متن کپی شد ✅' : 'کپی نشد، متن رو دستی انتخاب کن');
  }
}

document.addEventListener('click', e => {
  const tog = e.target.closest('.tog');
  if (tog) {
    tog.classList.toggle('on');
    tog.textContent = tog.classList.contains('on') ? tog.dataset.on : tog.dataset.off;
  }
  const chip = e.target.closest('.chip');
  if (chip) {
    const was = chip.classList.contains('on');
    chip.classList.toggle('on', !was);
    const group = qa(`[data-group="${chip.dataset.group}"]`);
    if (!was && chip.dataset.excl) group.forEach(x => { if (x !== chip) x.classList.remove('on'); });
    else if (!was) group.filter(x => x.dataset.excl).forEach(x => x.classList.remove('on'));
  }
  const chk = e.target.closest('.chk');
  if (chk) chk.classList.toggle('on');
  if (tog || chip || chk) render();
});

document.addEventListener('input', render);
document.addEventListener('change', render);

q('#copy').addEventListener('click', copyText);

// export the framed card as a PNG (renders it in snapshot look, then restores the view)
async function exportPng(){
  if (typeof html2canvas !== 'function') {
    toast('ابزار ساخت عکس بارگذاری نشد؛ اتصال اینترنت را بررسی کن');
    return;
  }
  const wasSnap = document.body.classList.contains('snap');
  document.body.classList.add('snap');
  const button = q('#png');
  button.disabled = true;
  try {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const canvas = await html2canvas(q('.frame'), {
      scale: Math.min(2, window.devicePixelRatio || 1),
      backgroundColor: null,
      useCORS: true,
      logging: false
    });
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(file => file ? resolve(file) : reject(new Error('PNG encoding failed')), 'image/png');
    });
    const name = 'daily-plan-' + new Date().toISOString().slice(0, 10) + '.png';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('عکس آماده شد؛ دانلود را بررسی کن ✅');
  } catch (e) {
    console.error('PNG export failed:', e);
    toast('ساخت عکس انجام نشد؛ دوباره امتحان کن');
  } finally {
    if (!wasSnap) document.body.classList.remove('snap');
    button.disabled = false;
  }
}
q('#png').addEventListener('click', exportPng);

// snapshot mode: only the framed card is visible; tap outside the frame to go back
q('#snapbtn').addEventListener('click', e => {
  e.stopPropagation();
  document.body.classList.add('snap');
  window.scrollTo(0, 0);
});
document.addEventListener('click', e => {
  if (document.body.classList.contains('snap') && !e.target.closest('.frame')) {
    document.body.classList.remove('snap');
  }
});
q('#reset').addEventListener('click', () => {
  qa('.fld').forEach(i => i.value = '');
  qa('.chip').forEach(c => c.classList.remove('on'));
  qa('.chk').forEach(k => k.classList.add('on'));
  qa('.tog').forEach(t => { t.classList.add('on'); t.textContent = t.dataset.on; });
  qa('.inc').forEach(c => c.checked = c.dataset.inc !== 'nap');
  render();
  toast('روز ریست شد');
});

render();
