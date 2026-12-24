const menu = document.querySelector('#menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', event => {
  setMenu(menu.contains(event.target) && menu.getAttribute('aria-expanded') === 'false');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

let scene = document.querySelector('.scene');
const slides = [
  ['rutul', scene.alt, '56% center'],
  ['meadow', 'Три лошади на закатном лугу', 'center 52%'],
  ['dusk', 'Лошади в золотистой дымке', 'center 52%']
];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let slide = 0;
let revision = 0;
let fade;
async function changeScene(direction) {
  const request = ++revision;
  slide = (slide + direction + slides.length) % slides.length;
  const [file, description, position] = slides[slide];
  const next = new Image();
  next.src = 'images/' + file + '.webp';
  next.alt = description;
  next.className = 'scene';
  next.style.objectPosition = position;
  try {
    await next.decode();
  } catch {
    if (request === revision) slide = Number(document.querySelector('.gallery span').textContent) - 1;
    return;
  }
  if (request !== revision) return;
  fade?.finish();
  const previous = scene;
  previous.after(next);
  scene = next;
  document.querySelector('.gallery span').textContent = String(slide + 1).padStart(2, '0');
  document.querySelector('.gallery i').style.setProperty('--progress', (slide + 1) / slides.length * 100 + '%');
  if (reduced.matches) {
    previous.remove();
    return;
  }
  previous.setAttribute('aria-hidden', 'true');
  fade = next.animate([{opacity:0}, {opacity:1}], {duration:680, easing:'ease-in-out'});
  fade.onfinish = () => previous.remove();
}
document.querySelectorAll('.gallery button').forEach((button, index) => {
  button.onclick = () => changeScene(index ? 1 : -1);
});

// Reveal each section once, without hiding content when scripting is unavailable.
const reveal = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    if (reduced.matches) continue;
    const column = target.closest('article')?.offsetLeft || 0;
    target.animate([{opacity:0, translate:'0 26px'}, {opacity:1, translate:'0 0'}], {
      duration:650, delay:Math.round(column / innerWidth * 270),
      easing:'cubic-bezier(.22,.75,.22,1)', fill:'backwards'
    });
  }
}, {threshold:0.04});
document.querySelectorAll('#horses > small, #horses > h2, .card, #about > *, #photos > :not(dialog), #contacts > *')
  .forEach(element => reveal.observe(element));
const dialogs = [...document.querySelectorAll('article dialog')];
function showHorse(index) {
  const dialog = dialogs[index];
  const previous = dialogs.find(item => item.open);
  if (previous === dialog) return;
  if (previous) {
    previous.classList.add('switching');
    previous.close();
    dialog.classList.add('switching');
  }
  dialog.showModal();
  if (previous) {
    // Keep the backdrop steady while moving between passports.
    dialog.getBoundingClientRect();
    previous.classList.remove('switching');
    dialog.classList.remove('switching');
    if (!reduced.matches) {
      dialog.querySelector('img').animate([{opacity:.3}, {opacity:1}], {duration:380});
    }
  }
  dialog.scrollTop = 0;
}
dialogs.forEach((dialog, index) => {
  dialog.previousElementSibling.onclick = event => {
    event.preventDefault();
    showHorse(index);
  };
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close();
  };
  dialog.querySelector('.next').onclick = () => {
    showHorse((index + 1) % dialogs.length);
  };
});
function openLinkedHorse() {
  const index = dialogs.findIndex(dialog => '#' + dialog.id === location.hash);
  if (index >= 0) showHorse(index);
}
window.addEventListener('hashchange', openLinkedHorse);
openLinkedHorse();

const root = document.documentElement;
const theme = document.querySelector('#theme');
function syncTheme() {
  theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
}
syncTheme();
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme();
  try { localStorage.setItem('rutul-theme', root.dataset.theme); } catch {}
};

const hero = document.querySelector('#main');
const header = document.querySelector('header');
let pending = false;
function updateScroll() {
  pending = false;
  header.classList.toggle('compact', scrollY > 40);
  const offset = Math.max(0, Math.min(scrollY, hero.offsetHeight));
  hero.style.setProperty('--shift', reduced.matches ? '0px' : offset * 0.18 + 'px');
}
updateScroll();
window.addEventListener('scroll', () => {
  if (!pending) requestAnimationFrame(updateScroll);
  pending = true;
}, {passive:true});
reduced.addEventListener('change', updateScroll);

