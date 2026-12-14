const $ = (id) => document.getElementById(id);

async function send(cmd) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/www\.tiktok\.com\//.test(tab.url || '')) {
    return { phase: 'error', removed: 0, msg: 'Abre una pestaña de tiktok.com primero.' };
  }
  try {
    return await chrome.tabs.sendMessage(tab.id, { cmd });
  } catch {
    return { phase: 'error', removed: 0, msg: 'Recarga la pestaña de TikTok (F5) e inténtalo de nuevo.' };
  }
}

function render(s) {
  $('count').textContent = s.removed ?? 0;
  $('msg').textContent = s.msg || '';
  const busy = s.phase === 'working' || s.phase === 'waiting';
  $('start').disabled = busy;
  $('stop').disabled = !busy;
}

$('start').onclick = async () => render(await send('start'));
$('stop').onclick = async () => render(await send('stop'));

send('status').then(render);
setInterval(async () => render(await send('status')), 700);
