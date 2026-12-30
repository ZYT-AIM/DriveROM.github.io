/* ========================================================================
 * DriveROM project page
 *  - Teaser carousel: N synced videos per slide, hover to pause, resume on
 *    leave, advance when all videos in the slide have ended.
 *  - Scene simulation: hover-to-play cards with a Generated / Log toggle.
 *  - Comparisons: synced multi-method rows switched by case buttons.
 * ====================================================================== */

(function () {
  'use strict';

  const VIDEO_ROOT = './static/videos';

  /* ---------------------------------------------------------------------
   * Data configuration
   * ------------------------------------------------------------------- */

  const SCENE_ROWS = [
    {
      title: 'Maneuver',
      subs: [
        {
          label: 'Turn Left', dir: 'turn_left',
          ids: [
            '024b7840-7f30-47d5-b597-826f5130f5f1',
            '26e09610-6ae7-4feb-8f46-ba61acb15529',
            '46621e03-f871-4bad-8724-30c2cf7d332c',
            '526992a8-00c0-4eda-b77d-e548e4a47055',
          ],
        },
        {
          label: 'Turn Right', dir: 'turn_right',
          ids: [
            '6d993f57-fc4b-4f57-b498-4ee542f85fe7',
            'bf3ded24-0281-4c69-9dc6-dacac3949523',
            'c5f83fe5-dc7d-497c-a78d-7b5cd235f124',
            'f623351d-c5de-445f-9eec-5cd4f0124719',
          ],
        },
        {
          label: 'Change Lane', dir: 'change_lane',
          ids: [
            'dca17447-5e49-4a15-816a-607966208320',
            'eea8301a-0020-4707-9791-b38bf7ce7b36',
            'f7043635-0152-4a4e-8609-72cb2dcd0b72',
            '29773bdb-cfbc-4b75-a5d4-74a345ffe391',
          ],
        },
        {
          label: 'Bumpy Road', dir: 'bumpy_road',
          ids: [
            '959cafb8-b5f5-4f44-bb51-ae485196125d',
            '7568461e-c56e-466d-8491-89375c1e6f82',
          ],
        },
      ],
    },
    {
      title: 'Time of Day',
      subs: [
        {
          label: 'Daylight', dir: 'daylight',
          ids: [
            '70c5cdf6-c205-4481-8499-58bc885068aa',
            'b2bc13a4-0ae8-4a91-a7ce-0a2b33196077',
            'f71bbb6c-d90b-4953-a0d1-f458eefa82da',
            '232482fd-7b7d-454b-b82f-2ca856aeb581',
          ],
        },
        {
          label: 'Night', dir: 'night',
          ids: [
            '18034c30-c0d7-4f44-bc74-53a58f687622',
            '448bc0d8-55ca-4638-b542-c17d6f9e3780',
            '44c3feaf-c964-4936-b872-30e585cf3f0b',
            '6c6ee571-a3c6-461d-bab0-4aa574f69f8d',
          ],
        },
      ],
    },
    {
      title: 'Weather',
      subs: [
        {
          label: 'Rainy', dir: 'rainy',
          ids: [
            'afeedb25-1fea-4314-a915-40d1440c1e14',
            '4f1bffb8-5daf-4c20-bf6b-430e77291e70',
            'b0de54a6-45a5-408c-a73e-dc14ad866106',
            'c3654273-fe61-4742-b28f-5e6f3aab785f',
          ],
        },
        {
          label: 'Foggy', dir: 'foggy',
          ids: [
            '4f07832f-24a5-4d59-9c4f-bfe7509d7f5c',
            '4f3eab5b-458d-480a-8e56-acc4eec2096c',
          ],
        },
        {
          label: 'Snowy', dir: 'snowy',
          ids: [
            'c835a1e0-92d7-493d-9224-f48a998d3c84',
            '6e993c05-4fb2-4f22-adca-4bcbf8f1cc5b',
          ],
        },
      ],
    },
  ];

  const V2V = {
    dir: 'v2v',
    methods: [
      { key: 'gen3c', label: 'Gen3C (V2V)' },
      { key: 'recammaster', label: 'ReCamMaster*' },
      { key: 'hydra', label: 'HyDRA*' },
      { key: 'ours', label: 'DriveROM (Ours)', ours: true },
      { key: 'gt', label: 'Ground Truth' },
    ],
    cases: ['2cea', '7c2c', 'f7bb', 'a8d1'],
  };

  const I2V = {
    dir: 'i2v',
    methods: [
      { key: 'vista', label: 'Vista' },
      { key: 'gen3c', label: 'Gen3C (I2V)' },
      { key: 'lingbot', label: 'LingBot-World' },
      { key: 'ours', label: 'DriveROM (Ours)', ours: true },
      { key: 'gt', label: 'Ground Truth' },
    ],
    cases: ['3ac3', '2bd5', '13f7', '680b'],
  };

  /* ---------------------------------------------------------------------
   * Helpers
   * ------------------------------------------------------------------- */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeVideo(src, opts) {
    opts = opts || {};
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.disablePictureInPicture = true;
    v.preload = opts.preload || 'metadata';
    if (opts.loop) v.loop = true;
    v.src = src;
    return v;
  }

  function safePlay(v) {
    const p = v.play();
    if (p && typeof p.catch === 'function') p.catch(function () {});
  }

  function resetVideo(v) {
    v.pause();
    try { v.currentTime = 0; } catch (e) { /* metadata not loaded yet */ }
  }

  /* ---------------------------------------------------------------------
   * SyncedSlides
   *   slides: array of elements, each containing one or more <video>.
   *   Exactly one slide is visible; all its videos play together.
   * ------------------------------------------------------------------- */

  function SyncedSlides(slides, onChange) {
    this.slides = slides;
    this.onChange = onChange || function () {};
    this.index = -1;
    this.hovered = false;
    this._token = 0;

    const self = this;
    slides.forEach(function (slide, i) {
      self._videos(i).forEach(function (v) {
        v.addEventListener('ended', function () { self._onEnded(i); });
      });
      slide.addEventListener('mouseenter', function () {
        self.hovered = true;
        if (i === self.index) self._videos(i).forEach(function (v) { v.pause(); });
      });
      slide.addEventListener('mouseleave', function () {
        self.hovered = false;
        if (i === self.index) {
          self._videos(i).forEach(function (v) { if (!v.ended) safePlay(v); });
        }
      });
    });
  }

  SyncedSlides.prototype._videos = function (i) {
    return Array.prototype.slice.call(this.slides[i].querySelectorAll('video'));
  };

  SyncedSlides.prototype._onEnded = function (i) {
    if (i !== this.index) return;
    const vids = this._videos(i);
    if (vids.every(function (v) { return v.ended; })) this.next();
  };

  SyncedSlides.prototype.show = function (i) {
    const self = this;
    const n = this.slides.length;
    i = ((i % n) + n) % n;

    this.slides.forEach(function (slide, j) {
      const active = j === i;
      slide.classList.toggle('is-active', active);
      if (!active) self._videos(j).forEach(resetVideo);
    });
    this.index = i;

    const vids = this._videos(i);
    vids.forEach(function (v) {
      resetVideo(v);
      v.preload = 'auto';
    });

    // Warm the neighbouring slide so the transition is seamless.
    this._videos((i + 1) % n).forEach(function (v) { v.preload = 'auto'; });

    // Wait until every video can play so that they start in lock-step.
    const token = ++this._token;
    const ready = vids.map(function (v) {
      if (v.readyState >= 3) return Promise.resolve();
      return new Promise(function (resolve) {
        const done = function () {
          v.removeEventListener('canplay', done);
          v.removeEventListener('error', done);
          resolve();
        };
        v.addEventListener('canplay', done);
        v.addEventListener('error', done);
        setTimeout(done, 3000);
      });
    });
    Promise.all(ready).then(function () {
      if (token !== self._token) return;
      if (!self.hovered) self._startSynced(vids, token);
    });

    this.onChange(i);
  };

  // Start all videos together, then realign any straggler to the leader once
  // every element has actually begun rendering frames.
  SyncedSlides.prototype._startSynced = function (vids, token) {
    const self = this;
    let started = 0;
    const onPlaying = function () {
      this.removeEventListener('playing', onPlaying);
      started += 1;
      if (started !== vids.length || token !== self._token) return;
      const lead = Math.max.apply(null, vids.map(function (v) { return v.currentTime; }));
      vids.forEach(function (v) {
        if (lead - v.currentTime > 0.08) {
          try { v.currentTime = lead; } catch (e) { /* ignore */ }
        }
      });
    };
    vids.forEach(function (v) {
      v.addEventListener('playing', onPlaying);
      safePlay(v);
    });
  };

  SyncedSlides.prototype.next = function () { this.show(this.index + 1); };
  SyncedSlides.prototype.prev = function () { this.show(this.index - 1); };

  /* ---------------------------------------------------------------------
   * Teaser carousel
   * ------------------------------------------------------------------- */

  function initTeaser() {
    const wrapper = document.getElementById('teaser-carousel');
    if (!wrapper) return;

    const slides = Array.prototype.slice.call(wrapper.querySelectorAll('.carousel-slide'));
    const dotsContainer = wrapper.querySelector('.carousel-dots');
    const dots = [];

    const carousel = new SyncedSlides(slides, function (i) {
      dots.forEach(function (d, j) { d.classList.toggle('active', j === i); });
    });

    slides.forEach(function (_, i) {
      const dot = el('span', 'dot');
      dot.addEventListener('click', function () { carousel.show(i); });
      dotsContainer.appendChild(dot);
      dots.push(dot);
    });

    wrapper.querySelector('.carousel-arrow.left').addEventListener('click', function () { carousel.prev(); });
    wrapper.querySelector('.carousel-arrow.right').addEventListener('click', function () { carousel.next(); });

    carousel.show(0);
  }

  /* ---------------------------------------------------------------------
   * Diverse driving scene simulation
   * ------------------------------------------------------------------- */

  function makeSceneCard(base) {
    const card = el('div', 'scene-card');
    const gen = makeVideo(base + '_seg002.mp4', { loop: true });
    const log = makeVideo(base + '_seg001.mp4', { loop: true });
    log.classList.add('is-hidden');

    const label = el('div', 'glass-label', 'Generated Video');
    const toggle = el('button', 'glass-toggle', 'Show Log');
    toggle.type = 'button';

    let showingLog = false;
    let hovered = false;
    const current = function () { return showingLog ? log : gen; };

    card.addEventListener('mouseenter', function () {
      hovered = true;
      safePlay(current());
    });
    card.addEventListener('mouseleave', function () {
      hovered = false;
      resetVideo(current());
    });

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      const prev = current();
      resetVideo(prev);
      prev.classList.add('is-hidden');

      showingLog = !showingLog;
      const next = current();
      next.classList.remove('is-hidden');
      label.textContent = showingLog ? 'Real Driving Log' : 'Generated Video';
      toggle.textContent = showingLog ? 'Show Video' : 'Show Log';
      if (hovered) safePlay(next);
    });

    card.appendChild(gen);
    card.appendChild(log);
    card.appendChild(label);
    card.appendChild(toggle);
    return card;
  }

  function initSceneSim() {
    const root = document.getElementById('scene-sim');
    if (!root) return;

    SCENE_ROWS.forEach(function (row) {
      const rowEl = el('div', 'scene-row');
      rowEl.appendChild(el('h3', 'scene-row-title', row.title));

      const grid = el('div', 'video-row scene-grid');
      const buttons = el('div', 'tab-buttons');
      const btnEls = [];

      const renderSub = function (idx) {
        const sub = row.subs[idx];
        grid.innerHTML = '';
        grid.className = 'video-row scene-grid count-' + sub.ids.length;
        sub.ids.forEach(function (id) {
          grid.appendChild(makeSceneCard(VIDEO_ROOT + '/' + sub.dir + '/' + id));
        });
        btnEls.forEach(function (b, j) { b.classList.toggle('is-active', j === idx); });
      };

      row.subs.forEach(function (sub, idx) {
        const btn = el('button', 'tab-btn', sub.label);
        btn.type = 'button';
        btn.addEventListener('click', function () { renderSub(idx); });
        buttons.appendChild(btn);
        btnEls.push(btn);
      });

      rowEl.appendChild(grid);
      rowEl.appendChild(buttons);
      root.appendChild(rowEl);
      renderSub(0);
    });
  }

  /* ---------------------------------------------------------------------
   * Method comparisons (V2V / I2V)
   * ------------------------------------------------------------------- */

  function initComparison(rootId, cfg) {
    const root = document.getElementById(rootId);
    if (!root) return;

    // Method names above each column.
    const header = el('div', 'video-row cols-' + cfg.methods.length);
    cfg.methods.forEach(function (m) {
      header.appendChild(el('div', 'method-label' + (m.ours ? ' is-ours' : ''), m.label));
    });
    root.appendChild(header);

    // One slide per case, each holding all method videos.
    const track = el('div', 'comparison-track');
    const slides = cfg.cases.map(function (caseId, ci) {
      const slide = el('div', 'comparison-slide');
      const rowEl = el('div', 'video-row cols-' + cfg.methods.length);
      cfg.methods.forEach(function (m) {
        const cell = el('div', 'video-cell');
        cell.appendChild(makeVideo(
          VIDEO_ROOT + '/' + cfg.dir + '/' + caseId + '_' + m.key + '.mp4',
          { preload: ci === 0 ? 'auto' : 'metadata' }
        ));
        rowEl.appendChild(cell);
      });
      slide.appendChild(rowEl);
      track.appendChild(slide);
      return slide;
    });
    root.appendChild(track);

    // Case buttons.
    const buttons = el('div', 'tab-buttons');
    const btnEls = [];
    const group = new SyncedSlides(slides, function (i) {
      btnEls.forEach(function (b, j) { b.classList.toggle('is-active', j === i); });
    });
    cfg.cases.forEach(function (_, i) {
      const btn = el('button', 'tab-btn', 'Case ' + (i + 1));
      btn.type = 'button';
      btn.addEventListener('click', function () { group.show(i); });
      buttons.appendChild(btn);
      btnEls.push(btn);
    });
    root.appendChild(buttons);

    group.show(0);
  }

  /* ---------------------------------------------------------------------
   * Bootstrap
   * ------------------------------------------------------------------- */

  document.addEventListener('DOMContentLoaded', function () {
    initTeaser();
    initSceneSim();
    initComparison('v2v-comparison', V2V);
    initComparison('i2v-comparison', I2V);
  });
})();
