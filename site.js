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
document.querySelectorAll('#horses > small, #horses > h2, .card, #about > *, #contacts > *')
  .forEach(element => reveal.observe(element));
const dialogs = [...document.querySelectorAll('dialog')];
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
