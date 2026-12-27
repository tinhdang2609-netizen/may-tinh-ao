// Multimedia, Live Weather/Clock, Camera/Recorder, and Classic PC Arcade Games

import { h, iconEl, playTone } from './utils.js';

// ============================================================================
// 15. MUSIC PLAYER & WEB AUDIO SYNTH VISUALIZER
// ============================================================================
export function openMusic(os) {
  const BUILTIN_TRACKS = [
    { id: 'lofi', title: 'Đêm Hà Nội — Lo-Fi Synth', artist: 'NovaOS Studio', tempo: 460, notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66], wave: 'triangle' },
    { id: 'rain', title: 'Mưa Cực Quang — Ambient', artist: 'NovaOS Studio', tempo: 620, notes: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 246.94, 220.0], wave: 'sine' },
    { id: 'cyber', title: 'Nhịp Đập Thành Phố — Synthwave', artist: 'NovaOS Studio', tempo: 240, notes: [146.83, 220.0, 293.66, 329.63, 349.23, 329.63, 293.66, 220.0], wave: 'sawtooth' },
    { id: 'piano', title: 'Bình Minh Êm Dịu — Electric Keys', artist: 'NovaOS Studio', tempo: 520, notes: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0], wave: 'sine' }
  ];

  const playlist = [...BUILTIN_TRACKS];
  let currentIdx = 0;
  let playing = false;
  let stepIdx = 0;
  let synthTimer = null;
  let rafId = null;
  let audioCtx = null;
  let analyser = null;
  let masterGain = null;
  let htmlAudio = null;
  let mediaSrc = null;

  const canvas = h('canvas', { class: 'music-viz', width: 520, height: 150 });
  const vctx = canvas.getContext('2d');
  const titleEl = h('h3', { class: 'music-title' }, playlist[0].title);
  const artistEl = h('p', { class: 'music-artist' }, playlist[0].artist);
  const btnPlay = h('button', { type: 'button', class: 'btn btn-primary music-play-btn' }, iconEl('play', 18), 'Phát');
  const volIn = h('input', { type: 'range', min: '0', max: '100', value: '65', 'aria-label': 'Âm lượng nhạc' });
  const listEl = h('div', { class: 'music-playlist' });

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('Trình duyệt không hỗ trợ Web Audio API');
      audioCtx = new Ctx();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      masterGain = audioCtx.createGain();
      masterGain.gain.value = Number(volIn.value) / 100 * 0.35;
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function stopCurrent() {
    if (synthTimer) { clearInterval(synthTimer); synthTimer = null; }
    if (htmlAudio) { htmlAudio.pause(); htmlAudio.currentTime = 0; }
    playing = false;
    updatePlayBtn();
  }

  function playSynthStep(track) {
    if (!audioCtx || !masterGain) return;
    const freq = track.notes[stepIdx % track.notes.length];
    stepIdx++;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const sub = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = track.wave === 'sawtooth' ? 1100 : 2200;

    osc.type = track.wave;
    osc.frequency.setValueAtTime(freq, now);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq / 2, now);

    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(0.32, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0008, now + (track.tempo / 1000) * 1.45);

    osc.connect(filter); sub.connect(filter);
    filter.connect(env); env.connect(masterGain);
    osc.start(now); sub.start(now);
    osc.stop(now + (track.tempo / 1000) * 1.5);
    sub.stop(now + (track.tempo / 1000) * 1.5);
  }

  function startTrack(idx) {
    stopCurrent();
    currentIdx = (idx + playlist.length) % playlist.length;
    const track = playlist[currentIdx];
    titleEl.textContent = track.title;
    artistEl.textContent = track.artist;
    renderPlaylist();

    try {
      ensureAudio();
      if (track.blobUrl) {
        if (!htmlAudio) {
          htmlAudio = new Audio();
          htmlAudio.crossOrigin = 'anonymous';
          htmlAudio.addEventListener('ended', () => startTrack(currentIdx + 1));
          mediaSrc = audioCtx.createMediaElementSource(htmlAudio);
          mediaSrc.connect(masterGain);
        }
        htmlAudio.src = track.blobUrl;
        htmlAudio.play().catch(() => {});
      } else {
        stepIdx = 0;
        playSynthStep(track);
        synthTimer = setInterval(() => playSynthStep(track), track.tempo);
      }
      playing = true;
      updatePlayBtn();
    } catch (err) {
      os.toast(err.message, 'error');
    }
  }

  function updatePlayBtn() {
    btnPlay.innerHTML = '';
    btnPlay.append(iconEl(playing ? 'pause' : 'play', 16), playing ? 'Tạm dừng' : 'Phát');
  }

  btnPlay.addEventListener('click', () => {
    if (playing) stopCurrent();
    else startTrack(currentIdx);
  });
  volIn.addEventListener('input', () => {
    if (masterGain) masterGain.gain.value = (Number(volIn.value) / 100) * 0.35;
  });

  const fileInput = h('input', {
    type: 'file', accept: 'audio/*', multiple: true, class: 'hidden',
    onChange: () => {
      const files = Array.from(fileInput.files || []);
      for (const f of files) {
        playlist.push({
          id: `local-${Date.now()}-${Math.random()}`,
          title: f.name.replace(/\.[^.]+$/, ''),
          artist: 'Tệp nhạc từ thiết bị',
          blobUrl: URL.createObjectURL(f)
        });
      }
      renderPlaylist();
      if (files.length) startTrack(playlist.length - files.length);
      fileInput.value = '';
    }
  });

  function renderPlaylist() {
    listEl.innerHTML = '';
    playlist.forEach((tr, i) => {
      listEl.appendChild(h('button', {
        type: 'button',
        class: `music-row ${i === currentIdx ? 'active' : ''}`,
        onClick: () => startTrack(i)
      },
        iconEl('music', 15),
        h('div', { class: 'music-row-meta' }, h('strong', null, tr.title), h('small', null, tr.artist)),
        i === currentIdx && playing ? h('span', { class: 'music-live-tag' }, 'Đang phát') : null
      ));
    });
  }

  // Spectrum Visualizer loop
  function drawViz() {
    rafId = requestAnimationFrame(drawViz);
    const w = canvas.width, ht = canvas.height;
    vctx.fillStyle = 'rgba(7, 11, 20, 0.35)';
    vctx.fillRect(0, 0, w, ht);
    const bars = 28;
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    if (analyser && playing) analyser.getByteFrequencyData(data);

    const bw = (w - 24) / bars;
    for (let i = 0; i < bars; i++) {
      const val = data && playing ? data[i] / 255 : (0.06 + Math.sin(Date.now() / 600 + i * 0.5) * 0.03);
      const barH = Math.max(6, val * (ht - 24));
      const hue = 32 + i * 6;
      vctx.fillStyle = `hsl(${hue}, 90%, 58%)`;
      vctx.fillRect(12 + i * bw + 2, ht - barH - 8, bw - 5, barH);
    }
  }
  drawViz();

  const root = h('div', { class: 'app-music' },
    h('div', { class: 'music-hero' },
      canvas,
      h('div', { class: 'music-info' }, titleEl, artistEl),
      h('div', { class: 'music-controls' },
        h('button', { type: 'button', class: 'icon-btn', title: 'Bài trước', onClick: () => startTrack(currentIdx - 1) }, iconEl('chevLeft', 18)),
        btnPlay,
        h('button', { type: 'button', class: 'icon-btn', title: 'Bài tiếp', onClick: () => startTrack(currentIdx + 1) }, iconEl('chevRight', 18)),
        h('div', { class: 'music-vol' }, iconEl('volume', 16), volIn),
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => fileInput.click() }, iconEl('upload', 14), 'Thêm MP3/WAV'),
        fileInput
      )
    ),
    listEl
  );

  renderPlaylist();
  return os.wm.open({
    appId: 'music',
    title: 'Trình phát Nhạc & Studio',
    icon: 'music',
    width: 680,
    height: 520,
    singleton: true,
    content: root,
    onClose: () => {
      stopCurrent();
      if (rafId) cancelAnimationFrame(rafId);
      playlist.forEach((p) => { if (p.blobUrl) URL.revokeObjectURL(p.blobUrl); });
      if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    }
  });
}