const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
document.querySelectorAll('article').forEach(article => {
  const card = article.querySelector('.card');
  article.addEventListener('pointermove', event => {
    if (reduced.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
    const rect = article.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.transform = 'perspective(950px) rotateX(' + (-9*y) + 'deg) rotateY(' + (10*x) + 'deg)';
  });
  const reset = () => card.style.removeProperty('transform');
  article.addEventListener('pointerleave', reset);
  article.addEventListener('focusin', reset);
  reduced.addEventListener('change', reset);
});

const viewer = document.querySelector('#viewer');
const frame = viewer.querySelector('img');
const album = [
  ...slides.map(([file, alt]) => ['images/' + file + '.webp', alt]),
  ...Array.from(document.querySelectorAll('.portraits img:first-child, .passport img'),
    img => [img.getAttribute('src'), img.alt])
];
// Keep the portrait between the landscapes and the six club horses.
album.splice(3, 0, album.pop());
let current = 0;
let version = 0;
async function displayPhoto(index) {
  const request = ++version;
  current = (index + album.length) % album.length;
  const [src, alt] = album[current];
  const caption = viewer.querySelector('span');
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    if (request === version) caption.textContent = 'Не удалось загрузить фото';
    return;
  }
  if (request !== version) return;
  frame.src = src;
  frame.alt = alt;
  caption.textContent = (current + 1) + ' / ' + album.length + ' · ' + alt;
  if (!reduced.matches) frame.animate([{opacity:.4,scale:.985},{opacity:1,scale:1}], {duration:280});
}
document.querySelectorAll('[data-photo]').forEach(button => {
  button.onclick = () => {
    viewer.showModal();
    displayPhoto(Number(button.dataset.photo));
  };
});
viewer.querySelectorAll('.viewer-controls button').forEach((button, i) => {
  button.onclick = () => displayPhoto(current + (i ? 1 : -1));
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') displayPhoto(current - 1);
  if (event.key === 'ArrowRight') displayPhoto(current + 1);
});
let start;
frame.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
frame.addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) displayPhoto(current + (dx < 0 ? 1 : -1));
  start = null;
});

const award = document.querySelector('#award');
document.querySelector('#lucky').onclick = () => {
  award.showModal();
  award.scrollTop = 0;
  celebrate();
};
award.addEventListener('click', event => {
  if (event.target === award) award.close();
});

let stopConfetti = () => {};
award.addEventListener('close', () => {
  if (!award.open) stopConfetti();
});
reduced.addEventListener('change', () => {
  if (reduced.matches) stopConfetti();
});

function celebrate() {
  stopConfetti();
  if (reduced.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  // A manual popover paints above the modal without taking focus.
  if (canvas.showPopover) canvas.popover = 'manual';
  award.append(canvas);
  canvas.showPopover?.();
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = w * density;
  canvas.height = h * density;
  ctx.scale(density, density);
  const colors = ['#ffc44d', '#fff3bd', '#e69351', '#43d8aa', '#ffffff', '#f87478'];
  const pieces = Array.from({length: w < 600 ? 76 : 140}, (_, i) => ({
    side: i % 2 ? 1 : -1,
    speed: .1 + Math.random() * .52,
    lift: 1.15 + Math.random() * .65,
    spin: 5 + Math.random() * 12,
    delay: Math.random() * .23,
    size: 5 + Math.random() * 6,
    color: colors[i % colors.length]
  }));
  let frame;
  stopConfetti = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    stopConfetti = () => {};
  };
  const start = performance.now();
  function draw(now) {
    const elapsed = (now - start) / 1000;
    if (!award.open || elapsed > 2.65) return stopConfetti();
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      const t = elapsed - p.delay;
      if (t < 0) continue;
      const x = w / 2 + p.side * Math.min(w, 1200) * (.49 - p.speed * (1 - Math.exp(-1.6*t)));
      const y = h * (.76 - p.lift*t + .84*t*t);
      ctx.save();
      ctx.translate(x + 14 * Math.sin(t*p.spin), y);
      ctx.rotate(p.side*t*p.spin);
      ctx.scale(1, Math.cos(t*p.spin*.7));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size/2, -p.size/4, p.size, p.size/2);
      ctx.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
