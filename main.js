'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const header = $('.mast');
const menu = $('.menu');
const links = all('nav a');
const sections = links.map(link => $(link.hash));

function markPage() {
  header.classList.toggle('solid', scrollY > 36);
  const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .36);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
markPage();
window.addEventListener('scroll', markPage, {passive: true});
window.addEventListener('resize', markPage);

function toggleMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '关闭导航' : '展开导航');
  menu.querySelector('use').setAttribute('href', open ? '#close' : '#menu');
}
menu.onclick = () => toggleMenu(!header.classList.contains('open'));
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

// 留出首屏带宽。直达内页、滚动或选择夜景时立即加载其余画面。
function revealArtwork() {
  const night = $('#night-art');
  if (!night) return;
  night.replaceWith(night.content);
  $('main').classList.remove('first-view');
}
if (location.hash && location.hash !== '#home') revealArtwork();
window.addEventListener('load', revealArtwork, {once:true});
window.addEventListener('scroll', revealArtwork, {once:true, passive:true});

const scenes = all('.scene button');
scenes.forEach(option => {
  option.onclick = () => {
    const night = option.classList.contains('night-option');
    if (night) revealArtwork();
    document.body.classList.toggle('moonlit', night);
    scenes.forEach(button => button.setAttribute('aria-pressed', button === option));
    $('meta[name="theme-color"]').content = night ? '#082e40' : '#f5f3e8';
  };
});

function scatter(container, count) {
  const petals = container.className === 'petals';
  for (let i = 0; i < count; i++) {
    const mote = document.createElement('i');
    const duration = petals ? 13 + Math.random() * 13 : 3 + Math.random() * 5;
    mote.style.setProperty('--x', (petals ? (i + 1) * 116 / count : Math.random() * 30 - 15) + 'vw');
    mote.style.setProperty('--delay', -duration * Math.random() + 's');
    mote.style.setProperty('--time', duration + 's');
    mote.style.setProperty('--size', (5 + Math.random() * 9) + 'px');
    container.append(mote);
  }
}
scatter($('.petals'), 16);

let noticeTimer;
function notify(text) {
  clearTimeout(noticeTimer);
  $('.notice').textContent = text;
  noticeTimer = setTimeout(() => $('.notice').textContent = '', 2400);
}

// A soft bed of filtered rain with small, irregular droplets. No network audio.
let audio;
function rainSound() {
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const rate = context.sampleRate;
  const rain = context.createBuffer(2, rate * 8, rate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = rain.getChannelData(channel);
    let low = 0;
    for (let i = 0; i < samples.length; i++) {
      const n = Math.random() * 2 - 1;
      low = low * .965 + n * .035;
      samples[i] = low * .58 + n * .024;
    }
    for (let i = 0; i < 1300; i++) {
      const start = Math.floor(Math.random() * (samples.length - rate / 8));
      const pitch = (680 + Math.random() * 2800) * Math.PI * 2 / rate;
      const depth = Math.pow(Math.random(), 4) * .078;
      for (let j = 0; j < rate / 14; j++) {
        samples[start + j] += Math.sin(j * pitch * (1 + 2 * j / rate)) * Math.exp(-j * 78 / rate) * depth;
      }
    }
  }
  const source = context.createBufferSource();
  source.buffer = rain;
  source.loop = true;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(.54, context.currentTime + 1.3);
  source.connect(gain).connect(context.destination);
  source.start();
  return context;
}
const sound = $('.sound');
sound.onclick = async () => {
  try {
    const on = sound.getAttribute('aria-pressed') === 'false';
    if (!audio) audio = rainSound();
    if (on) await audio.resume();
    else await audio.suspend();
    sound.setAttribute('aria-pressed', on);
    sound.title = on ? '关闭雨声' : '播放雨声';
    sound.setAttribute('aria-label', sound.title);
    notify(on ? '雨声已开启' : '雨声已关闭');
  } catch {
    notify('当前浏览器无法播放雨声');
  }
};

const tabs = all('[role=tab]');
const screens = all('#screen img');
const narrow = matchMedia('(max-width:760px)');
function orient() {
  $('.steps').setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
}
orient();
narrow.addEventListener('change', orient);
function showStep(index) {
  tabs.forEach((tab, i) => {
    const selected = i === index;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
    screens[i].hidden = !selected;
  });
  $('#screen').setAttribute('aria-labelledby', tabs[index].id);
}
tabs.forEach((tab, index) => {
  tab.onclick = () => showStep(index);
  tab.onkeydown = event => {
    const next = {ArrowDown:index+1, ArrowRight:index+1, ArrowUp:index-1, ArrowLeft:index-1, Home:0, End:tabs.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + tabs.length) % tabs.length;
    showStep(target);
    tabs[target].focus();
  };
});