// ============================================================================
// 16. CAMERA & VOICE RECORDER
// ============================================================================
export function openCamera(os) {
  let tab = 'cam';
  let stream = null;
  let filter = 'none';
  let mirror = true;
  let recorder = null;
  let recChunks = [];
  let recTimer = null;
  let recSecs = 0;

  const video = h('video', { class: 'cam-video', autoplay: true, playsinline: true, muted: true });
  const camMsg = h('div', { class: 'cam-status' }, 'Bấm "Bật Camera" để chụp ảnh lưu trực tiếp vào thư mục /Pictures.');
  const recList = h('div', { class: 'cam-rec-list' });
  const recStatus = h('div', { class: 'cam-status mono' }, '00:00 — Sẵn sàng ghi âm');
  const body = h('div', { class: 'cam-body' });

  function stopStreams() {
    if (recTimer) { clearInterval(recTimer); recTimer = null; }
    if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* ignore */ } }
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    video.srcObject = null;
  }

  async function startCamera() {
    stopStreams();
    if (!navigator.mediaDevices?.getUserMedia) {
      camMsg.textContent = 'Trình duyệt không hỗ trợ truy cập Camera.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      video.srcObject = stream;
      camMsg.textContent = 'Camera đang hoạt động — bấm Chụp ảnh để lưu vào /Pictures.';
    } catch (err) {
      camMsg.textContent = `Không thể bật Camera (${err.message}). Hãy cấp quyền Camera trong trình duyệt.`;
    }
  }

  function applyFilter() {
    video.style.filter = filter;
    video.style.transform = mirror ? 'scaleX(-1)' : 'none';
  }

  function snapPhoto() {
    if (!stream || !video.videoWidth) { os.toast('Hãy bật Camera trước khi chụp', 'error'); return; }
    const c = document.createElement('canvas');
    c.width = video.videoWidth;
    c.height = video.videoHeight;
    const ctx = c.getContext('2d');
    ctx.filter = filter;
    if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    const fname = `anh_${Date.now().toString().slice(-5)}.jpg`;
    try {
      os.vfs.writeFile(`/Pictures/${fname}`, dataUrl, 'image/jpeg');
      os.toast(`Đã lưu ảnh vào /Pictures/${fname}`);
    } catch (err) { os.toast(err.message, 'error'); }
  }

  async function toggleRecord() {
    if (recorder && recorder.state === 'recording') {
      recorder.stop();
      clearInterval(recTimer);
      recTimer = null;
      recStatus.textContent = 'Đã dừng ghi âm — nghe lại ở bên dưới.';
      return;
    }
    stopStreams();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      recStatus.textContent = 'Trình duyệt không hỗ trợ ghi âm MediaRecorder.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recChunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => { if (e.data.size) recChunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(recChunks, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const name = `ghi_am_${new Date().toLocaleTimeString('vi-VN').replace(/:/g, '-')}.webm`;
        recList.prepend(h('div', { class: 'rec-item' },
          h('strong', null, name),
          h('audio', { controls: true, src: url }),
          h('a', { class: 'btn btn-ghost btn-sm', href: url, download: name }, iconEl('download', 14), 'Tải về')
        ));
        stopStreams();
      };
      recorder.start();
      recSecs = 0;
      recStatus.textContent = '00:00 — Đang ghi âm... (bấm lần nữa để dừng)';
      recTimer = setInterval(() => {
        recSecs++;
        const m = String(Math.floor(recSecs / 60)).padStart(2, '0');
        const s = String(recSecs % 60).padStart(2, '0');
        recStatus.textContent = `${m}:${s} — Đang ghi âm...`;
      }, 1000);
    } catch (err) {
      recStatus.textContent = `Không thể bật Micro (${err.message}).`;
    }
  }

  function renderBody() {
    body.innerHTML = '';
    if (tab === 'cam') {
      const filters = [
        ['none', 'Bình thường'],
        ['grayscale(100%)', 'Đen trắng'],
        ['sepia(80%)', 'Cổ điển'],
        ['contrast(135%) saturate(130%)', 'Sắc nét']
      ];
      applyFilter();
      body.append(
        h('div', { class: 'cam-stage' }, video),
        camMsg,
        h('div', { class: 'settings-row' },
          h('button', { type: 'button', class: 'btn btn-primary', onClick: startCamera }, iconEl('camera', 15), 'Bật Camera'),
          h('button', { type: 'button', class: 'btn btn-ghost', onClick: snapPhoto }, 'Chụp lưu /Pictures'),
          h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { mirror = !mirror; applyFilter(); } }, 'Lật gương'),
          ...filters.map(([val, lbl]) => h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { filter = val; applyFilter(); }
          }, lbl))
        )
      );
    } else {
      body.append(
        h('div', { class: 'toolbox-card' },
          recStatus,
          h('div', { class: 'settings-row' },
            h('button', { type: 'button', class: 'btn btn-primary', onClick: toggleRecord }, iconEl('mic', 15), 'Bắt đầu / Dừng ghi âm')
          ),
          recList
        )
      );
    }
  }

  const nav = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { stopStreams(); tab = 'cam'; renderBody(); } }, iconEl('camera', 14), 'Camera chụp ảnh'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { stopStreams(); tab = 'rec'; renderBody(); } }, iconEl('mic', 14), 'Ghi âm giọng nói')
  );

  const root = h('div', { class: 'app-camera' }, nav, body);
  renderBody();

  return os.wm.open({
    appId: 'camera',
    title: 'Camera & Ghi âm',
    icon: 'camera',
    width: 720,
    height: 540,
    singleton: true,
    content: root,
    onClose: () => stopStreams()
  });
}

