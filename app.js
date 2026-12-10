(() => {
  'use strict';

  const fmt = (s) => {
    if (!Number.isFinite(s) || s < 0) return '0:00';
    const n = Math.floor(s);
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  };
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

  function loadVid(v) {
    if (!v) return;
    if (v.dataset.src && !v.getAttribute('src')) {
      v.setAttribute('src', v.dataset.src);
      v.load();
    }
  }

  function seekAndPlay(v, t) {
    if (!v) return;
    loadVid(v);
    const go = () => {
      try { v.currentTime = t; } catch {}
      v.play().catch(() => {});
    };
    if (v.readyState >= 1) go();
    else v.addEventListener('loadedmetadata', go, { once: true });
  }

  // ==================== 1. NAV EXPLORE DROPDOWN ====================
  const expBtn = document.getElementById('exploreBtn');
  const expMenu = document.getElementById('exploreMenu');
  if (expBtn && expMenu) {
    const closeExp = () => {
      expMenu.hidden = true;
      expBtn.setAttribute('aria-expanded', 'false');
    };
    expBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = expMenu.hidden;
      expMenu.hidden = !open;
      expBtn.setAttribute('aria-expanded', String(open));
    });
    expMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeExp));
    document.addEventListener('click', (e) => {
      if (!expMenu.hidden && !expMenu.contains(e.target) && e.target !== expBtn) closeExp();
    });
  }

  // ==================== 2. HERO CHAPTERS ====================
  const mainVideo = document.getElementById('main-video');
  const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));
  if (mainVideo && chapterBtns.length) {
    chapterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        seekAndPlay(mainVideo, parseFloat(btn.dataset.seek || '0'));
        chapterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    mainVideo.addEventListener('timeupdate', () => {
      const cur = mainVideo.currentTime;
      let idx = 0;
      chapterBtns.forEach((b, i) => {
        if (cur >= parseFloat(b.dataset.seek || '0') - 0.3) idx = i;
      });
      chapterBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
    });
  }

  // ==================== 3. ANIMATED FIG 1 & FIG 2 + METHOD CHIPS ====================
  const stageChips = Array.from(document.querySelectorAll('[data-stage-chip]'));
  const fig2Video = document.getElementById('fig2-video');
  const fig2Stage = document.getElementById('fig2-stage');
  let curStage = '1';
  let guardUntil = 0;

  function openStageChip(id, seek = false) {
    curStage = String(id);
    stageChips.forEach((c) => {
      if (c.dataset.stageChip === curStage) c.setAttribute('data-open', '');
      else c.removeAttribute('data-open');
    });
    if (seek && fig2Video && fig2Stage && !fig2Stage.classList.contains('is-static')) {
      const chip = stageChips.find((c) => c.dataset.stageChip === curStage);
      const t = parseFloat(chip?.dataset.stageSeek || '0.2');
      guardUntil = Date.now() + 1500;
      fig2Video.dataset.userPaused = 'false';
      seekAndPlay(fig2Video, t);
    }
  }

  stageChips.forEach((c) => {
    c.querySelector('button')?.addEventListener('click', () => openStageChip(c.dataset.stageChip, true));
  });

  document.querySelectorAll('[data-fig-stage]').forEach((stage) => {
    const video = stage.querySelector('video');
    const modeBtns = Array.from(stage.querySelectorAll('[data-mode]'));
    const playBtn = stage.querySelector('[data-play-toggle]');
    const scrubber = stage.querySelector('[data-scrubber]');
    const fill = stage.querySelector('.fig-rail-fill');
    const timeEl = stage.querySelector('[data-time]');
    const phases = Array.from(stage.querySelectorAll('.phase-btn'));

    const syncIcon = () => {
      if (playBtn && video) playBtn.textContent = video.paused ? '▶' : '❚❚';
    };

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const isStatic = btn.dataset.mode === 'static';
        modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
        stage.classList.toggle('is-static', isStatic);
        if (playBtn) playBtn.style.display = isStatic ? 'none' : '';
        if (video) {
          if (isStatic) video.pause();
          else if (video.dataset.userPaused !== 'true') { loadVid(video); video.play().catch(() => {}); }
          syncIcon();
        }
      });
    });

    const toggle = () => {
      if (!video) return;
      loadVid(video);
      if (video.paused) { video.dataset.userPaused = 'false'; video.play().catch(() => {}); }
      else { video.dataset.userPaused = 'true'; video.pause(); }
      syncIcon();
    };

    playBtn?.addEventListener('click', toggle);
    video?.addEventListener('click', toggle);
    video?.addEventListener('play', syncIcon);
    video?.addEventListener('pause', syncIcon);

    scrubber?.addEventListener('click', (e) => {
      if (!video || !video.duration) return;
      const r = Math.max(0, Math.min(1, (e.clientX - scrubber.getBoundingClientRect().left) / scrubber.offsetWidth));
      if (video === fig2Video) guardUntil = Date.now() + 1200;
      video.dataset.userPaused = 'false';
      seekAndPlay(video, r * video.duration);
    });

    phases.forEach((p) => {
      p.addEventListener('click', () => {
        if (!video) return;
        const t = parseFloat(p.dataset.seek || '0');
        if (video === fig2Video) guardUntil = Date.now() + 1500;
        video.dataset.userPaused = 'false';
        seekAndPlay(video, t);
        if (p.dataset.stage) openStageChip(p.dataset.stage, false);
      });
    });

    video?.addEventListener('timeupdate', () => {
      const cur = video.currentTime || 0;
      const dur = video.duration || 0;
      if (fill && dur > 0) fill.style.width = `${(cur / dur) * 100}%`;
      if (timeEl && dur > 0) timeEl.textContent = `${fmt(cur)} / ${fmt(dur)}`;
      let idx = 0;
      phases.forEach((p, i) => { if (cur >= parseFloat(p.dataset.seek || '0') - 0.25) idx = i; });
      phases.forEach((p, i) => p.classList.toggle('active', i === idx));

      if (video === fig2Video && !video.paused && Date.now() > guardUntil) {
        const next = cur < 5.2 ? '1' : cur < 19.6 ? '2' : '3';
        if (next !== curStage) openStageChip(next, false);
      }
    });
  });

  // ==================== 4. VIEWPORT LAZY VIDEO ENGINE ====================
  const vidIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        const v = e.target;
        const hiddenPool = v.closest('.pool-panel:not(.active)');
        const isStatic = v.closest('.is-static');
        if (e.isIntersecting && !hiddenPool && !isStatic && v.dataset.userPaused !== 'true') {
          loadVid(v);
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      });
    },
    { rootMargin: '120px 0px', threshold: 0.12 }
  );

  function bindVideos(root) {
    root.querySelectorAll('video.vp-video, video.card-video').forEach((v) => {
      if (v.dataset.bound) return;
      v.dataset.bound = '1';
      vidIO.observe(v);
      const scr = v.closest('.vscreen');
      if (scr) {
        v.addEventListener('click', () => {
          loadVid(v);
          if (v.paused) { v.dataset.userPaused = 'false'; v.play().catch(() => {}); }
          else { v.dataset.userPaused = 'true'; v.pause(); }
        });
        v.addEventListener('pause', () => { if (!v.ended && v.dataset.userPaused === 'true') scr.classList.add('is-paused'); });
        v.addEventListener('play', () => scr.classList.remove('is-paused'));
      }
    });
  }
  bindVideos(document);

  // ==================== 5. LOCAL POOLING SEGMENTED SWITCHER ====================
  const poolBtns = document.querySelectorAll('[data-pool-tab]');
  const poolPanels = document.querySelectorAll('[data-pool-panel]');
  poolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.poolTab;
      poolBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      poolPanels.forEach((p) => {
        const on = p.dataset.poolPanel === id;
        p.classList.toggle('active', on);
        p.querySelectorAll('video').forEach((v) => {
          if (on) { v.dataset.userPaused = 'false'; seekAndPlay(v, 0); }
          else v.pause();
        });
      });
    });
  });

  function bindSync(root) {
    root.querySelectorAll('[data-sync]').forEach((btn) => {
      if (btn.dataset.sBound) return;
      btn.dataset.sBound = '1';
      btn.addEventListener('click', () => {
        const box = document.querySelector(btn.dataset.sync);
        box?.querySelectorAll('video').forEach((v) => { v.dataset.userPaused = 'false'; seekAndPlay(v, 0); });
      });
    });
  }
  bindSync(document);

  // ==================== 6. ZERO-SHOT 5-TASK SHOWCASE (WITH HUGGING FACE LINKS) ====================
  const HF_DEX3 = 'https://huggingface.co/datasets/unitreerobotics/G1_Dex3_Pouring_Dataset';
  const HF_OMEGA = 'https://huggingface.co/datasets/keycharon/omega-HOME';

  const ZS = {
    pour: {
      title: 'Pour Water — 3-Finger Dex3 Cross-Hand Transfer',
      subHtml: `Source: <a class="ds-link" href="${HF_DEX3}" target="_blank" rel="noopener">unitreerobotics/G1_Dex3_Pouring_Dataset ↗</a> (280 eps) · SONIC-native: N/A (no Dex3 motion tokens)`,
      stats: [{ text: 'Σ-0: 65%', ours: true }, { text: 'SONIC-native: N/A', ours: false }],
      cols: 'c2',
      cards: [
        { src: 'assets/videos/pub_pour.mp4', poster: 'assets/posters/pub_pour.jpg', spd: '1.8×', title: 'Public Demonstration', subHtml: `<a class="ds-link" href="${HF_DEX3}" target="_blank" rel="noopener">Unitree Dex3 Pouring (HF) ↗</a>`, r: 'Dataset', rc: 'ref' },
        { src: 'assets/videos/ours_pour.mp4', poster: 'assets/posters/ours_pour.jpg', spd: '1.8×', title: 'Σ-0 Zero-Shot (Ours)', subHtml: '3-finger Dex3 hand IK · 0 local demonstrations', r: '65%', rc: 'ok' },
      ],
    },
    stapler: {
      title: 'Classify Staplers — First-Placement Precision Grasp',
      subHtml: `Source: <a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">keycharon/omega-HOME ↗</a> (Classify Gadgets, 180 eps) · Scored at first stapler placement`,
      stats: [{ text: 'Σ-0: 70%', ours: true }, { text: 'SONIC-native: 0%', ours: false }],
      cols: 'c3',
      cards: [
        { src: 'assets/videos/pub_stapler.mp4', poster: 'assets/posters/pub_stapler.jpg', spd: '2.0×', title: 'Public Demonstration', subHtml: `<a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">ω-HOME Dataset (HF) ↗</a>`, r: 'Dataset', rc: 'ref' },
        { src: 'assets/videos/ours_stapler.mp4', poster: 'assets/posters/ours_stapler.jpg', spd: '2.6×', title: 'Σ-0 Zero-Shot (Ours)', subHtml: 'Fine fingertip grasp under visual shift', r: '70%', rc: 'ok' },
        { src: 'assets/videos/sonic_stap_f.mp4', poster: 'assets/posters/sonic_stap_f.jpg', spd: '1.8×', title: 'SONIC-native Baseline', subHtml: 'Fails fine grasp on stapler (0 / 20)', r: '0%', rc: 'fail' },
      ],
    },
    wipe: {
      title: 'Wipe Table — Continuous Surface Contact',
      subHtml: `Source: <a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">keycharon/omega-HOME ↗</a> (Wipe Table, 168 eps) · SONIC-native: 20% (no baseline clip recorded)`,
      stats: [{ text: 'Σ-0: 100%', ours: true }, { text: 'SONIC-native: 20%', ours: false }],
      cols: 'c2',
      cards: [
        { src: 'assets/videos/pub_wipe.mp4', poster: 'assets/posters/pub_wipe.jpg', spd: '1.4×', title: 'Public Demonstration', subHtml: `<a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">ω-HOME Dataset (HF) ↗</a>`, r: 'Dataset', rc: 'ref' },
        { src: 'assets/videos/ours_wipe.mp4', poster: 'assets/posters/ours_wipe.jpg', spd: '2.7×', title: 'Σ-0 Zero-Shot (Ours)', subHtml: 'Full trial from arms at sides · 20 / 20', r: '100%', rc: 'ok' },
      ],
    },
    fruit: {
      title: 'Grab Fruit Bucket — Deep Squat & Lift',
      subHtml: `Source: <a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">keycharon/omega-HOME ↗</a> (Grab Fruit Bucket, 184 eps) · Full uncropped vertical view`,
      stats: [{ text: 'Σ-0: 65%', ours: true }, { text: 'SONIC-native: 30%', ours: false }],
      cols: 'c3',
      cards: [
        { src: 'assets/videos/pub_fruit.mp4', poster: 'assets/posters/pub_fruit.jpg', spd: '1.8×', title: 'Public Demonstration', subHtml: `<a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">ω-HOME Dataset (HF) ↗</a>`, r: 'Dataset', rc: 'ref' },
        { src: 'assets/videos/ours_fruit.mp4', poster: 'assets/posters/ours_fruit.jpg', spd: '2.5×', title: 'Σ-0 Zero-Shot (Ours)', subHtml: 'Stable two-leg squat & handle grasp', r: '65%', rc: 'ok' },
        { src: 'assets/videos/sonic_fruit.mp4', poster: 'assets/posters/sonic_fruit.jpg', spd: '3.2×', title: 'SONIC-native (Success Trial)', subHtml: 'Lower consistency across 20 trials', r: '30%', rc: 'ref' },
      ],
    },
    table: {
      title: 'Move Table — Bimanual Human–Robot Transport',
      subHtml: `Source: <a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">keycharon/omega-HOME ↗</a> (Move Table with Human, 180 eps) · Safety spotter at rear`,
      stats: [{ text: 'Σ-0: 70%', ours: true }, { text: 'SONIC-native: 40%', ours: false }],
      cols: 'c3',
      cards: [
        { src: 'assets/videos/pub_table.mp4', poster: 'assets/posters/pub_table.jpg', spd: '2.3×', title: 'Public Demonstration', subHtml: `<a class="ds-link" href="${HF_OMEGA}" target="_blank" rel="noopener">ω-HOME Dataset (HF) ↗</a>`, r: 'Dataset', rc: 'ref' },
        { src: 'assets/videos/ours_table.mp4', poster: 'assets/posters/ours_table.jpg', spd: '3.4×', title: 'Σ-0 Zero-Shot (Ours)', subHtml: 'Coordinated bimanual lift & walk', r: '70%', rc: 'ok' },
        { src: 'assets/videos/sonic_table_f.mp4', poster: 'assets/posters/sonic_table_f.jpg', spd: '1.0×', title: 'SONIC-native (Fail Trial)', subHtml: 'Unstable grip & early balance loss', r: '40%', rc: 'fail' },
      ],
    },
  };

  const zsStage = document.getElementById('zs-stage');
  const zsBtns = document.querySelectorAll('[data-zs]');

  function renderZS(key, playNow = false) {
    const t = ZS[key];
    if (!t || !zsStage) return;
    zsStage.innerHTML = `
      <div class="zs-top">
        <div><h3>${t.title}</h3><p>${t.subHtml}</p></div>
        <div class="zs-top-r">
          ${t.stats.map((s) => `<span class="zs-stat ${s.ours ? 'ours' : ''}">${s.text}</span>`).join('')}
          <button class="sync-pill" type="button" data-sync="#zs-stage">↻ Sync</button>
        </div>
      </div>
      <div class="vgrid ${t.cols}">
        ${t.cards.map((c) => `
          <figure class="vpanel">
            <div class="vscreen">
              <video class="card-video" muted loop playsinline preload="none" data-src="${c.src}" poster="${c.poster}"></video>
              <span class="vspd">${c.spd}</span>
              <button class="vzoom" type="button" data-open-film="${c.src}" data-film-cap="${t.title} · ${c.title}">⤢</button>
              <div class="vpaused"><span>Paused</span></div>
            </div>
            <figcaption>
              <div class="vcap-l"><b>${c.title}</b>${c.subHtml}</div>
              <span class="vcap-r ${c.rc}">${c.r}</span>
            </figcaption>
          </figure>
        `).join('')}
      </div>`;
    bindVideos(zsStage);
    bindSync(zsStage);
    bindFilmTriggers(zsStage);
    if (playNow) zsStage.querySelectorAll('video').forEach((v) => seekAndPlay(v, 0));
  }

  zsBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      zsBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      renderZS(btn.dataset.zs, true);
    });
  });
  renderZS('pour', false);

  // ==================== 7. ANIMATED CHARTS & ABLATIONS ====================
  const poolingSvg = document.getElementById('pooling-svg');
  const poolingChartBox = document.getElementById('pooling-chart-box');
  const chartsVid = document.getElementById('charts-vid');
  const toggleChartVidBtn = document.getElementById('toggle-chart-vid');

  function animateSvgBars() {
    if (!poolingSvg) return;
    const bars = Array.from(poolingSvg.querySelectorAll('.svg-bar'));
    const vals = Array.from(poolingSvg.querySelectorAll('.svg-val'));
    const t0 = performance.now();
    const dur = 760;
    function step(now) {
      let more = false;
      bars.forEach((b, i) => {
        const target = parseFloat(b.dataset.val || '0');
        const p = Math.min(1, Math.max(0, (now - t0 - i * 65) / dur));
        if (p < 1) more = true;
        const cur = target * easeOutCubic(p);
        const h = cur * 2.2;
        b.setAttribute('y', (250 - h).toFixed(1));
        b.setAttribute('height', h.toFixed(1));
        if (vals[i]) {
          vals[i].setAttribute('y', (250 - h - 8).toFixed(1));
          vals[i].textContent = `${cur.toFixed(1)}%`;
        }
      });
      if (more) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.getElementById('replay-bars')?.addEventListener('click', () => {
    poolingChartBox?.classList.remove('is-video');
    if (toggleChartVidBtn) toggleChartVidBtn.textContent = '▶ Video';
    chartsVid?.pause();
    animateSvgBars();
  });

  toggleChartVidBtn?.addEventListener('click', () => {
    if (!poolingChartBox || !chartsVid) return;
    const show = !poolingChartBox.classList.contains('is-video');
    poolingChartBox.classList.toggle('is-video', show);
    toggleChartVidBtn.textContent = show ? '📊 Chart' : '▶ Video';
    if (show) seekAndPlay(chartsVid, 0);
    else chartsVid.pause();
  });

  const ablBox = document.getElementById('abl-bars-box');
  function animateAblBars() {
    if (!ablBox) return;
    const fills = Array.from(ablBox.querySelectorAll('.abl-fill'));
    fills.forEach((f) => { f.style.transition = 'none'; f.style.width = '0%'; });
    void ablBox.offsetWidth;
    fills.forEach((f, i) => {
      setTimeout(() => { f.style.transition = ''; f.style.width = `${f.dataset.w}%`; }, i * 80);
    });
  }
  document.getElementById('replay-abl')?.addEventListener('click', animateAblBars);

  // Scroll Reveal
  let barsDone = false;
  let ablDone = false;
  const rvIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        rvIO.unobserve(e.target);
        if (e.target === poolingChartBox && !barsDone) { barsDone = true; animateSvgBars(); }
        if (e.target === ablBox && !ablDone) { ablDone = true; animateAblBars(); }
      });
    },
    { rootMargin: '100px 0px', threshold: 0.01 }
  );
  document.querySelectorAll('.rv').forEach((el) => rvIO.observe(el));

  // ==================== 8. FULL-SCREEN CINEMA / IMAGE DIALOG ====================
  const dlg = document.getElementById('filmDialog');
  const dlgVid = document.getElementById('filmVideo');
  const dlgImg = document.getElementById('filmImg');
  const dlgCap = document.getElementById('filmCap');

  function closeFilm() {
    dlgVid.pause();
    dlgVid.removeAttribute('src');
    if (dlg.open) dlg.close();
  }

  function bindFilmTriggers(root) {
    root.querySelectorAll('[data-open-film]').forEach((el) => {
      if (el.dataset.fBound) return;
      el.dataset.fBound = '1';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        dlgImg.style.display = 'none';
        dlgVid.style.display = 'block';
        dlgVid.src = el.dataset.openFilm;
        dlgVid.currentTime = 0;
        dlgCap.textContent = el.dataset.filmCap || '';
        dlg.showModal();
        dlgVid.play().catch(() => {});
      });
    });
    root.querySelectorAll('[data-open-img]').forEach((el) => {
      if (el.dataset.iBound) return;
      el.dataset.iBound = '1';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        dlgVid.pause();
        dlgVid.style.display = 'none';
        dlgImg.src = el.dataset.openImg;
        dlgImg.style.display = 'block';
        dlgCap.textContent = el.dataset.filmCap || '';
        dlg.showModal();
      });
    });
  }
  bindFilmTriggers(document);

  document.getElementById('filmClose')?.addEventListener('click', closeFilm);
  dlg?.addEventListener('click', (e) => { if (e.target === dlg) closeFilm(); });
  dlg?.addEventListener('close', () => { dlgVid.pause(); dlgVid.removeAttribute('src'); });

  // ==================== 9. BIBTEX COPY ====================
  const copyBtn = document.getElementById('bibCopy');
  const bibText = document.getElementById('bibText');
  copyBtn?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(bibText.textContent.trim()); } catch {}
    copyBtn.classList.add('copied');
    copyBtn.textContent = 'Copied';
    setTimeout(() => { copyBtn.classList.remove('copied'); copyBtn.textContent = 'Copy'; }, 1600);
  });
})();