const services = [
  ['想起家人时，可以为他们新建一份纪念。拍下碑文、整理生平和亲属关系，日后再从纪念记录中找回。', '首页 › 我要纪念 › 线上纪念 › 新建纪念'],
  ['赶不回去时，可以约定到访时间和报酬，请人代为清扫、献花、转达寄语。代办人按要求提交照片和录像，供你核验。', '首页 › 我要纪念 › 代办委托 › 发布委托'],
  ['在「公众纪念」里，缅怀那些曾影响你的人。也许是一段故事，也许是一个一直记在心里的名字。', '首页 › 我的 › 公众纪念'],
  ['给曾经陪你走过一段路的小伙伴留个位置。下次想起它等你回家的样子，可以去「纪念灵宠」看看。', '首页 › 我的 › 纪念灵宠']
];
all('.scroll').forEach((button, i) => {
  button.onclick = () => {
    $('#service .painting').style.setProperty('--x', button.querySelector('.painting').style.getPropertyValue('--x'));
    $('#service-name').textContent = button.textContent.trim();
    $('#service-detail').textContent = services[i][0];
    $('#service-path').textContent = services[i][1];
    $('#service').showModal();
  };
});

all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
});

const link = $('#wechat-open input');
// 微信及移动设备保留原生链接，普通桌面浏览器展示手机扫码入口。
if (matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !/MicroMessenger|Android|Mobile|iPad|iPhone|HarmonyOS/i.test(navigator.userAgent)) {
  all('.launch').forEach(anchor => { anchor.dataset.wechat = ''; });
} else {
  all('.wx-help').forEach(button => { button.hidden = false; });
}
all('[data-wechat]').forEach(button => {
  button.setAttribute('aria-haspopup', 'dialog');
  button.onclick = event => {
    event.preventDefault();
    if ($('#service').open) $('#service').close();
    $('.feedback').textContent = '';
    $('#wechat-open').showModal();
  };
});
link.onclick = () => link.select();
$('#copy').onclick = async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(link.value);
    copied = true;
  } catch {
    link.focus();
    link.select();
    try { copied = document.execCommand('copy'); } catch {}
  }
  $('.feedback').textContent = copied ? '已复制，请粘贴到微信聊天中发送。' : '已选中口令，请长按或按 Ctrl+C 复制。';
};

const message = $('#letter textarea');
const letter = $('#letter');
const words = $('#words');
message.oninput = () => $('#length').textContent = message.value.length;
letter.onsubmit = event => {
  event.preventDefault();
  words.textContent = message.value.trim().replace(/\s+/g, ' ') || '愿这一点灯火，照亮你回家的路。';
  letter.hidden = true;
  $('.lit').hidden = false;
  $('#river-title').textContent = '灯已亮起，愿你安好';
  $('.river').classList.add('blessed');
  scatter($('.sparks'), 31);
  $('#keepsake').focus({preventScroll:true});
};
$('.again').onclick = () => {
  $('.sparks').replaceChildren();
  $('.river').classList.remove('blessed');
  $('.lit').hidden = true;
  letter.hidden = false;
  $('#river-title').textContent = '为想念的人，点一盏灯';
  message.value = words.textContent = '';
  message.oninput();
  message.focus({preventScroll:true});
};

function drawCard(paper, text) {
  const canvas = document.createElement('canvas');
  canvas.width = 852;
  canvas.height = 1846;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(paper, 0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdfa4';
  ctx.font = '600 34px "Xunmeng Song", serif';
  ctx.fillText('清 明 寻 梦', 426, 141);
  ctx.fillRect(385, 183, 82, 2);
  ctx.font = '600 46px "Xunmeng Song", "Songti SC", "SimSun", serif';
  ctx.fillStyle = '#fff5dd';
  const lines = [''];
  for (const char of text) {
    const line = lines.at(-1);
    if (ctx.measureText(line + char).width > 611 && !'，。！？、；”」…'.includes(char)) lines.push(char);
    else lines[lines.length - 1] += char;
  }
  lines.forEach((line, index) => ctx.fillText(line, 426, 475 + (index - (lines.length - 1)/2) * 88, 714));
  ctx.fillStyle = '#e7cb9d';
  ctx.font = '600 26px "Xunmeng Song", serif';
  ctx.fillText('点 灯 寄 思   ·   ' + new Date().toLocaleDateString('zh-CN', {year:'numeric',month:'long',day:'numeric'}), 426, 797);
  return canvas.toDataURL('image/png');
}

const card = $('#print');
$('#keepsake').onclick = async () => {
  try {
    const paper = new Image();
    paper.src = 'assets/moon-mobile.webp';
    await paper.decode();
    const png = drawCard(paper, words.textContent);
    card.querySelector('img').src = png;
    card.querySelector('a').href = png;
    card.showModal();
  } catch {
    notify('图片没有生成，请在网站或单页版中重试');
  }
};
card.onclose = () => {
  card.querySelector('img').removeAttribute('src');
  card.querySelector('a').removeAttribute('href');
};