// ============================================================================
// 17. LIVE WEATHER, WORLD CLOCK, STOPWATCH & TIMER
// ============================================================================
export const WEATHER_CITIES = [
  { name: 'Hà Nội', lat: 21.0285, lon: 105.8542 },
  { name: 'TP. Hồ Chí Minh', lat: 10.8231, lon: 106.6297 },
  { name: 'Đà Nẵng', lat: 16.0544, lon: 108.2022 },
  { name: 'Suwon (Hàn Quốc)', lat: 37.2636, lon: 127.0286 },
  { name: 'Seoul', lat: 37.5665, lon: 126.978 },
  { name: 'Tokyo', lat: 35.6762, lon: 139.6503 }
];

export function weatherCodeText(code) {
  if (code === 0) return 'Trời quang';
  if (code <= 3) return 'Có mây nhẹ';
  if (code <= 48) return 'Sương mù';
  if (code <= 67) return 'Có mưa';
  if (code <= 77) return 'Có tuyết';
  if (code <= 82) return 'Mưa rào';
  return 'Mưa dông';
}

export async function fetchLiveWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('Không thể tải dữ liệu thời tiết');
  return resp.json();
}

export function openWeather(os) {
  let tab = 'weather';
  let city = WEATHER_CITIES[0];
  let clockTimer = null;

  // Stopwatch & Timer state
  let swRunning = false, swElapsed = 0, swStart = 0, swInterval = null;
  const swLaps = [];
  let tmRemain = 300, tmInterval = null;

  const body = h('div', { class: 'weather-body' });

  async function renderWeatherPane() {
    body.innerHTML = '';
    const cityBar = h('div', { class: 'weather-cities' },
      ...WEATHER_CITIES.map((c) => h('button', {
        type: 'button',
        class: `btn btn-sm ${c.name === city.name ? 'btn-primary' : 'btn-ghost'}`,
        onClick: () => { city = c; renderWeatherPane(); }
      }, c.name))
    );
    const card = h('div', { class: 'weather-card' }, h('p', null, `Đang tải thời tiết trực tiếp cho ${city.name}...`));
    body.append(cityBar, card);

    try {
      const data = await fetchLiveWeather(city.lat, city.lon);
      const cur = data.current;
      const daily = data.daily;
      card.innerHTML = '';
      card.append(
        h('div', { class: 'weather-now' },
          h('div', null,
            h('h2', { class: 'weather-city' }, city.name),
            h('div', { class: 'weather-desc' }, weatherCodeText(cur.weather_code))
          ),
          h('div', { class: 'weather-temp' }, `${Math.round(cur.temperature_2m)}°C`)
        ),
        h('div', { class: 'weather-stats' },
          h('span', null, `Cảm nhận: ${Math.round(cur.apparent_temperature)}°C`),
          h('span', null, `Độ ẩm: ${cur.relative_humidity_2m}%`),
          h('span', null, `Gió: ${cur.wind_speed_10m} km/h`)
        ),
        h('div', { class: 'weather-forecast' },
          ...daily.time.map((dt, idx) => h('div', { class: 'wf-day' },
            h('strong', null, dt.slice(5).split('-').reverse().join('/')),
            h('small', null, weatherCodeText(daily.weather_code[idx])),
            h('span', { class: 'mono' }, `${Math.round(daily.temperature_2m_min[idx])}° / ${Math.round(daily.temperature_2m_max[idx])}°`)
          ))
        )
      );
    } catch {
      card.innerHTML = '';
      card.appendChild(h('p', { class: 'settings-desc' }, 'Không kết nối được Open-Meteo (ngoại tuyến). Vui lòng kiểm tra kết nối mạng.'));
    }
  }

  function renderWorldClock() {
    body.innerHTML = '';
    const zones = [
      { label: 'Việt Nam (Hà Nội / TP.HCM)', tz: 'Asia/Ho_Chi_Minh' },
      { label: 'Hàn Quốc (Seoul / Suwon)', tz: 'Asia/Seoul' },
      { label: 'Nhật Bản (Tokyo)', tz: 'Asia/Tokyo' },
      { label: 'Anh (London)', tz: 'Europe/London' },
      { label: 'Mỹ (New York)', tz: 'America/New_York' }
    ];
    const list = h('div', { class: 'wc-list' });
    const update = () => {
      list.innerHTML = '';
      const now = new Date();
      for (const z of zones) {
        const timeStr = now.toLocaleTimeString('vi-VN', { timeZone: z.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const dateStr = now.toLocaleDateString('vi-VN', { timeZone: z.tz, weekday: 'short', day: '2-digit', month: '2-digit' });
        list.appendChild(h('div', { class: 'wc-card' },
          h('div', null, h('strong', null, z.label), h('small', null, dateStr)),
          h('div', { class: 'wc-time mono' }, timeStr)
        ));
      }
    };
    update();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(() => { if (tab === 'clock') update(); }, 1000);
    body.appendChild(list);
  }

  function renderTimerPane() {
    body.innerHTML = '';
    const swDisp = h('div', { class: 'timer-big mono' }, '00:00.00');
    const lapsEl = h('div', { class: 'timer-laps mono' });
    const fmtSw = (ms) => {
      const m = String(Math.floor(ms / 60000)).padStart(2, '0');
      const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
      const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
      return `${m}:${s}.${cs}`;
    };
    swDisp.textContent = fmtSw(swElapsed);

    const tmDisp = h('div', { class: 'timer-big mono' }, '05:00');
    const minIn = h('input', { type: 'number', class: 'input', min: '1', max: '180', value: '5', style: { width: '90px' } });
    const fmtTm = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    tmDisp.textContent = fmtTm(tmRemain);

    body.append(
      h('div', { class: 'toolbox-card' },
        h('h4', null, 'Đồng hồ bấm giờ (Stopwatch)'),
        swDisp,
        h('div', { class: 'settings-row' },
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => {
              if (swRunning) {
                swRunning = false;
                clearInterval(swInterval);
              } else {
                swRunning = true;
                swStart = Date.now() - swElapsed;
                swInterval = setInterval(() => { swElapsed = Date.now() - swStart; swDisp.textContent = fmtSw(swElapsed); }, 40);
              }
            }
          }, 'Bắt đầu / Dừng'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              swLaps.unshift(`Vòng ${swLaps.length + 1}: ${fmtSw(swElapsed)}`);
              lapsEl.textContent = swLaps.slice(0, 6).join('\n');
            }
          }, 'Ghi vòng'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => { swRunning = false; clearInterval(swInterval); swElapsed = 0; swLaps.length = 0; swDisp.textContent = '00:00.00'; lapsEl.textContent = ''; }
          }, 'Đặt lại')
        ),
        lapsEl
      ),
      h('div', { class: 'toolbox-card' },
        h('h4', null, 'Đếm ngược hẹn giờ (Timer)'),
        tmDisp,
        h('div', { class: 'settings-row' },
          minIn,
          h('button', {
            type: 'button', class: 'btn btn-primary btn-sm',
            onClick: () => {
              if (tmInterval) { clearInterval(tmInterval); tmInterval = null; return; }
              if (tmRemain <= 0) tmRemain = Math.max(1, Number(minIn.value) || 5) * 60;
              tmInterval = setInterval(() => {
                tmRemain--;
                tmDisp.textContent = fmtTm(Math.max(0, tmRemain));
                if (tmRemain <= 0) {
                  clearInterval(tmInterval); tmInterval = null;
                  playTone('alarm', 0.9, true);
                  os.toast('Hết giờ đếm ngược!');
                }
              }, 1000);
            }
          }, 'Chạy / Tạm dừng'),
          h('button', {
            type: 'button', class: 'btn btn-ghost btn-sm',
            onClick: () => {
              if (tmInterval) { clearInterval(tmInterval); tmInterval = null; }
              tmRemain = Math.max(1, Number(minIn.value) || 5) * 60;
              tmDisp.textContent = fmtTm(tmRemain);
            }
          }, 'Đặt phút')
        )
      )
    );
  }

  const nav = h('div', { class: 'app-toolbar' },
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: () => { tab = 'weather'; renderWeatherPane(); } }, iconEl('cloud', 14), 'Thời tiết thật'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { tab = 'clock'; renderWorldClock(); } }, 'Giờ thế giới'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { tab = 'timer'; renderTimerPane(); } }, 'Bấm giờ & Hẹn giờ')
  );

  const root = h('div', { class: 'app-weather' }, nav, body);
  renderWeatherPane();

  return os.wm.open({
    appId: 'weather',
    title: 'Thời tiết & Đồng hồ',
    icon: 'cloud',
    width: 700,
    height: 520,
    singleton: true,
    content: root,
    onClose: () => {
      if (clockTimer) clearInterval(clockTimer);
      if (swInterval) clearInterval(swInterval);
      if (tmInterval) clearInterval(tmInterval);
    }
  });
}

