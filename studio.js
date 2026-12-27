const el = (id) => document.getElementById(id),
  canvas = document.querySelector('canvas'),
  g = canvas.getContext('2d');
const controls = ['arrival', 'service', 'scrub', 'speak', 'play'];
const speech = 'speechSynthesis' in window;
if (!speech) el('speak').disabled = true;
let model,
  recording,
  playing = false,
  previous = -1,
  start,
  url;
function queue(n, arrival, service) {
  const free = Array(n).fill(0);
  const jobs = Array.from({ length: 12 }, (_, i) => {
    const at = i * arrival,
      lane = free.indexOf(Math.min(...free)),
      begin = Math.max(at, free[lane]),
      end = begin + service;
    free[lane] = end;
    return { at, begin, end, lane };
  });
  return {
    jobs,
    wait: (jobs.reduce((sum, j) => sum + j.begin - j.at, 0) / 12).toFixed(1),
  };
}
const cream = '#fff8df',
  orange = '#ff995d',
  mint = '#7ee3ba';
function text(label, x, y, size, color = cream, align = 'left') {
  g.fillStyle = color;
  g.textAlign = align;
  g.font = 'bold ' + size + 'px system-ui';
  g.fillText(label, x, y, 1730);
}
function box(x, y, w, h, c, r = 20) {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function draw() {
  const t = +el('scrub').value,
    sim = (t / 10) * model[0].jobs[11].end;
  el('clock').textContent = Math.floor(t) + '/12s';
  box(0, 0, 1920, 1080, '#0e302a', 0);
  text('The second cashier', 100, 132, 87);
  text('12 SHOPPERS   /   AVG WAIT', 1820, 115, 37, mint, 'right');
  model.forEach(({ jobs, wait }, i) => {
    const y = 250 + i * 330,
      c = i ? mint : orange;
    box(92, y - 42, 1736, 295, '#19453d', 38);
    text(i ? 'Two counters' : 'One counter', 145, y + 38, 48);
    text(wait + ' min', 1770, y + 38, 59, c, 'right');
    let waiting = 0;
    jobs.forEach((job, k) => {
      const { at, begin, end, lane } = job;
      const queued = sim >= at && sim < begin;
      const served = sim >= end;
      const x = queued
        ? 1340 - 100 * waiting++
        : sim >= begin && !served
          ? 1620
          : 150 + k * 100;
      const cy = y + 145 + (i && sim >= begin && !served ? lane * 102 - 51 : 0);
      if (sim < at) return;
      if (served) {
        box(x - 34, cy - 28, 68, 56, '#10392e');
        text('✓', x, cy + 16, 42, mint, 'center');
        return;
      }
      box(x - 42, cy - 42, 84, 84, c, 42);
      text(k + 1, x, cy + 16, 41, '#10362f', 'center');
    });
    for (let l = 0; l <= i; l++) {
      const p = jobs.find((j) => j.lane === l && j.begin <= sim && sim < j.end),
        v = i ? l * 102 - 51 : 0;
      box(1695, y + v + 104, 48, 82, '#092c25');
      if (p) {
        const f = (sim - p.begin) / (p.end - p.begin);
        box(1695, y + v + 186 - f * 82, 48, f * 82, c, 8);
      }
    }
  });
  const n = Math.min(2, Math.floor(t / 4)),
    line = model.captions[n];
  text(line, 960, 976, 52, cream, 'center');
  box(0, 1068, (1920 * t) / 12, 12, orange, 0);
  if (
    n !== previous &&
    playing &&
    !recording &&
    el('speak').checked &&
    speech
  ) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(line));
  }
  previous = n;
}
function reset() {
  const gap = +el('arrival').value,
    cost = +el('service').value;
  el('gap').value = gap + ' min';
  el('cost').value = cost + ' min';
  model = [queue(1, gap, cost), queue(2, gap, cost)];
  const summary =
    'Average wait falls from ' +
    model[0].wait +
    ' to ' +
    model[1].wait +
    ' minutes.';
  model.captions = [
    'One shopper arrives every ' + gap + (gap === 1 ? ' minute.' : ' minutes.'),
    'Each checkout takes ' + cost + ' minutes. Compare the lines.',
    model[0].wait === model[1].wait
      ? 'Neither line makes shoppers wait.'
      : summary,
  ];
  el('result').textContent = model.captions[2];
  draw();
}
function stop() {
  playing = false;
  el('play').textContent = 'Play';
  if (speech && el('speak').checked) speechSynthesis.cancel();
  cancelAnimationFrame(tick);
}
let tick;
function frame(now) {
  el('scrub').value = Math.max(0, (now - start) / 1000);
  draw();
  if (el('scrub').valueAsNumber >= 12) {
    stop();
    if (recording) recording.stop();
  } else tick = requestAnimationFrame(frame);
}
function play() {
  if (+el('scrub').value >= 12) el('scrub').value = 0;
  previous = -1;
  playing = true;
  el('play').textContent = 'Pause';
  start = performance.now() - 1000 * el('scrub').value;
  tick = requestAnimationFrame(frame);
}
el('play').onclick = () => (playing ? stop() : play());
for (const id of ['arrival', 'service', 'scrub'])
  el(id).oninput = () => {
    stop();
    reset();
  };
el('speak').onchange = () => {
  speechSynthesis.cancel();
  previous = -1;
};
function unlock(stream) {
  stream?.getTracks().forEach((track) => track.stop());
  recording = null;
  for (const id of [...controls, 'export'])
    el(id).disabled = id === 'speak' && !speech;
}
el('export').onclick = () => {
  stop();
  let stream;
  const failed = () => {
    unlock(stream);
    el('status').textContent =
      'Recording unavailable. Try a current Chromium browser.';
  };
  try {
    const mimeType = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find(
      (m) => MediaRecorder.isTypeSupported(m),
    );
    if (!mimeType) return failed();
    const chunks = [];
    stream = canvas.captureStream(24);
    recording = new MediaRecorder(stream, { mimeType });
    recording.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recording.onerror = failed;
    recording.onstop = () => {
      if (!recording || !chunks.length) return failed();
      unlock(stream);
      if (url) URL.revokeObjectURL(url);
      const a = el('save');
      url = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
      a.href = url;
      a.download =
        'the-second-cashier.' + (mimeType.includes('mp4') ? 'mp4' : 'webm');
      a.textContent = 'Download video again';
      a.hidden = false;
      a.click();
      el('status').textContent = 'Export ready · 1920 × 1080 · Captions only';
    };
    for (const id of [...controls, 'export']) el(id).disabled = true;
    el('save').textContent = '';
    el('status').textContent = 'Recording… Keep this tab visible.';
    el('scrub').value = 0;
    draw();
    recording.start();
    play();
  } catch {
    failed();
  }
};
reset();
