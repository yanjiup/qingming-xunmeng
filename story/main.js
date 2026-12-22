const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const header = $('.masthead');
const progress = $('.progress');

function trackReading() {
  const range = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0) + ')';
  header.classList.toggle('reading', scrollY > 60);
}
addEventListener('scroll', trackReading, { passive: true });
addEventListener('resize', trackReading);
addEventListener('pageshow', trackReading);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const breeze = $('.breeze');
  for (let i = 0; i < 14; i++) {
    const petal = document.createElement('i');
    const seconds = 11 + Math.random() * 9;
    petal.style.setProperty('--x', 57 + Math.random() * 55 + '%');
    petal.style.setProperty('--t', seconds + 's');
    petal.style.setProperty('--delay', -seconds * Math.random() + 's');
    breeze.append(petal);
  }
}

const pins = all('.pin');
const sections = all('#directions p');
const trail = all('.route path');
pins.forEach((pin, index) => {
  pin.onclick = () => {
    pins.forEach((other, i) => {
      other.setAttribute('aria-pressed', i === index);
      sections[i].hidden = i !== index;
      trail[i].classList.toggle('walked', i <= index);
    });
  };
});

const contents = $('#contents');
const links = all('#contents nav a');
// 手机和微信直接跟随官方链接，桌面浏览器提供二维码。
if (matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !/MicroMessenger|Android|Mobile|iPad|iPhone|HarmonyOS/i.test(navigator.userAgent)) {
  $('.launch').dataset.open = 'wechat';
  $('.launch').setAttribute('aria-haspopup', 'dialog');
} else {
  $('[data-open="wechat"]').hidden = false;
}
all('[data-open]').forEach(control => {
  control.onclick = event => {
    event.preventDefault();
    if (contents.open) contents.close();
    const dialog = document.getElementById(control.dataset.open);
    if (dialog === contents) {
      let active = links[0];
      links.forEach(link => {
        link.removeAttribute('aria-current');
        if ($(link.hash).getBoundingClientRect().top <= innerHeight * .42) active = link;
      });
      active.setAttribute('aria-current', 'location');
    }
    $('.feedback').textContent = '';
    dialog.showModal();
  };
});
links.forEach(link => { link.onclick = () => contents.close(); });
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
});

const link = $('#wechat input');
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
  $('.feedback').textContent = copied ? '已复制，去微信发给文件传输助手即可。' : '已选中口令，请长按或按 Ctrl+C 复制。';
};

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

const sound = $('#sound');
let audio;
sound.onclick = async () => {
  try {
    if (!audio) audio = rainSound();
    const on = sound.getAttribute('aria-pressed') === 'false';
    if (on) await audio.resume();
    else await audio.suspend();
    sound.setAttribute('aria-pressed', on);
    sound.title = on ? '关闭雨声' : '播放雨声';
    sound.lastElementChild.textContent = on ? '静音' : '听雨';
  } catch {
    sound.lastElementChild.textContent = '无法播放';
  }
};
document.addEventListener('visibilitychange', () => {
  if (audio && sound.getAttribute('aria-pressed') === 'true') {
    if (document.hidden) audio.suspend();
    else audio.resume();
  }
});