// ============================================================================
// 18. GAME CENTER ARCADE (MINESWEEPER, 2048, SNAKE, TIC-TAC-TOE AI)
// ============================================================================
export function openArcade(os) {
  let game = 'mines';
  let cleanupGame = null;
  const stage = h('div', { class: 'arcade-stage' });
  const nav = h('div', { class: 'app-toolbar' });

  const games = [
    { id: 'mines', label: 'Dò Mìn (Minesweeper)' },
    { id: '2048', label: '2048' },
    { id: 'snake', label: 'Rắn Săn Mồi' },
    { id: 'ttt', label: 'Cờ Caro vs AI' }
  ];

  function switchGame(id) {
    if (cleanupGame) { cleanupGame(); cleanupGame = null; }
    game = id;
    renderNav();
    stage.innerHTML = '';
    if (id === 'mines') cleanupGame = mountMinesweeper(stage);
    else if (id === '2048') cleanupGame = mount2048(stage);
    else if (id === 'snake') cleanupGame = mountSnake(stage);
    else if (id === 'ttt') cleanupGame = mountTicTacToe(stage);
  }

  function renderNav() {
    nav.innerHTML = '';
    for (const g of games) {
      nav.appendChild(h('button', {
        type: 'button',
        class: `btn btn-sm ${game === g.id ? 'btn-primary' : 'btn-ghost'}`,
        onClick: () => switchGame(g.id)
      }, g.label));
    }
  }

  const root = h('div', { class: 'app-arcade' }, nav, stage);
  switchGame('mines');

  return os.wm.open({
    appId: 'arcade',
    title: 'Kho Trò chơi PC',
    icon: 'gamepad',
    width: 660,
    height: 560,
    singleton: true,
    content: root,
    onClose: () => { if (cleanupGame) cleanupGame(); }
  });
}

function mountMinesweeper(container) {
  const SIZE = 9, MINES = 10;
  let board = [], revealed = [], flagged = [], over = false, won = false, flagMode = false, firstClick = true;
  const info = h('div', { class: 'game-hud mono' });
  const grid = h('div', { class: 'mine-grid' });

  function init() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    revealed = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
    flagged = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
    over = false; won = false; firstClick = true;
    render();
  }

  function placeMines(safeR, safeC) {
    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      if (board[r][c] === -1 || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue;
      board[r][c] = -1; placed++;
    }
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === -1) continue;
        let cnt = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === -1) cnt++;
        }
        board[r][c] = cnt;
      }
    }
  }

  function reveal(r, c) {
    if (over || won || flagged[r][c] || revealed[r][c]) return;
    if (firstClick) { placeMines(r, c); firstClick = false; }
    revealed[r][c] = true;
    if (board[r][c] === -1) {
      over = true;
      for (let i = 0; i < SIZE; i++) for (let j = 0; j < SIZE; j++) if (board[i][j] === -1) revealed[i][j] = true;
    } else if (board[r][c] === 0) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) reveal(nr, nc);
      }
    }
    let closed = 0;
    for (let i = 0; i < SIZE; i++) for (let j = 0; j < SIZE; j++) if (!revealed[i][j]) closed++;
    if (!over && closed === MINES) won = true;
    render();
  }

  function render() {
    const flagsCount = flagged.flat().filter(Boolean).length;
    info.textContent = won ? 'CHIẾN THẮNG! Bạn đã gỡ sạch mìn!' : (over ? 'BÙM! Trúng mìn rồi — bấm Chơi lại.' : `Mìn còn lại: ${MINES - flagsCount}  |  Chế độ: ${flagMode ? 'Cắm cờ' : 'Mở ô'}`);
    grid.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const isRev = revealed[r][c], isFlag = flagged[r][c], val = board[r][c];
        const cell = h('button', {
          type: 'button',
          class: `mine-cell ${isRev ? 'rev' : ''} ${isRev && val === -1 ? 'boom' : ''} n${val > 0 ? val : 0}`,
          onClick: () => {
            if (flagMode && !isRev) { flagged[r][c] = !flagged[r][c]; render(); }
            else reveal(r, c);
          },
          onContextmenu: (e) => {
            e.preventDefault();
            if (!isRev && !over && !won) { flagged[r][c] = !flagged[r][c]; render(); }
          }
        }, isRev ? (val === -1 ? '*' : (val > 0 ? String(val) : '')) : (isFlag ? 'F' : ''));
        grid.appendChild(cell);
      }
    }
  }

  const btnFlag = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => { flagMode = !flagMode; btnFlag.classList.toggle('active', flagMode); render(); } }, 'Chế độ cắm cờ (F)');
  container.append(
    h('div', { class: 'settings-row' }, btnFlag, h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: init }, 'Ván mới')),
    info, grid
  );
  init();
  return null;
}

function mount2048(container) {
  let grid = Array.from({ length: 4 }, () => Array(4).fill(0));
  let score = 0;
  const info = h('div', { class: 'game-hud mono' });
  const boardEl = h('div', { class: 'g2048-grid' });

  function spawn() {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function slide(row) {
    const nums = row.filter((x) => x);
    for (let i = 0; i < nums.length - 1; i++) {
      if (nums[i] === nums[i + 1]) { nums[i] *= 2; score += nums[i]; nums[i + 1] = 0; }
    }
    const clean = nums.filter((x) => x);
    while (clean.length < 4) clean.push(0);
    return clean;
  }

  function move(dir) {
    const before = JSON.stringify(grid);
    if (dir === 'left') grid = grid.map(slide);
    else if (dir === 'right') grid = grid.map((r) => slide([...r].reverse()).reverse());
    else if (dir === 'up' || dir === 'down') {
      for (let c = 0; c < 4; c++) {
        let col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
        col = dir === 'up' ? slide(col) : slide(col.reverse()).reverse();
        for (let r = 0; r < 4; r++) grid[r][c] = col[r];
      }
    }
    if (JSON.stringify(grid) !== before) { spawn(); render(); }
  }

  function render() {
    info.textContent = `Điểm: ${score}  (Dùng phím mũi tên hoặc nút bên dưới)`;
    boardEl.innerHTML = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = grid[r][c];
        boardEl.appendChild(h('div', { class: `g2048-tile t${v}` }, v ? String(v) : ''));
      }
    }
  }

  const onKey = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
  };
  window.addEventListener('keydown', onKey);

  function reset() {
    grid = Array.from({ length: 4 }, () => Array(4).fill(0));
    score = 0; spawn(); spawn(); render();
  }

  const dpad = h('div', { class: 'game-dpad' },
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => move('left') }, '←'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => move('up') }, '↑'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => move('down') }, '↓'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => move('right') }, '→'),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: reset }, 'Chơi lại')
  );
  container.append(info, boardEl, dpad);
  reset();
  return () => window.removeEventListener('keydown', onKey);
}

function mountSnake(container) {
  const N = 20, CELL = 16;
  const canvas = h('canvas', { class: 'snake-canvas', width: N * CELL, height: N * CELL });
  const ctx = canvas.getContext('2d');
  const info = h('div', { class: 'game-hud mono' });
  let snake, dir, nextDir, food, score, alive;

  function placeFood() {
    food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
  }

  function reset() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
    score = 0; alive = true;
    placeFood();
    draw();
  }

  function step() {
    if (!alive) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= N || head.y < 0 || head.y >= N || snake.some((s) => s.x === head.x && s.y === head.y)) {
      alive = false; draw(); return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) { score += 10; placeFood(); }
    else snake.pop();
    draw();
  }

  function draw() {
    info.textContent = alive ? `Điểm: ${score}` : `Kết thúc! Điểm của bạn: ${score}`;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, N * CELL, N * CELL);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#34d399' : '#10b981';
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
    });
  }

  const setDir = (x, y) => { if (dir.x + x !== 0 || dir.y + y !== 0) nextDir = { x, y }; };
  const onKey = (e) => {
    if (e.key === 'ArrowUp') { e.preventDefault(); setDir(0, -1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setDir(0, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setDir(-1, 0); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setDir(1, 0); }
  };
  window.addEventListener('keydown', onKey);
  const timer = setInterval(step, 125);

  const dpad = h('div', { class: 'game-dpad' },
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setDir(-1, 0) }, '←'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setDir(0, -1) }, '↑'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setDir(0, 1) }, '↓'),
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => setDir(1, 0) }, '→'),
    h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: reset }, 'Chơi lại')
  );
  container.append(info, canvas, dpad);
  reset();
  return () => { clearInterval(timer); window.removeEventListener('keydown', onKey); };
}

function mountTicTacToe(container) {
  let cells = Array(9).fill('');
  let over = false;
  let wins = 0, losses = 0, draws = 0;
  const info = h('div', { class: 'game-hud mono' });
  const grid = h('div', { class: 'ttt-grid' });
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  const winnerOf = (b) => {
    for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return b.every(Boolean) ? 'D' : null;
  };

  function minimax(b, isAi) {
    const w = winnerOf(b);
    if (w === 'O') return 10;
    if (w === 'X') return -10;
    if (w === 'D') return 0;
    let best = isAi ? -99 : 99;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = isAi ? 'O' : 'X';
      const sc = minimax(b, !isAi);
      b[i] = '';
      best = isAi ? Math.max(best, sc) : Math.min(best, sc);
    }
    return best;
  }

  function aiTurn() {
    let bestScore = -99, bestMove = -1;
    for (let i = 0; i < 9; i++) {
      if (cells[i]) continue;
      cells[i] = 'O';
      const sc = minimax(cells, false);
      cells[i] = '';
      if (sc > bestScore) { bestScore = sc; bestMove = i; }
    }
    if (bestMove >= 0) cells[bestMove] = 'O';
  }

  function render(msg = null) {
    info.textContent = msg || `Bạn (X) vs AI (O)  |  Thắng: ${wins} • Hòa: ${draws} • Thua: ${losses}`;
    grid.innerHTML = '';
    cells.forEach((v, idx) => {
      grid.appendChild(h('button', {
        type: 'button', class: `ttt-cell ${v}`,
        onClick: () => {
          if (over || cells[idx]) return;
          cells[idx] = 'X';
          let w = winnerOf(cells);
          if (!w) { aiTurn(); w = winnerOf(cells); }
          if (w) {
            over = true;
            if (w === 'X') wins++;
            else if (w === 'O') losses++;
            else draws++;
            render(w === 'X' ? 'Bạn thắng!' : (w === 'O' ? 'AI thắng! Thử lại nào.' : 'Hòa nhau!'));
            return;
          }
          render();
        }
      }, v));
    });
  }

  const reset = () => { cells = Array(9).fill(''); over = false; render(); };
  container.append(info, grid, h('button', { type: 'button', class: 'btn btn-primary btn-sm', onClick: reset }, 'Ván mới'));
  render();
  return null;
}
