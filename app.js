(function () {
  'use strict';

  const fxRnd = (a, b) => a + Math.random() * (b - a);
  const largeur = () => window.innerWidth;
  const hauteur = () => window.innerHeight;

  const DERIVE_PROF = { dx: -5, dy: 0 };   /* deplacement profondeur */

  function lireReagit(txt) {
    const o = {};
    (txt || '').split(',').forEach((morceau) => {
      const [k, v] = morceau.split(':').map((s) => s.trim());
      if (!k) return;
      o[k] = v !== '' && !isNaN(+v) ? +v : v;
    });
    return o;
  }

  /* reactions scroll */
  window.reactionsScroll = function (tl, scene, t, duree) {
    scene.querySelectorAll('[data-reagit], [data-prof]').forEach((el) => {
      const c = lireReagit(el.dataset.reagit);

      /* parallaxe profondeur */
      if (el.dataset.prof !== undefined) {
        const p = parseFloat(el.dataset.prof) || 0;
        c.dx = (c.dx || 0) + DERIVE_PROF.dx * p;
        c.dy = (c.dy || 0) + DERIVE_PROF.dy * p;
      }

      /* etat initial */
      const base = (p) => gsap.getProperty(el, p);
      const de = {};
      const vers = { duration: duree, ease: c.ease || 'none', immediateRender: false };

      if (c.dx !== undefined) { const b = base('x'); de.x = b; vers.x = () => b + largeur() * c.dx / 100; }
      if (c.dy !== undefined) { const b = base('y'); de.y = b; vers.y = () => b + hauteur() * c.dy / 100; }
      if (c.rot !== undefined) { const b = base('rotation'); de.rotation = b; vers.rotation = b + c.rot; }
      if (c.zoom !== undefined) {
        const sx = base('scaleX'), sy = base('scaleY');
        de.scaleX = sx; de.scaleY = sy;
        vers.scaleX = sx * c.zoom; vers.scaleY = sy * c.zoom;
      }
      if (c.op !== undefined) {
        const b = parseFloat(getComputedStyle(el).opacity);
        de.opacity = isNaN(b) ? 1 : b;
        vers.opacity = c.op;
      }
      tl.fromTo(el, de, vers, t);
    });
  };

  /* bulles dialogue */
  function decouperEnMots(p) {
    if (p.dataset.pret) return Array.from(p.querySelectorAll('.mot'));
    const mots = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    const spans = mots.map((m, i) => {
      const s = document.createElement('span');
      s.className = 'mot';
      s.textContent = m;
      p.appendChild(s);
      if (i < mots.length - 1) p.appendChild(document.createTextNode(' '));
      return s;
    });
    p.dataset.pret = '1';
    return spans;
  }

  window.placerBulles = function (tl, scene, t) {
    const bulles = Array.from(scene.querySelectorAll('.bulle'));
    bulles.forEach((b, i) => {
      const p = b.querySelector('.bulle__texte');
      if (!p) return;

      /* etiquette personnage */
      if (b.dataset.qui && !b.querySelector('.bulle__qui')) {
        const q = document.createElement('span');
        q.className = 'bulle__qui';
        q.textContent = b.dataset.qui;
        b.insertBefore(q, b.firstChild);
      }

      const mots = decouperEnMots(p);
      const debut = b.dataset.debut !== undefined ? parseFloat(b.dataset.debut) : 1 + i * 3.4;
      const vitesse = b.dataset.vitesse !== undefined ? parseFloat(b.dataset.vitesse) : 0.12;
      const reste = b.dataset.reste !== undefined ? parseFloat(b.dataset.reste) : 1.6;

      const t0 = t + debut;
      const tTexte = t0 + 0.45;                                   /* delai texte */
      const tFinTexte = tTexte + (mots.length - 1) * vitesse + 0.25;

      /* apparition bulle */
      tl.fromTo(b,
        { autoAlpha: 0, scale: 0.6, y: 14 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2)', immediateRender: false },
        t0);

      /* revelation mots */
      tl.fromTo(mots,
        { opacity: 0, y: 5 },
        { opacity: 1, y: 0, duration: 0.25, ease: 'none', stagger: vitesse, immediateRender: false },
        tTexte);

      /* fleche fin */
      const fleche = b.querySelector('.bulle__fleche');
      if (fleche) {
        tl.fromTo(fleche, { opacity: 0 }, { opacity: 1, duration: 0.2, immediateRender: false }, tFinTexte);
      }

      /* disparition bulle */
      tl.to(b, { autoAlpha: 0, y: -12, duration: 0.6, ease: 'power1.in' }, tFinTexte + reste);
    });
  };

  /* helpers dom */
  function fab(parent, classe, style, tag) {
    const e = document.createElement(tag || 'div');
    e.className = classe;
    if (style) Object.keys(style).forEach((k) => {
      if (k.startsWith('--')) e.style.setProperty(k, style[k]);   /* variables css */
      else e.style[k] = style[k];
    });
    parent.appendChild(e);
    return e;
  }

  /* sprite vol */
  function fabVol(parent, { classe, top, k, base, dur, delay, retour, ratio, reagit }) {
    const vol = fab(parent, 'fx-vol' + (retour ? ' fx-vol--retour' : ''), {
      top: top + '%',
      animationDuration: dur + 's',
      animationDelay: delay + 's',
    });
    if (reagit) vol.dataset.reagit = reagit;
    const sp = fab(vol, 'sp ' + classe, {
      width: `calc(var(--u) * ${Math.round(base * k)})`,
      height: `calc(var(--u) * ${Math.round(base * k * ratio)})`,
      animationDelay: (Math.random() * -1).toFixed(2) + 's, ' + (Math.random() * -3).toFixed(2) + 's',
    });
    if (retour) sp.style.scale = '-1 1';
    return vol;
  }

  /* ambiance ile */
  function ambianceIle() {
    const brumeFond = document.getElementById('ile-brume-fond');
    const ciel = document.getElementById('ile-ciel');
    const fumees = document.getElementById('ile-fumees');
    const mer = document.getElementById('ile-mer');
    const brumeDevant = document.getElementById('ile-brume-devant');
    if (!ciel || !mer) return;

    /* bancs brume */
    const bancs = (parent, liste) => liste.forEach((b) => {
      const img = fab(parent, 'fx-brume', {
        top: b.top + '%',
        width: b.w + '%',
        opacity: b.op,
        animationDuration: b.dur + 's',
        animationDelay: b.delay + 's',
      }, 'img');
      img.src = `assets/ile/brume-${b.n}.webp`;
      img.alt = '';
      img.dataset.prof = b.prof;           /* parallaxe brume */
      if (b.flip) img.style.transform = 'scaleX(-1)';
    });
    bancs(brumeFond, [
      { n: 1, top: 16, w: 70, op: .75, dur: 260, delay: -40,  prof: .3, flip: false },
      { n: 3, top: 30, w: 80, op: .85, dur: 210, delay: -150, prof: .5, flip: true  },
      { n: 2, top: 46, w: 65, op: .8,  dur: 180, delay: -90,  prof: .7, flip: false },
    ]);
    if (brumeDevant) bancs(brumeDevant, [
      { n: 2, top: 57, w: 90, op: .7, dur: 150, delay: -60,  prof: 1.1, flip: true },
      { n: 1, top: 66, w: 75, op: .5, dur: 130, delay: -100, prof: 1.4, flip: false },
    ]);

    /* oiseaux ile */
    /* ratios sprites */
    const MAC = { classe: 'sp--macareux', base: 150, ratio: 9 / 19 };
    const MOU = { classe: 'sp--mouette',  base: 110, ratio: 24 / 68 };
    [
      { ...MAC, top: 14, k: 1.0,  dur: 46, delay: -8,  reagit: 'dx:4, dy:-5' },
      { ...MAC, top: 20, k: .8,   dur: 52, delay: -12, reagit: 'dx:4, dy:-5' },
      { ...MAC, top: 54, k: .7,   dur: 38, delay: -22, retour: true, reagit: 'dx:-3, dy:-2' },  /* vol retour */
      { ...MAC, top: 27, k: 1.15, dur: 60, delay: -45, retour: true, reagit: 'dx:-4, dy:-4' },
      { ...MOU, top: 9,  k: 1.1,  dur: 56, delay: -30, reagit: 'dx:5, dy:-6' },
      { ...MOU, top: 36, k: .8,   dur: 70, delay: -3,  reagit: 'dx:5, dy:-3' },
    ].forEach((o) => fabVol(ciel, o));

    /* fumee maisons */
    if (fumees) {
      [[700, 712], [802, 706], [901, 708], [1013, 712]].forEach(([x, y], h) => {
        for (let i = 0; i < 3; i++) {
          const f = fab(fumees, 'fx-fumee', {
            left: (x / 2048 * 100) + '%',
            top: (y / 1280 * 100) + '%',
            animationDelay: (i * -2.2 - h * .7).toFixed(2) + 's',
            animationDuration: fxRnd(6, 7.5).toFixed(1) + 's',
          }, 'img');
          f.src = 'assets/sprites/sp_fumee.webp';
          f.alt = '';
        }
      });
    }

    /* effets mer */
    for (let i = 0; i < 30; i++) {
      fab(mer, 'roy__etincelle', {
        left: fxRnd(1, 98) + '%', top: fxRnd(66, 98) + '%',
        animationDelay: fxRnd(-3.2, 0).toFixed(2) + 's',
        animationDuration: fxRnd(2.4, 4.6).toFixed(2) + 's',
      }, 'i');
    }
    for (let i = 0; i < 12; i++) {
      fab(mer, 'roy__ecume', {
        left: fxRnd(0, 92) + '%', top: fxRnd(68, 97) + '%', width: fxRnd(4, 9) + '%',
        animationDuration: fxRnd(7, 13).toFixed(1) + 's',
        animationDelay: fxRnd(-12, 0).toFixed(1) + 's',
      }, 'i');
    }
    for (let i = 0; i < 9; i++) {                           /* ressac plage */
      fab(mer, 'fx-ressac', {
        left: (i * 5.6 + fxRnd(-1, 1)) + '%', top: (63.4 + fxRnd(-.4, .6)) + '%',
        width: fxRnd(4, 6.5) + '%',
        animationDelay: (i * -.55).toFixed(2) + 's',
      }, 'i');
    }
  }

  /* ambiance navigation */
  function ambianceNav() {
    const calque = document.getElementById('nav-calque');
    if (!calque) return;

    /* etoiles navigation */
    for (let i = 0; i < 18; i++) {
      fab(calque, 'fx-etoile', {
        left: fxRnd(1, 99) + '%', top: fxRnd(.5, 9) + '%',
        animationDelay: fxRnd(-4, 0).toFixed(2) + 's',
        animationDuration: fxRnd(2.2, 4.4).toFixed(2) + 's',
      }, 'i');
    }

    /* nuages soir */
    [
      { n: 2, top: 1,  w: 15, dur: 200, delay: -60,  op: .85, prof: .6 },
      { n: 1, top: 8,  w: 10, dur: 260, delay: -170, op: .8,  prof: .35, flip: true },
      { n: 3, top: 4,  w: 12, dur: 170, delay: -20,  op: .9,  prof: .5 },
      { n: 2, top: 13, w: 9, dur: 300, delay: -240, op: .7,  prof: .25, flip: true },
    ].forEach((c) => {
      const img = fab(calque, 'fx-nuage-soir', {
        top: c.top + '%', width: c.w + '%', opacity: c.op,
        animationDuration: c.dur + 's', animationDelay: c.delay + 's',
      }, 'img');
      img.src = `assets/nav/nuage-soir-${c.n}.webp`;
      img.alt = '';
      img.dataset.prof = c.prof;
      if (c.flip) img.style.transform = 'scaleX(-1)';
    });

    /* mouettes sombres */
    const MOU = { classe: 'sp--mouette sp--mouette-sombre', base: 100, ratio: 24 / 68 };
    [
      { ...MOU, top: 11, k: 1.0, dur: 54, delay: -10, reagit: 'dx:6, dy:-8' },
      { ...MOU, top: 17, k: .75, dur: 66, delay: -36, reagit: 'dx:6, dy:-6' },
      { ...MOU, top: 6,  k: .6,  dur: 80, delay: -55, reagit: 'dx:7, dy:-5' },
    ].forEach((o) => fabVol(calque, o));

    /* etincelles dorees */
    for (let i = 0; i < 34; i++) {
      fab(calque, 'roy__etincelle fx-etincelle-or', {
        left: fxRnd(0, 99) + '%', top: fxRnd(80, 99) + '%',
        animationDelay: fxRnd(-3.2, 0).toFixed(2) + 's',
        animationDuration: fxRnd(2.2, 4.2).toFixed(2) + 's',
      }, 'i');
    }

    /* embruns coque */
    for (let i = 0; i < 14; i++) {
      fab(calque, 'fx-embrun', {
        left: fxRnd(24, 82) + '%', top: '92.5%',
        '--dx': fxRnd(-5, 5).toFixed(1) + 'vw',
        animationDelay: fxRnd(-2, 0).toFixed(2) + 's',
        animationDuration: fxRnd(.9, 1.7).toFixed(2) + 's',
      }, 'i');
    }

    /* poissons sautants */
    ['nav-poisson-1', 'nav-poisson-2'].forEach((id, i) => {
      const p = fab(calque, 'fx-poisson', { left: (i ? 70 : 14) + '%', top: '90%' }, 'img');
      p.id = id;
      p.src = 'assets/sprites/sp_poisson.webp';
      p.alt = '';
    });
  }

  /* saut poisson */
  window.sautPoisson = function (tl, el, t, duree, sens = 1) {
    if (!el) return;
    const h = duree / 2;
    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, immediateRender: false }, t);
    tl.fromTo(el, { x: 0, rotation: -40 * sens }, { x: () => largeur() * 0.09 * sens, rotation: 40 * sens, duration: duree, ease: 'none', immediateRender: false }, t);
    tl.fromTo(el, { y: 0 }, { y: () => -hauteur() * 0.16, duration: h, ease: 'power2.out', immediateRender: false }, t);
    tl.to(el, { y: 0, duration: h, ease: 'power2.in' }, t + h);
    tl.to(el, { autoAlpha: 0, duration: 0.01 }, t + duree);
  };

  /* ambiances scenes sv */
  function ambianceScenesSV() {
    /* braises feu */
    const braises = document.getElementById('dial-braises');
    if (braises) {
      for (let i = 0; i < 16; i++) {
        fab(braises, 'fx-braise', {
          left: (50 + fxRnd(-2.5, 2.5)) + '%', top: (74 + fxRnd(-1, 1)) + '%',
          '--dx': 'calc(var(--u) * ' + Math.round(fxRnd(-90, 90)) + ')',
          animationDelay: fxRnd(-3.2, 0).toFixed(2) + 's',
          animationDuration: fxRnd(2.4, 4).toFixed(2) + 's',
        });
      }
    }

    /* helper brume */
    const brume = (parent, liste) => parent && liste.forEach((b) => {
      const img = fab(parent, 'fx-brume', {
        top: b.top + '%', width: b.w + '%', opacity: b.op,
        animationDuration: b.dur + 's', animationDelay: b.delay + 's',
      }, 'img');
      img.src = 'assets/ile/brume-' + b.n + '.webp';
      img.alt = '';
      img.dataset.prof = b.prof;               /* parallaxe brume */
      if (b.flip) img.style.transform = 'scaleX(-1)';
    });
    /* helper etincelles */
    const etincelles = (parent, n, y0, y1) => {
      if (!parent) return;
      for (let i = 0; i < n; i++) {
        fab(parent, 'roy__etincelle', {
          left: fxRnd(1, 98) + '%', top: fxRnd(y0, y1) + '%',
          animationDelay: fxRnd(-3.2, 0).toFixed(2) + 's',
          animationDuration: fxRnd(2.4, 4.6).toFixed(2) + 's',
        }, 'i');
      }
    };

    /* brume etincelles radeau */
    brume(document.getElementById('radeau-brume'), [
      { n: 1, top: 44, w: 75, op: .55, dur: 240, delay: -60,  prof: .4,  flip: false },
      { n: 3, top: 54, w: 85, op: .5,  dur: 190, delay: -120, prof: .8,  flip: true  },
      { n: 2, top: 78, w: 90, op: .4,  dur: 150, delay: -30,  prof: 1.2, flip: false },
    ]);
    etincelles(document.getElementById('radeau-mer'), 22, 56, 98);


    /* scenes scenario */
    /* poussiere archives */
    const poussiere = document.getElementById('arch-poussiere');
    if (poussiere) for (let i = 0; i < 26; i++) {
      fab(poussiere, 'fx-poussiere', {
        left: fxRnd(48, 90) + '%', top: fxRnd(30, 85) + '%',
        '--dx': 'calc(var(--u) * ' + Math.round(fxRnd(-40, 40)) + ')',
        animationDelay: fxRnd(-9, 0).toFixed(2) + 's', animationDuration: fxRnd(7, 12).toFixed(1) + 's',
      });
    }
    /* etoiles nuit */
    const etoilesNuit = (id, n, ymax) => {
      const p = document.getElementById(id);
      if (p) for (let i = 0; i < n; i++) fab(p, 'fx-etoile-nuit', {
        left: fxRnd(0, 100) + '%', top: fxRnd(0, ymax) + '%',
        animationDelay: fxRnd(-3.4, 0).toFixed(2) + 's', animationDuration: fxRnd(2.4, 4.6).toFixed(2) + 's',
      });
    };
    etoilesNuit('mal-etoiles', 50, 40);
    etoilesNuit('pla-etoiles', 40, 32);
    brume(document.getElementById('mal-brume'), [
      { n: 1, top: 58, w: 85, op: .35, dur: 220, delay: -50, prof: .5, flip: false },
      { n: 3, top: 72, w: 90, op: .3,  dur: 170, delay: -90, prof: .9, flip: true  },
    ]);
    /* matin derive radeau calme */
    brume(document.getElementById('mat-brume'), [{ n: 1, top: 48, w: 80, op: .4, dur: 230, delay: -70, prof: .4, flip: false }]);
    etincelles(document.getElementById('mat-mer'), 24, 52, 98);
    brume(document.getElementById('der-brume'), [
      { n: 1, top: 46, w: 80, op: .5, dur: 240, delay: -60, prof: .4, flip: false },
      { n: 2, top: 70, w: 90, op: .4, dur: 160, delay: -30, prof: 1.1, flip: true },
    ]);
    etincelles(document.getElementById('der-mer'), 22, 52, 98);
    brume(document.getElementById('rca-brume'), [{ n: 3, top: 50, w: 85, op: .35, dur: 220, delay: -80, prof: .5, flip: true }]);
    etincelles(document.getElementById('rca-mer'), 24, 52, 98);
    /* oiseaux brume feroe */
    const ferCiel = document.getElementById('fer-ciel');
    if (ferCiel) [
      { classe: 'sp--macareux', base: 150, ratio: 9 / 19, top: 14, k: 1.0, dur: 46, delay: -8, reagit: 'dx:4, dy:-5' },
      { classe: 'sp--macareux', base: 150, ratio: 9 / 19, top: 24, k: .8, dur: 54, delay: -30, reagit: 'dx:4, dy:-4' },
      { classe: 'sp--mouette', base: 110, ratio: 24 / 68, top: 8, k: 1.0, dur: 60, delay: -20, reagit: 'dx:5, dy:-6' },
    ].forEach((o) => fabVol(ferCiel, o));
    brume(document.getElementById('fer-brume'), [{ n: 2, top: 36, w: 70, op: .45, dur: 200, delay: -40, prof: .6, flip: false }]);
    etincelles(document.getElementById('fer-etincelles'), 14, 48, 70);
    /* particules grotte */
    const gp = document.getElementById('gro-poussiere');
    if (gp) for (let i = 0; i < 30; i++) {
      fab(gp, 'fx-poussiere', {
        left: fxRnd(5, 95) + '%', top: fxRnd(30, 90) + '%', background: '#ffd9a0',
        '--dx': 'calc(var(--u) * ' + Math.round(fxRnd(-30, 30)) + ')',
        animationDelay: fxRnd(-9, 0).toFixed(2) + 's', animationDuration: fxRnd(6, 11).toFixed(1) + 's',
      });
    }
    etincelles(document.getElementById('pla-mer'), 18, 52, 66);

    /* groenland vinland */
    /* etincelles groenland */
    ['gl1-mer', 'gl2-mer', 'gl3-mer', 'gl4-mer'].forEach((id) => etincelles(document.getElementById(id), 14, 55, 95));
    /* vent fuite */
    const vent = document.getElementById('gl3-vent');
    if (vent) for (let i = 0; i < 26; i++) fab(vent, 'fx-vent', {
      left: fxRnd(-10, 60) + '%', top: fxRnd(5, 95) + '%', width: 'calc(var(--u) * ' + Math.round(fxRnd(120, 340)) + ')',
      animationDelay: fxRnd(-1, 0).toFixed(2) + 's', animationDuration: fxRnd(.6, 1.2).toFixed(2) + 's',
    });
    /* pluie vinland */
    ['vt-pluie', 'vc-pluie'].forEach((id) => {
      const p = document.getElementById(id);
      if (p) [{ n: 60, h: [30, 50], w: 2, dur: [1, 1.3], op: .35 }, { n: 50, h: [60, 100], w: 3, dur: [.6, .8], op: .6 }].forEach((c) => {
        for (let i = 0; i < c.n; i++) fab(p, 'fx-goutte', {
          left: fxRnd(-5, 115) + '%', width: `calc(var(--u) * ${c.w})`, height: `calc(var(--u) * ${Math.round(fxRnd(c.h[0], c.h[1]))})`,
          opacity: c.op, animationDuration: fxRnd(c.dur[0], c.dur[1]).toFixed(2) + 's', animationDelay: fxRnd(-2, 0).toFixed(2) + 's',
        });
      });
    });
    etincelles(document.getElementById('vr-mer'), 18, 52, 74);
    /* scintillements tresor */
    const sc = document.getElementById('vu-scintille');
    if (sc) for (let i = 0; i < 14; i++) fab(sc, 'fx-brille', {
      left: fxRnd(0, 95) + '%', top: fxRnd(0, 90) + '%',
      animationDelay: fxRnd(-2.4, 0).toFixed(2) + 's', animationDuration: fxRnd(1.6, 3).toFixed(2) + 's',
    });
    /* lucioles ruines */
    const lu = document.getElementById('vu-lucioles');
    if (lu) for (let i = 0; i < 16; i++) fab(lu, 'fx-luciole', {
      left: fxRnd(5, 95) + '%', top: fxRnd(45, 90) + '%',
      animationDelay: fxRnd(-7, 0).toFixed(2) + 's', animationDuration: fxRnd(5, 9).toFixed(1) + 's',
    });

    /* etoiles etincelles dataviz */
    const etoilesDv = document.getElementById('dv-etoiles');
    if (etoilesDv) {
      for (let i = 0; i < 70; i++) {
        fab(etoilesDv, 'fx-etoile-dv', {
          left: fxRnd(0, 100) + '%', top: fxRnd(0, 62) + '%',
          animationDelay: fxRnd(-3.4, 0).toFixed(2) + 's',
          animationDuration: fxRnd(2.4, 4.6).toFixed(2) + 's',
        });
      }
    }
    etincelles(document.getElementById('dv-mer'), 18, 5, 95);

    /* pluie embruns tempete */
    /* gouttes diagonales */
    /* plans profondeur */
    const pluie = document.getElementById('tempete-pluie');
    if (pluie) {
      [
        { n: 70, h: [26, 42], w: 2, dur: [1.05, 1.35], op: .35 },   /* plan loin */
        { n: 60, h: [44, 70], w: 3, dur: [.75, 1.0],   op: .55 },   /* plan milieu */
        { n: 34, h: [80, 130], w: 4, dur: [.55, .7],   op: .75 },   /* plan devant */
      ].forEach((c) => {
        for (let i = 0; i < c.n; i++) {
          fab(pluie, 'fx-goutte', {
            left: fxRnd(-5, 115) + '%',
            width: `calc(var(--u) * ${c.w})`,
            height: `calc(var(--u) * ${Math.round(fxRnd(c.h[0], c.h[1]))})`,
            opacity: c.op,
            animationDuration: fxRnd(c.dur[0], c.dur[1]).toFixed(2) + 's',
            animationDelay: fxRnd(-2, 0).toFixed(2) + 's',
          });
        }
      });
    }
    const embruns = document.getElementById('tempete-embruns');
    if (embruns) {
      for (let i = 0; i < 26; i++) {
        fab(embruns, 'fx-embruns', {
          left: fxRnd(2, 96) + '%', top: fxRnd(58, 92) + '%',
          '--dx': 'calc(var(--u) * ' + Math.round(fxRnd(-70, 40)) + ')',
          animationDelay: fxRnd(-1.6, 0).toFixed(2) + 's',
          animationDuration: fxRnd(1.1, 1.9).toFixed(2) + 's',
        });
      }
    }

    /* effets islande */
    brume(document.getElementById('isl-brume'), [
      { n: 1, top: 30, w: 70, op: .6, dur: 250, delay: -50,  prof: .3, flip: false },
      { n: 2, top: 42, w: 80, op: .55, dur: 200, delay: -140, prof: .6, flip: true },
    ]);
    const vapeur = document.getElementById('isl-vapeur');
    if (vapeur) {
      [700, 1100, 1400].forEach((x, h) => {          /* sources chaudes */
        for (let i = 0; i < 3; i++) {
          const f = fab(vapeur, 'fx-vapeur', {
            left: (x / 2048 * 100) + '%', top: (735 / 1280 * 100) + '%',
            animationDelay: (i * -2.7 - h * .9).toFixed(2) + 's',
            animationDuration: fxRnd(7.5, 9).toFixed(1) + 's',
          }, 'img');
          f.src = 'assets/sprites/sp_fumee.webp';
          f.alt = '';
        }
      });
    }
    const MOU = { classe: 'sp--mouette', base: 110, ratio: 24 / 68 };
    const cielIsl = document.getElementById('isl-ciel');
    if (cielIsl) [
      { ...MOU, top: 12, k: 1.1, dur: 58, delay: -20, reagit: 'dx:5, dy:-5' },
      { ...MOU, top: 28, k: .8,  dur: 72, delay: -45, reagit: 'dx:5, dy:-3' },
      { ...MOU, top: 20, k: .9,  dur: 64, delay: -5,  retour: true, reagit: 'dx:-4, dy:-4' },
    ].forEach((o) => fabVol(cielIsl, o));
    etincelles(document.getElementById('isl-mer'), 28, 66, 98);
  }

  /* initialisation ambiances */
  ambianceIle();
  ambianceNav();
  ambianceScenesSV();
})();

/* fin scenefx */

const DEBUG = false;          /* reperes scrolltrigger */
const PX_PAR_UNITE = 100;     /* echelle scroll */

/* etapes chapitres */
const CHAPITRES = [
  { num: 'I',   titre: 'Royaume-Uni' },
  { num: 'II',  titre: 'Ile féroé' },
  { num: 'III', titre: 'Islande' },
  { num: 'IV',  titre: 'Groenland' },
  { num: 'V',   titre: 'vinland(terre-neuve)(canada)' },
];

const FRAMES_PAR_CHAPITRE = 10; /* frames carte */
const framePath = (p, n) =>
  `assets/carte-ZOOM-partie${p}_frames/frame_${String(n).padStart(3, '0')}.jpg`;

gsap.registerPlugin(ScrollTrigger);

/* raccourcis dom */
const $ = (s) => document.querySelector(s);
const vh = () => window.innerHeight;
const vw = () => window.innerWidth;
const rnd = (a, b) => a + Math.random() * (b - a);

/* elements scenes */
const stage      = $('#stage');
const sIntro     = $('#s-intro');
const sCarte     = $('#s-carte');
const sNav       = $('#s-nav');
const sRoyaume   = $('#s-royaume');
const sIle       = $('#s-ile');
const sDialogue  = $('#s-dialogue');
const sTempete   = $('#s-tempete');
const sArchives  = $('#s-archives');
const sMalediction = $('#s-malediction');
const sMatin     = $('#s-matin');
const sDerive    = $('#s-derive');
const sSejour    = $('#s-sejour');
const sRadeauCalme = $('#s-radeau-calme');
const sGrotte    = $('#s-grotte');
const sPlage     = $('#s-plage');
const sIslande   = $('#s-islande');
/* scenes groenland */
const sGl1 = $('#s-gl-1'), sGl2 = $('#s-gl-2'), sGl3 = $('#s-gl-3'), sGl4 = $('#s-gl-4');
/* scenes vinland */
const sVinTempete = $('#s-vin-tempete'), sVinCombat = $('#s-vin-combat'), sVinRivage = $('#s-vin-rivage'), sVinRuines = $('#s-vin-ruines');
const sDataviz   = $('#s-dataviz');
const rideau     = $('#rideau');
const vAvant     = $('#vague-avant');
const vArriere   = $('#vague-arriere');
const framesBox  = $('#carte-frames');
const parcours   = $('#parcours');

/* chargement frames carte */
const frames = [];

for (let p = 1; p <= CHAPITRES.length; p++) {
  for (let n = 1; n <= FRAMES_PAR_CHAPITRE; n++) {
    const img = new Image();
    img.src = framePath(p, n);
    img.alt = '';
    img.decoding = 'async';
    framesBox.appendChild(img);
    frames.push(img);
  }
}

/* fondu frames carte */
let fa = -1, fb = -1;

function setFrame(v) {
  v = Math.max(0, Math.min(frames.length - 1, v));

  const i = Math.floor(v);
  const f = v - i;
  const j = Math.min(i + 1, frames.length - 1);

  /* masquage frames inactives */
  if (fa !== -1 && fa !== i && fa !== j)
    frames[fa].style.opacity = 0;

  if (fb !== -1 && fb !== i && fb !== j)
    frames[fb].style.opacity = 0;

  /* interpolation opacite */
  frames[i].style.opacity = 1;

  if (j !== i)
    frames[j].style.opacity = f;

  fa = i;
  fb = j;
}

/* frame initiale */
setFrame(0);

/* clonage bandeaux chapitres */
const bandeaux = CHAPITRES.map((c) => {
  const el = $('#chapitre').cloneNode(true);
  el.removeAttribute('id');

  el.querySelector('.chapitre__num').textContent = c.num;
  el.querySelector('.chapitre__titre').textContent = c.titre;

  stage.insertBefore(el, $('#chapitre'));

  return el;
});

/* suppression modele bandeau */
$('#chapitre').remove();

/* points progression */
const points = CHAPITRES.map(() => {
  const li = document.createElement('li');
  parcours.appendChild(li);
  return li;
});

/* piste mer navigation */
const merPiste = document.createElement('div');
merPiste.className = 'nav__mer-piste';

for (let i = 0; i < 4; i++) {
  const img = new Image();
  img.src = 'assets/vague-opaque.webp';
  img.alt = '';
  merPiste.appendChild(img);
}

$('#nav-mer').appendChild(merPiste);


/* ambiance royaume */
/* elements positionnes */
/* */
(function ambianceRoyaume() {
  const ciel = $('#roy-ciel');
  const mer = $('#roy-mer');
  if (!ciel || !mer) return;

  /* liste nuages */
  /* profondeur nuages */
  const NUAGES = [
    { n: 2, top: 1,  w: 17, dur: 210, delay: -40,  flip: false, op: .95 },
    { n: 1, top: 5,  w: 12, dur: 150, delay: -120, flip: true,  op: 1   },
    { n: 3, top: 13, w: 14, dur: 130, delay: -30,  flip: false, op: 1   },
    { n: 2, top: 20, w: 20, dur: 100, delay: -75,  flip: true,  op: 1   },
    { n: 1, top: 28, w: 9,  dur: 260, delay: -200, flip: false, op: .9  },
    { n: 3, top: 9,  w: 8,  dur: 300, delay: -250, flip: true,  op: .85 },
    { n: 1, top: 34, w: 7,  dur: 320, delay: -90,  flip: true,  op: .8  },
  ];




  NUAGES.forEach((c) => {
    const img = new Image();
    img.src = `assets/royaume/nuage-${c.n}.webp`;
    img.alt = '';
    img.className = 'roy__nuage';
    img.style.top = c.top + '%';
    img.style.width = c.w + '%';
    img.style.opacity = c.op;
    if (c.flip) img.style.transform = 'scaleX(-1)';
    img.dataset.prof = (c.w / 22).toFixed(2);   /* profondeur nuage */
    img.style.animationDuration = c.dur + 's';
    img.style.animationDelay = c.delay + 's';
    ciel.appendChild(img);
  });




/* moutons royaume */
const MOUTON = [
  { n: 1, top: 32, w: 12, dur: 25, delay: -8,  flip: false, op: 1 },
  { n: 1, top: 33, w: 9,  dur: 23, delay: -15, flip: false, op: 1 },
  { n: 1, top: 35, w: 7,  dur: 28, delay: -4,  flip: false, op: 1 },
];

/* zone moutons */
let zoneMoutons = ciel.querySelector('.roy__zone-moutons');
if (!zoneMoutons) {
  zoneMoutons = document.createElement('div');
  zoneMoutons.className = 'roy__zone-moutons';
  ciel.appendChild(zoneMoutons);
}

MOUTON.forEach((c) => {
  const img = new Image();
  img.src = `assets/royaume/Moutons-${c.n}.webp`;
  img.alt = '';
  img.className = 'roy__mouton-gauche';
  img.dataset.prof = '0.15';
  img.style.top = c.top + '%';
  img.style.width = c.w + '%'; /* largeur relative */
  img.style.opacity = c.op;

  /* miroir horizontal */
  if (c.flip) {
    img.style.transform = 'scaleX(-1)';
  }

  img.style.animationDuration = c.dur + 's';
  img.style.animationDelay = c.delay + 's';

  zoneMoutons.appendChild(img);
});


  /* vol mouettes */
  [
    { top: 21, k: 1.15, dur: 42, delay: -6  },
    { top: 30, k: .85,  dur: 58, delay: -32 },
    { top: 14, k: 1.0,  dur: 50, delay: -20 },
    { top: 36, k: .65,  dur: 74, delay: -55 },
  ].forEach((g) => {
    const vol = document.createElement('div');
    vol.className = 'roy__vol';
    vol.dataset.reagit = 'dx:5, dy:-7';   /* reaction scroll */
    vol.style.top = g.top + '%';
    vol.style.animationDuration = g.dur + 's';
    vol.style.animationDelay = g.delay + 's';
    const sp = document.createElement('div');
    sp.className = 'sp sp--mouette';
    const larg = `calc(var(--u) * ${Math.round(110 * g.k)})`;
    sp.style.width = larg;
    sp.style.height = `calc(var(--u) * ${Math.round(110 * g.k * 24 / 68)})`;
    sp.style.animationDelay = (Math.random() * -1).toFixed(2) + 's, ' + (Math.random() * -3).toFixed(2) + 's';
    vol.appendChild(sp);
    ciel.appendChild(vol);
  });



/* personnage coucou */

const configCoucou = {
  top: '70vh',     /* position verticale */
  left: '46vw',    /* position horizontale */
  k: 2.5         /* echelle taille */
};

/* nettoyage doublons */
document.querySelectorAll('.roy__coucou').forEach((el) => el.remove());

/* conteneur fixe */
const coucou = document.createElement('div');
coucou.className = 'roy__coucou';
coucou.dataset.reagit = 'dy:-3, rot:2';   /* reaction scroll */
coucou.style.top = configCoucou.top;
coucou.style.left = configCoucou.left;

/* sprite ratio */
const sp = document.createElement('div');
sp.className = 'sp sp--petiteMeuf';
sp.style.width = `calc(var(--u) * ${Math.round(110 * configCoucou.k)})`;
sp.style.height = 'auto';
sp.style.aspectRatio = '1 / 1'; 

coucou.appendChild(sp);
ciel.appendChild(coucou);

  /* etincelles mer */
  for (let i = 0; i < 34; i++) {
    const e = document.createElement('i');
    e.className = 'roy__etincelle';
    e.style.left = rnd(1, 98) + '%';
    e.style.top = rnd(60, 98) + '%';
    e.style.animationDelay = rnd(-3.2, 0).toFixed(2) + 's';
    e.style.animationDuration = rnd(2.4, 4.6).toFixed(2) + 's';
    mer.appendChild(e);
  }

  /* ecume mer */
  for (let i = 0; i < 12; i++) {
    const e = document.createElement('i');
    e.className = 'roy__ecume';
    e.style.left = rnd(0, 92) + '%';
    e.style.top = rnd(62, 97) + '%';
    e.style.width = rnd(4, 9) + '%';
    e.style.animationDuration = rnd(7, 13).toFixed(1) + 's';
    e.style.animationDelay = rnd(-12, 0).toFixed(1) + 's';
    mer.appendChild(e);
  }
})();

/* visibilite initiale */
gsap.set([sCarte, sNav, sRoyaume, sIle, sIslande, sGl1, sGl2, sGl3, sGl4, sVinTempete, sVinCombat, sVinRivage, sVinRuines, sArchives, sMalediction, sMatin, sDerive, sSejour, sRadeauCalme, sGrotte, sPlage], { autoAlpha: 0 });
gsap.set(sIntro, { autoAlpha: 1 });
gsap.set(bandeaux, { autoAlpha: 0 });
gsap.set(parcours, { autoAlpha: 0 });

/* position initiale transitions */
gsap.set([vAvant, vArriere], {
  y: () => vh() * 1.1,
  x: 0
});

gsap.set(rideau, {
  y: () => vh() * 1.05,
  autoAlpha: 1
});

/* boucles ambiance */
gsap.to('.nav__bateau', {
  rotation: 0.9,
  y: 7,
  duration: 2.6,
  ease: 'sine.inOut',
  yoyo: true,
  repeat: -1
});

gsap.to('#nav-mer', {
  y: -9,
  duration: 1.9,
  ease: 'sine.inOut',
  yoyo: true,
  repeat: -1
});



gsap.to('.roy__terre', {
  y: -7,
  duration: 1.9,
  ease: 'sine.inOut',
  yoyo: true,
  repeat: -1
});


/* timeline principale */
const tl = gsap.timeline({
  defaults: { ease: 'none' },

  scrollTrigger: {
    trigger: stage,
    start: 'top top',
    end: () => '+=' + Math.round(tl.duration() * PX_PAR_UNITE),
    pin: true,
    scrub: 1,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    markers: DEBUG,
    onUpdate: majParcours,
  },
});

/* helpers visibilite */
const montrer = (el, t) =>
  tl.fromTo(
    el,
    { autoAlpha: 0 },
    { autoAlpha: 1, duration: 0.001, immediateRender: false },
    t
  );

const cacher = (el, t) =>
  tl.fromTo(
    el,
    { autoAlpha: 1 },
    { autoAlpha: 0, duration: 0.001, immediateRender: false },
    t
  );

/* transition vague */
function vague(t, echange) {

  const RISE = 5.5;
  const HOLD = 1.6;
  const FALL = 5.5;
  const DECAL = 0.9;

  const peak = () => -vh() * 1.0;

  /* vague arriere */
  tl.fromTo(
    vArriere,
    {
      y: () => vh() * 1.1,
      x: () => -vw() * 0.06
    },
    {
      y: () => peak() * 0.97,
      x: 0,
      duration: RISE,
      ease: 'power2.out',
      immediateRender: false
    },
    t
  );

  tl.to(
    vArriere,
    {
      x: () => vw() * 0.02,
      duration: HOLD + DECAL,
      ease: 'sine.inOut'
    },
    t + RISE
  );

  tl.to(
    vArriere,
    {
      y: () => vh() * 1.1,
      x: () => vw() * 0.12,
      duration: FALL,
      ease: 'power2.in'
    },
    t + RISE + HOLD + DECAL
  );

  /* vague avant */
  tl.fromTo(
    vAvant,
    {
      y: () => vh() * 1.1,
      x: () => vw() * 0.06
    },
    {
      y: peak,
      x: 0,
      duration: RISE,
      ease: 'power2.out',
      immediateRender: false
    },
    t + DECAL
  );

  tl.to(
    vAvant,
    {
      x: () => -vw() * 0.02,
      duration: HOLD,
      ease: 'sine.inOut'
    },
    t + DECAL + RISE
  );

  tl.to(
    vAvant,
    {
      y: () => vh() * 1.1,
      x: () => -vw() * 0.12,
      duration: FALL,
      ease: 'power2.in'
    },
    t + DECAL + RISE + HOLD
  );

  /* echange scenes */
  echange(t + DECAL + RISE + HOLD / 2);

  return t + DECAL + RISE + HOLD + FALL + DECAL;
}

/* bandeau chapitre */
function bandeau(i, t) {

  const el = bandeaux[i];

  tl.fromTo(
    el,
    { autoAlpha: 0, y: -28, scale: 0.92 },
    {
      autoAlpha: 1,
      y: 0,
      scale: 1,
      duration: 1.2,
      ease: 'back.out(1.6)',
      immediateRender: false
    },
    t
  );

  tl.fromTo(
    el.querySelector('.chapitre__num'),
    { letterSpacing: '0.4em' },
    {
      letterSpacing: '0em',
      duration: 3.5,
      immediateRender: false
    },
    t
  );

  tl.to(
    el,
    {
      autoAlpha: 0,
      y: -14,
      duration: 1,
      ease: 'power1.in'
    },
    t + 4
  );
}

/* curseur carte */
const carte = { v: 0 };

const lire = (de, a, t, d) =>
  tl.fromTo(
    carte,
    { v: de },
    {
      v: a,
      duration: d,
      immediateRender: false,
      onUpdate: () => setFrame(carte.v)
    },
    t
  );

/* hooks scenes */
/* fonctions id */
/* appel automatique */
const HOOKS = {
  /* sejour feroe */
  /* construction radeau */
  's-sejour'(t, d) {
    const N = 8;
    const zone = $('#sej-jours');
    const seg = (d - 2) / N;
    for (let i = 0; i < N; i++) {
      const s = document.createElement('span');
      s.textContent = 'Jour ' + (i + 1);
      zone.appendChild(s);
      const t0 = t + 1 + i * seg;
      tl.fromTo(s, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, immediateRender: false }, t0);
      if (i < N - 1) tl.to(s, { autoAlpha: 0, y: -10, duration: 0.3 }, t0 + seg - 0.3);
      /* cycle nuit */
      tl.fromTo('#sej-nuit', { opacity: 0 }, { opacity: 0.8, duration: seg * 0.22, immediateRender: false }, t0 + seg * 0.55);
      tl.fromTo('#sej-lune', { opacity: 0 }, { opacity: 1, duration: seg * 0.22, immediateRender: false }, t0 + seg * 0.55);
      tl.to('#sej-nuit', { opacity: 0, duration: seg * 0.2 }, t0 + seg * 0.85);
      tl.to('#sej-lune', { opacity: 0, duration: seg * 0.2 }, t0 + seg * 0.85);
    }
    tl.fromTo('#sej-radeau', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: d - 4, ease: 'none', immediateRender: false }, t + 1.5);
  },

  /* grotte pendentif */
  's-grotte'(t) {
    const tP = t + 10.2;
    tl.fromTo('#gro-rune', { x: 0, y: 0, scale: 1 }, { x: () => -vw() * 0.2, y: () => vh() * 0.05, scale: 0.25, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, tP);
    tl.to('#gro-rune', { autoAlpha: 0, duration: 0.2 }, tP + 1.4);
    tl.fromTo('#gro-pendentif', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2)', immediateRender: false }, tP + 1.3);
  },

  /* combat vinland */
  's-vin-combat'(t) {
    tl.fromTo('#vc-halo', { opacity: 0 }, { opacity: 1, duration: 1.2, immediateRender: false }, t + 4.4);       /* halo rune */
    tl.fromTo('#vc-fylgja', { opacity: 0 }, { opacity: 0.9, duration: 1.2, immediateRender: false }, t + 6.4);   /* apparition fylgja */
    montrer('#vc-hache', t + 7.6);                                                                               /* hache fylgja */
    tl.fromTo('#vc-hache', { rotation: -50 }, { rotation: 70, duration: 1.6, ease: 'power3.in', immediateRender: false }, t + 9.6);  /* frappe hache */
    tl.fromTo('#vc-flash', { opacity: 0 }, { opacity: 0.9, duration: 0.1, immediateRender: false }, t + 11.2);   /* flash impact */
    tl.to('#vc-flash', { opacity: 0, duration: 0.8 }, t + 11.3);
    tl.fromTo('#vc-draugr', { opacity: 1, y: 0 }, { opacity: 0, y: () => -vh() * 0.12, duration: 1.8, immediateRender: false }, t + 11.2);  /* disparition draugr */
    tl.to('#vc-hache', { autoAlpha: 0, duration: 0.6 }, t + 12.6);
    tl.to('#vc-halo', { opacity: 0.3, duration: 1.2 }, t + 12.4);
  },

  /* rivage semaines */
  's-vin-rivage'(t, d) {
    const N = 4, zone = $('#vr-semaines'), seg = (d - 2) / N;
    for (let i = 0; i < N; i++) {
      const s = document.createElement('span');
      s.textContent = 'Semaine ' + (i + 1);
      zone.appendChild(s);
      const t0 = t + 1 + i * seg;
      tl.fromTo(s, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, immediateRender: false }, t0);
      if (i < N - 1) tl.to(s, { autoAlpha: 0, y: -10, duration: 0.3 }, t0 + seg - 0.3);
    }
  },

  /* ruines fylgja */
  's-vin-ruines'(t) {
    tl.fromTo('#vu-fylgja', { opacity: 0 }, { opacity: 0.9, duration: 1.6, immediateRender: false }, t + 11.2);
  },

};

/* coup foudre */
function coupDeFoudre(tS) {
  tl.fromTo('#tp-coup', { opacity: 0 }, { opacity: 1, duration: 0.1, immediateRender: false }, tS - 0.1);
  tl.to('#tp-coup', { opacity: 0, duration: 0.6 }, tS + 0.3);
  tl.fromTo('#tp-flash', { opacity: 0 }, { opacity: 0.95, duration: 0.1, immediateRender: false }, tS);
  tl.to('#tp-flash', { opacity: 0, duration: 1 }, tS + 0.15);
  /* brisure bateau */
  cacher('#tp-bateau', tS);
  montrer('#tp-moitie-a', tS);
  montrer('#tp-moitie-b', tS);
  tl.fromTo('#tp-moitie-a', { rotation: 0, x: 0, y: 0 }, { rotation: -15, x: () => -vw() * 0.05, y: () => vh() * 0.05, duration: 3, ease: 'power1.out', immediateRender: false }, tS);
  tl.fromTo('#tp-moitie-b', { rotation: 0, x: 0, y: 0 }, { rotation: 24, x: () => vw() * 0.06, y: () => vh() * 0.13, duration: 4, ease: 'power1.in', immediateRender: false }, tS);
  tl.to('#tp-moitie-b', { autoAlpha: 0, duration: 1.5 }, tS + 4.5);   /* coulage arriere */
}


/* sequence illustrations */
function sequenceIllus(els, indexChapitre, tDebut, dureeIllu = 6) {
  const liste = Array.isArray(els) ? els : [els];
  if (!liste.length) return tDebut;

  const lastFrame = frames[(indexChapitre + 1) * FRAMES_PAR_CHAPITRE - 1];
  const dureeTrans = 2.5;

  /* zoom derniere frame */
  tl.fromTo(
    lastFrame,
    { scale: 1, opacity: 1 },
    {
      scale: 1.18,
      opacity: 0,
      duration: dureeTrans,
      ease: 'power2.inOut',
      immediateRender: false
    },
    tDebut
  );

  let curseur = tDebut + 0.8;

  /* enchainement illustrations */
  liste.forEach((el, idx) => {
    /* duree scene */
    const duree = parseFloat(el.dataset.duree) || dureeIllu;
    const estRoyaume = el === sRoyaume;
    const img = estRoyaume
      ? el.querySelector('.roy__cadre')
      : (el.querySelector('[data-zoom]') || el.querySelector('img'));
    /* entree scene */
    if (idx === 0) montrer(el, curseur);
    else tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'none', immediateRender: false }, curseur);

    /* animations bulles scene */
    /* duree derniere scene */
    /* marge transition */
    const estDerniere = el === liste[liste.length - 1];
    const dureeVisible = duree + (estDerniere ? TR_ECHANGE : 0);
    reactionsScroll(tl, el, curseur, dureeVisible);
    placerBulles(tl, el, curseur);
    if (idx > 0) el.style.zIndex = 20 + idx;           /* empilement zindex */
    if (HOOKS[el.id]) HOOKS[el.id](curseur, dureeVisible);

    if (img) {
      tl.fromTo(
        img,
        { scale: estRoyaume ? 1.18 : 1.06 },
        {
          scale: 1,
          duration: duree,
          ease: 'power1.out',
          immediateRender: false
        },
        curseur
      );
    }

    /* masquage scenes intermediaires */
    /* relais transition */
    /* delai fondu */
    if (el !== liste[liste.length - 1]) cacher(el, curseur + duree + 0.8);
    curseur += duree;
  });

  /* reset derniere frame */
  tl.set(
    lastFrame,
    { scale: 1, opacity: 0 },
    curseur
  );

  return curseur;
}


/* transitions illustrees */
/* double couche */
/* assets transitions */

/* timings transitions */
const TR = { RISE: 4, HOLD: 1.4, FALL: 4, DECAL: 0.8 };
const TR_DECALAGE_DEBUT = 1;                                   /* delai debut */
const TR_ECHANGE = TR_DECALAGE_DEBUT + TR.DECAL + TR.RISE + TR.HOLD / 2; /* echange ecran */
const TR_DUREE = 12;                                           /* duree transition */

/* decors transitions */
const TRANSITIONS_DECORS = [
  {
    nom: 'brume',
    arriere: 'assets/transitions/trans1-brume-arriere.webp',
    avant: 'assets/transitions/trans1-brume-avant.webp',
    easeUp: 'sine.out', easeDown: 'sine.in',
    sprites: () => Array.from({ length: 9 }, () => ({
      cls: 'sp--mouette sp--mouette-sombre', w: rnd(4.5, 8), top: rnd(4, 24), left: rnd(4, 90),
      anim: (el) => gsap.to(el, { x: () => vw() * rnd(.05, .12) * (Math.random() < .5 ? -1 : 1), y: () => -vh() * rnd(.01, .04),
        duration: rnd(2.8, 5), ease: 'sine.inOut', yoyo: true, repeat: -1 })
    })),
  },
  {
    /* transition orage */
    nom: 'orage',
    arriere: 'assets/transitions/trans2-orage-arriere.webp',
    avant: 'assets/transitions/trans2-orage-avant.webp',
    easeUp: 'power3.out', easeDown: 'power2.in',
    flash: true,                     /* flash eclair */
    sprites: () => Array.from({ length: 90 }, () => ({
      cls: 'sp--pluie', img: 'assets/sprites/sp_pluie.webp', px: rnd(9, 15), top: rnd(0, 55), left: rnd(0, 104),
      /* boucle pluie */
      anim: (el) => gsap.fromTo(el, { x: 0, y: -vh() * .05, opacity: 0 },
        { x: () => -vw() * .09, y: () => vh() * .26, opacity: 1,
          duration: rnd(.35, .6), ease: 'none', repeat: -1, repeatDelay: rnd(0, .25) })
    })),
  },
  {
    nom: 'glace',
    arriere: 'assets/transitions/trans3-glace-arriere.webp',
    avant: 'assets/transitions/trans3-glace-avant.webp',
    easeUp: 'power2.out', easeDown: 'power2.in',
    sprites: () => Array.from({ length: 30 }, () => ({
      img: 'assets/sprites/sp_flocon.webp', px: rnd(14, 32), top: rnd(2, 26), left: rnd(2, 96),
      anim: (el) => gsap.fromTo(el, { y: -vh() * .04, opacity: 0 }, { y: () => vh() * rnd(.08, .16), x: () => vw() * rnd(-.04, .04),
        opacity: 1, duration: rnd(3, 6), ease: 'none', repeat: -1, repeatDelay: rnd(0, 1.5) })
    })),
  },
  {
    nom: 'foret',
    arriere: 'assets/transitions/trans4-foret-arriere.webp',
    avant: 'assets/transitions/trans4-foret-avant.webp',
    easeUp: 'sine.out', easeDown: 'sine.in',
    sprites: () => Array.from({ length: 20 }, (_, i) => ({
      img: ['sp_feuille_o', 'sp_feuille_r', 'sp_feuille_j', 'sp_feuille_v'][i % 4].replace(/^/, 'assets/sprites/') + '.webp',
      px: rnd(22, 46), top: rnd(2, 26), left: rnd(2, 96),
      anim: (el) => {
        gsap.fromTo(el, { y: -vh() * .04, opacity: 0 }, { y: () => vh() * rnd(.1, .2), opacity: 1,
          duration: rnd(3.5, 6.5), ease: 'none', repeat: -1, repeatDelay: rnd(0, 1) });
        gsap.to(el, { x: () => vw() * rnd(.03, .07) * (Math.random() < .5 ? -1 : 1), rotation: rnd(-80, 80),
          duration: rnd(1.2, 2.2), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
    })),
  },
];

/* creation panneaux dom */
const panneaux = TRANSITIONS_DECORS.map((d) => {
  const mk = (src, avant) => {
    const el = document.createElement('div');
    el.className = 'trans ' + (avant ? 'trans--avant' : 'trans--arriere');
    const img = new Image();
    img.className = 'trans__img';
    img.src = src;
    img.alt = '';
    img.decoding = 'async';
    el.appendChild(img);
    stage.insertBefore(el, rideau);
    return el;
  };

  const arriere = mk(d.arriere, false);
  const avant = mk(d.avant, true);

  /* sprites panneau */
  const box = document.createElement('div');
  box.className = 'trans__sprites';
  avant.appendChild(box);

  d.sprites().forEach((sp) => {
    const el = document.createElement(sp.img ? 'img' : 'div');
    el.className = 'sp ' + (sp.cls || '');
    el.style.left = sp.left + '%';
    el.style.top = sp.top + '%';
    if (sp.img) { el.src = sp.img; el.alt = ''; el.style.width = sp.px + 'px'; }
    if (sp.w) {
      el.style.width = sp.w + 'vw';
      el.style.height = (sp.w * 24 / 68) + 'vw';
    }
    box.appendChild(el);
    sp.anim(el);
  });

  /* flash orage */
  let flash = null;
  if (d.flash) {
    flash = document.createElement('div');
    flash.className = 'flash-orage';
    stage.insertBefore(flash, rideau);
  }

  gsap.set([arriere, avant], { y: () => vh() * 1.1, x: 0 });
  return { arriere, avant, def: d, flash };
});

/* animation panneaux */
function jouerPanneaux(i, t) {
  const { arriere, avant, def, flash } = panneaux[i];
  const { RISE, HOLD, FALL, DECAL } = TR;
  const peak = () => -vh() * 1.0;
  const sens = i % 2 ? -1 : 1;           /* sens glissement */

  /* couche arriere */
  tl.fromTo(arriere,
    { y: () => vh() * 1.1, x: () => -vw() * 0.06 * sens },
    { y: peak, x: 0, duration: RISE, ease: def.easeUp, immediateRender: false }, t);
  tl.to(arriere, { x: () => vw() * 0.02 * sens, duration: HOLD + DECAL * 1.8, ease: 'sine.inOut' }, t + RISE);
  tl.to(arriere,
    { y: () => vh() * 1.1, x: () => vw() * 0.12 * sens, duration: FALL, ease: def.easeDown },
    t + RISE + HOLD + DECAL * 1.8);

  /* couche avant */
  tl.fromTo(avant,
    { y: () => vh() * 1.1, x: () => vw() * 0.06 * sens },
    { y: peak, x: 0, duration: RISE, ease: def.easeUp, immediateRender: false }, t + DECAL);
  tl.to(avant, { x: () => -vw() * 0.02 * sens, duration: HOLD, ease: 'sine.inOut' }, t + DECAL + RISE);
  tl.to(avant,
    { y: () => vh() * 1.1, x: () => -vw() * 0.12 * sens, duration: FALL, ease: def.easeDown },
    t + DECAL + RISE + HOLD);

  /* eclairs orage */
  /* synchro scroll */
  if (flash) {
    const tF = t + DECAL + RISE + 0.1;   /* pic couverture */
    const claque = (tt, force) => {
      tl.fromTo(flash, { opacity: 0 }, { opacity: force, duration: 0.12, ease: 'power2.out', immediateRender: false }, tt);
      tl.to(flash, { opacity: 0.1, duration: 0.18, ease: 'none' }, tt + 0.12);
      tl.to(flash, { opacity: force * 0.7, duration: 0.1, ease: 'none' }, tt + 0.3);
      tl.to(flash, { opacity: 0, duration: 0.6, ease: 'power2.in' }, tt + 0.4);
    };
    claque(tF, 0.85);
    claque(tF + 1.0, 0.6);
  }
}

/* mapping transitions */
const TRANSITIONS = {
  transition1(t) { jouerPanneaux(0, t); },   /* brume mouettes */
  transition2(t) { jouerPanneaux(1, t); },   /* orage pluie */
  transition3(t) { jouerPanneaux(2, t); },   /* glace flocons */
  transition4(t) { jouerPanneaux(3, t); },   /* foret feuilles */
};

/* transition chapitre */
function jouerTransition(nom, tStart, indexChapitreSuivant, illusActives) {
  const listeIllus = Array.isArray(illusActives) ? illusActives : [illusActives];
  const frameSuivante = indexChapitreSuivant * FRAMES_PAR_CHAPITRE;
  const dureeTotale = TR_DUREE;
  const tEchange = tStart + TR_ECHANGE;   /* bascule scene */

  /* masquage parcours */
  tl.to(
    parcours,
    { autoAlpha: 0, duration: 1 },
    tStart + 0.5
  );

  /* declenchement decor */
  if (typeof TRANSITIONS[nom] === 'function') {
    TRANSITIONS[nom](tStart + TR_DECALAGE_DEBUT, tEchange, frameSuivante, indexChapitreSuivant);
  }

  /* bascule carte chapitre */
  listeIllus.forEach((el) => cacher(el, tEchange));
  montrer(sCarte, tEchange);
  tl.set(
    carte,
    {
      v: frameSuivante,
      onUpdate: () => setFrame(carte.v)
    },
    tEchange
  );

  const tChSuivant = tStart + dureeTotale;

  /* entree chapitre suivant */
  tl.fromTo(
    framesBox,
    { scale: 1.08 },
    {
      scale: 1,
      duration: 6,
      ease: 'power2.out',
      immediateRender: false
    },
    tChSuivant - 2
  );

  bandeau(indexChapitreSuivant, tChSuivant + 1);

  tl.fromTo(
    parcours,
    { autoAlpha: 0 },
    {
      autoAlpha: 1,
      duration: 1,
      immediateRender: false
    },
    tChSuivant + 1
  );

  return tChSuivant;
}

/* interlude ile */
/* transition scene */
/* bascule scenes */
function transitionVersScene(nom, tStart, sortantes, entrante) {
  const tEchange = tStart + TR_ECHANGE;
  tl.to(parcours, { autoAlpha: 0, duration: 1 }, tStart + 0.5);     /* masquage parcours */
  TRANSITIONS[nom](tStart + TR_DECALAGE_DEBUT);
  sortantes.forEach((el) => cacher(el, tEchange));
  montrer(entrante, tEchange);
  return tEchange;                                                    /* instant apparition */
}

/* enchainement fondus */
/* scene active */
/* duree finale */
/* fin sequence */
function enchainerFondus(liste, t0, extraFin = 0) {
  let curseur = t0;
  liste.forEach((el, idx) => {
    const duree = parseFloat(el.dataset.duree) || 6;
    const derniere = idx === liste.length - 1;
    el.style.zIndex = 20 + idx;
    if (idx > 0) tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'none', immediateRender: false }, curseur);
    const visible = duree + (derniere ? extraFin : 0);
    reactionsScroll(tl, el, curseur, visible);
    placerBulles(tl, el, curseur);
    if (HOOKS[el.id]) HOOKS[el.id](curseur, visible);
    const zoom = el.querySelector('[data-zoom]');
    if (zoom) tl.fromTo(zoom, { scale: 1.06 }, { scale: 1, duration: duree, ease: 'power1.out', immediateRender: false }, curseur);
    if (!derniere) cacher(el, curseur + duree + 0.8);
    curseur += duree;
  });
  return curseur;
}

/* interlude tempete */
/* sequence feroe */
function interludeTempete(tFin, illusSortantes, indexSuivant) {
  /* transition orage */
  const tTemp = transitionVersScene('transition2', tFin, illusSortantes, sTempete);

  /* tempete vague */
  const T_LECTURE = 15;                          /* duree lecture */
  const tVague = tTemp + T_LECTURE;
  vague(tVague, (te) => { cacher(sTempete, te); montrer(sDerive, te); });
  const echangeVague = tVague + 0.9 + 5.5 + 0.8; /* instant echange */
  reactionsScroll(tl, sTempete, tTemp, echangeVague - tTemp);
  placerBulles(tl, sTempete, tTemp);
  coupDeFoudre(tTemp + 12);

  /* suite derive transition */
  const suite = [sDerive, sIle, sSejour, sRadeauCalme];
  const tBrume = enchainerFondus(suite, echangeVague, TR_ECHANGE);
  return jouerTransition('transition1', tBrume, indexSuivant, [sRadeauCalme]);
}

/* dataviz boucliers */
/* comparaison populations */
/* frise siecles */
/* compteur boucliers */
/* duree dataviz */
function sceneDataviz(t0) {
  /* donnees population */
  const ANNEES = [700, 800, 900, 1000, 1100];
  /* scandinavie */
  const SCAND = [860000, 900000, 947587, 1000000, 1206963];
  /* terres atteintes */
  /* sans doublon */
  const TERRES = [
    500667 + 9800 + 139,
    730974 + 10000 + 142,
    1220000 + 25000 + 144,
    1700000 + 50000 + 147,
    2560000 + 70000 + 150,
  ];
  const HAB_PAR_BOUCLIER = 100000;
  const T_PREMIER = 8;                 /* depart frise */
  const PAS = 5;                       /* pas siecle */
  const jalon = (i) => t0 + T_PREMIER + i * PAS;
  const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');

  /* jalons annees */
  const zoneJalons = $('#dv-jalons');
  const zoneAnnee = $('#dv-annee');
  const jalons = ANNEES.map((a, i) => {
    const j = document.createElement('div');
    j.className = 'dv__jalon';
    j.style.left = (i * 25) + '%';
    j.textContent = a;
    zoneJalons.appendChild(j);
    return j;
  });
  const ans = ANNEES.map((a) => {
    const s = document.createElement('span');
    s.className = 'dv__an';
    s.textContent = 'An ' + a;
    zoneAnnee.appendChild(s);
    return s;
  });

  /* generation boucliers */
  /* seuil siecle */
  function rangee(zone, valeurs, variante) {
    const comptes = valeurs.map((v) => Math.round(v / HAB_PAR_BOUCLIER));
    const total = Math.max(...comptes);
    const els = [];
    for (let n = 1; n <= total; n++) {
      const b = document.createElement('span');
      b.className = 'dv__bouclier dv__bouclier--' + variante + (n % 2 ? ' p' : ' i');
      b.title = '100 000 habitants';
      zone.appendChild(b);
      els.push(b);
    }
    els.forEach((b, idx) => {
      const n = idx + 1;
      const siecle = comptes.findIndex((c) => c >= n);
      const avant = siecle > 0 ? comptes[siecle - 1] : 0;
      /* cascade siecle */
      tl.fromTo(b,
        { autoAlpha: 0, y: -50, scale: 0.4 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)', immediateRender: false },
        jalon(siecle) + 0.6 + Math.max(0, n - avant - 1) * 0.12);
    });
    return comptes;
  }
  const comptesA = rangee($('#dv-bouc-a'), SCAND, 'a');
  const comptesB = rangee($('#dv-bouc-b'), TERRES, 'b');

  /* entree blocs dataviz */
  tl.fromTo('#s-dataviz .dv__titre', { autoAlpha: 0, y: -30 }, { autoAlpha: 1, y: 0, duration: 1.2, immediateRender: false }, t0 + 3);
  tl.fromTo('#dv-frise', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, immediateRender: false }, t0 + 4.5);
  tl.fromTo(['#dv-rang-a', '#dv-rang-b'], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.5, immediateRender: false }, t0 + 5.2);
  tl.fromTo('#s-dataviz .dv__note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, immediateRender: false }, t0 + 6.5);

  /* progression siecles */
  const comp = { a: 0, b: 0 };
  const majVal = () => {
    $('#dv-val-a').textContent = fmt(comp.a);
    $('#dv-val-b').textContent = fmt(comp.b);
  };
  tl.set('#dv-bateau', { left: '0%', xPercent: -50 }, t0);
  ANNEES.forEach((an, i) => {
    const t = jalon(i);
    /* deplacement bateau */
    if (i > 0) {
      tl.fromTo('#dv-bateau', { left: ((i - 1) * 25) + '%' }, { left: (i * 25) + '%', duration: 2.2, ease: 'power1.inOut', immediateRender: false }, t - 1.8);
    }
    /* jalon actif */
    tl.fromTo(jalons[i], { opacity: 0.45 }, { opacity: 1, duration: 0.4, immediateRender: false }, t);
    /* transition annee */
    tl.fromTo(ans[i], { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, immediateRender: false }, t);
    if (i < ANNEES.length - 1) tl.to(ans[i], { autoAlpha: 0, y: -24, duration: 0.4 }, jalon(i + 1) - 0.2);
    /* increment compteurs */
    const dA = i === 0 ? 0 : SCAND[i - 1];
    const dB = i === 0 ? 0 : TERRES[i - 1];
    tl.fromTo(comp, { a: dA, b: dB }, { a: SCAND[i], b: TERRES[i], duration: 1.6, ease: 'none', onUpdate: majVal, immediateRender: false }, t + 0.3);
  });

  /* depassement 900 */
  const iDepasse = TERRES.findIndex((v, i) => v > SCAND[i]);   /* index 900 */
  const tD = jalon(iDepasse) + 1.6;
  tl.fromTo('#dv-badge', { autoAlpha: 0, y: 12, scale: 0.6 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2.5)', immediateRender: false }, tD);
  tl.fromTo('#dv-rang-b .dv__poutre',
    { boxShadow: '0 0 0 0 rgba(217,164,65,0)' },
    { boxShadow: '0 0 28px 8px rgba(217,164,65,.85)', duration: 0.5, yoyo: true, repeat: 1, immediateRender: false }, tD);

  /* bulles dataviz */
  placerBulles(tl, sDataviz, t0);

  return jalon(ANNEES.length - 1) + 13;      /* fin lecture */
}

/* animation intro */
tl.to('.titre', {
  autoAlpha: 0,
  y: -40,
  duration: 3
}, 1);

tl.fromTo(
  sIntro,
  { scale: 1 },
  {
    scale: 1.07,
    duration: 20,
    immediateRender: false
  },
  0
);

/* rideau intro */
tl.fromTo(
  rideau,
  { y: () => vh() * 1.05 },
  {
    y: () => -vh() * 0.45,
    duration: 6,
    ease: 'power1.inOut',
    immediateRender: false
  },
  14
);

/* archives navigation */
cacher(sIntro, 20.5);
/* scene archives */
/* fondu navigation */
const ARCH = parseFloat(sArchives.dataset.duree) || 22;
montrer(sArchives, 20.5);
reactionsScroll(tl, sArchives, 20.5, ARCH);
placerBulles(tl, sArchives, 20.5);
tl.fromTo(sArchives.querySelector('[data-zoom]'), { scale: 1.08 }, { scale: 1, duration: ARCH, ease: 'power1.out', immediateRender: false }, 20.5);
montrer(sNav, 20.5 + ARCH);
tl.to(sArchives, { autoAlpha: 0, duration: 1.2, ease: 'none' }, 20.5 + ARCH);

/* effacement rideau */
tl.to(
  rideau,
  {
    autoAlpha: 0,
    duration: 4,
    ease: 'power1.out'
  },
  21.5
);

tl.set(
  rideau,
  { y: () => vh() * 1.05 },
  26
);

/* navigation initiale */
const T_NAV1 = 20.5 + ARCH;
const D_NAV1 = 19.5;

tl.fromTo(
  '.nav__bateau',
  {
    scale: 1.14,
    xPercent: 4
  },
  {
    scale: 1,
    xPercent: -4,
    duration: D_NAV1,
    ease: 'none',
    immediateRender: false
  },
  T_NAV1
);

tl.fromTo(
  merPiste,
  { x: 0 },
  {
    x: () => -vw() * 2,
    duration: D_NAV1,
    ease: 'none',
    immediateRender: false
  },
  T_NAV1
);

/* effets poissons navigation */
/* sauts poissons */
/* duree visible */
const DUREE_NAV_VISIBLE = 47.2 + ARCH - T_NAV1;
reactionsScroll(tl, sNav, T_NAV1, DUREE_NAV_VISIBLE);
placerBulles(tl, sNav, T_NAV1);
sautPoisson(tl, document.getElementById('nav-poisson-1'), T_NAV1 + 7, 2.4, 1);
sautPoisson(tl, document.getElementById('nav-poisson-2'), T_NAV1 + 15.5, 2.4, -1);

/* vague chapitre un */
const finVague1 = vague(40 + ARCH, (t) => {
  cacher(sNav, t);
  montrer(sCarte, t);
});

/* chapitre un */
const T_CH1 = finVague1 - 3;
const DUREE_CARTE_CH1 = 8;

tl.fromTo(
  framesBox,
  { scale: 1.08 },
  {
    scale: 1,
    duration: 6,
    ease: 'power2.out',
    immediateRender: false
  },
  T_CH1 - 4
);

bandeau(0, T_CH1 + 1);

tl.fromTo(
  parcours,
  { autoAlpha: 0 },
  {
    autoAlpha: 1,
    duration: 1,
    immediateRender: false
  },
  T_CH1 + 1
);

lire(0, FRAMES_PAR_CHAPITRE - 1, T_CH1, DUREE_CARTE_CH1);

/* illustrations chapitre */
const ILLUS_PAR_CHAPITRE = {
  0: [sRoyaume, sDialogue, sMalediction],   /* royaume dialogue malediction */
  1: [sMatin],                              /* depart matin */
  2: [sIslande, sGrotte, sPlage],           /* islande grotte plage */
  3: [sGl1, sGl2, sGl3, sGl4],                          /* etapes groenland */
  4: [sVinTempete, sVinCombat, sVinRivage, sVinRuines], /* etapes vinland */
};

/* transitions chapitre */
const TRANSITION_PAR_CHAPITRE = {
  0: 'transition1',
  1: 'transition2',
  2: 'transition3',
  3: 'transition4',
};

const finIllusCh1 = sequenceIllus(ILLUS_PAR_CHAPITRE[0], 0, T_CH1 + DUREE_CARTE_CH1, 6);
const T_CH2 = jouerTransition(TRANSITION_PAR_CHAPITRE[0], finIllusCh1, 1, ILLUS_PAR_CHAPITRE[0]);

/* chapitres suivants */
let t = T_CH2;
const DUREE_CH = 18;
const debutsChapitres = [T_CH1, T_CH2];

for (let k = 1; k < CHAPITRES.length; k++) {
  const base = k * FRAMES_PAR_CHAPITRE;

  lire(
    base,
    base + FRAMES_PAR_CHAPITRE - 1,
    t,
    DUREE_CH
  );

  const finCarteK = t + DUREE_CH;
  const illusK = ILLUS_PAR_CHAPITRE[k] || [];
  const finIllusK = sequenceIllus(illusK, k, finCarteK, 6);

  if (k + 1 < CHAPITRES.length) {
    /* branchement tempete */
    const prochainDebut = k === 1
      ? interludeTempete(finIllusK, illusK, k + 1)
      : jouerTransition(TRANSITION_PAR_CHAPITRE[k], finIllusK, k + 1, illusK);
    debutsChapitres.push(prochainDebut);
    t = prochainDebut;
  } else {
    t = finIllusK;
  }
}

/* transition dataviz */
/* vague finale */
{
  const tVagueFin = t;
  vague(tVagueFin, (te) => { cacher(sVinRuines, te); montrer(sDataviz, te); });
  const tDataviz = tVagueFin + 0.9 + 5.5 + 0.8;          /* debut dataviz */
  t = sceneDataviz(tDataviz);
}

/* fin timeline */
tl.to({}, { duration: 8 }, t);

/* mise parcours */
function majParcours() {

  const now = tl.time();

  points.forEach((li, i) => {
    li.classList.toggle(
      'on',
      now >= debutsChapitres[i]
    );
  });

}

/* rafraichissement scrolltrigger */
window.addEventListener('load', () => {
  ScrollTrigger.refresh();
});

//SON : bulles + vent + bouton bouclie Fichiers attendus (mp3, wav ou ogg) :
 
(function () {
  'use strict';

  const REGLAGES = {
    dossier: 'assets/son/',
    volumeBulle: 0.45,      // 0 à 1
    volumeVent: 0.18,       // 0 à 1
    delaiMini: 350,         // ms minimum entre deux sons de bulle
    hauteurAleatoire: 0.18, // la chèvre change un peu de voix à chaque bulle (0 = jamais)
  };

  let actif = false;
  let ctx = null;          // Web Audio (sons de secours)
  let bulle = null;        // <audio> ou null
  let vent = null;         // <audio> ou null
  let gainVent = null;     // vent de secours
  let fonduVent = null;

  /* essaie mp3, puis wav, puis ogg */
  function charger(nom) {
    const exts = ['mp3', 'wav', 'ogg'];
    return new Promise((ok) => {
      const essai = (i) => {
        if (i >= exts.length) return ok(null);
        const a = new Audio();
        a.preload = 'auto';
        a.addEventListener('loadedmetadata', () => ok(a), { once: true });
        a.addEventListener('error', () => essai(i + 1), { once: true });
        a.src = REGLAGES.dossier + nom + '.' + exts[i];
      };
      essai(0);
    });
  }
  charger('voix').then((a) => { bulle = a; });
  charger('vent').then((a) => {
    vent = a;
    if (vent) {
      vent.loop = true;
      vent.volume = 0;
      if (gainVent) gainVent.gain.value = 0;
      if (actif) reglerVent(true);
    }
  });

  /* ---------- sons de secours ---------- */
  function creerVentSynth() {
    const duree = 4, buf = ctx.createBuffer(1, ctx.sampleRate * duree, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = v * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass'; filtre.frequency.value = 500;
    const lfo = ctx.createOscillator(), amp = ctx.createGain();
    lfo.frequency.value = 0.09; amp.gain.value = 260;
    lfo.connect(amp).connect(filtre.frequency);
    gainVent = ctx.createGain(); gainVent.gain.value = 0;
    src.connect(filtre).connect(gainVent).connect(ctx.destination);
    src.start(); lfo.start();
  }

  function boingSynth() {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.12);
    o.frequency.exponentialRampToValueAtTime(300, t + 0.3);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(REGLAGES.volumeBulle * 0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + 0.4);
  }

  /* ---------- lecture ---------- */
  function jouerBulle() {
    if (!actif) return;
    if (bulle) {
      bulle.pause();
      bulle.currentTime = 0;
      bulle.volume = REGLAGES.volumeBulle;
      bulle.preservesPitch = false;
      bulle.playbackRate = 1 + (Math.random() * 2 - 1) * REGLAGES.hauteurAleatoire;
      bulle.play().catch(() => {});
    } else if (ctx) {
      boingSynth();
    }
  }

  function reglerVent(on) {
    clearInterval(fonduVent);
    if (vent) {
      if (gainVent) gainVent.gain.value = 0;
      if (on) vent.play().catch(() => {});
      const cible = on ? REGLAGES.volumeVent : 0;
      fonduVent = setInterval(() => {
        const ecart = cible - vent.volume;
        if (Math.abs(ecart) < 0.01) {
          vent.volume = cible;
          clearInterval(fonduVent);
          if (!on) vent.pause();
        } else {
          vent.volume = Math.max(0, Math.min(1, vent.volume + ecart * 0.15));
        }
      }, 40);
    } else if (gainVent) {
      gainVent.gain.setTargetAtTime(on ? REGLAGES.volumeVent : 0, ctx.currentTime, 0.4);
    }
  }

  /* ---------- bouton bouclier ---------- */
  const btn = document.getElementById('btn-son');

  btn.addEventListener('click', () => {
    actif = !actif;
    btn.classList.add('vu');
    btn.setAttribute('aria-pressed', String(actif));
    btn.setAttribute('aria-label', actif ? 'Couper le son' : 'Activer le son');
    if (actif) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx && AC) { ctx = new AC(); creerVentSynth(); }
      if (ctx) ctx.resume();
      reglerVent(true);
      jouerBulle();
    } else {
      if (bulle) bulle.pause();
      reglerVent(false);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!actif) return;
    if (document.hidden) {
      if (vent) vent.pause();
      if (ctx) ctx.suspend();
    } else {
      if (ctx) ctx.resume();
      reglerVent(true);
    }
  });

  /* ---------- détection des bulles ---------- */
  const bulles = Array.from(document.querySelectorAll('.bulle'))
    .map((el) => ({ el, scene: el.closest('.scene'), visible: false }));

  let dernierY = window.scrollY, descend = true, dernierSon = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y !== dernierY) descend = y > dernierY;
    dernierY = y;
  }, { passive: true });

  function surveiller() {
    let nouvelle = false;
    for (const b of bulles) {
      const v = parseFloat(b.el.style.opacity || 0) > 0.15
        && getComputedStyle(b.el).visibility === 'visible'
        && parseFloat(b.scene.style.opacity || 1) > 0.3;
      if (v && !b.visible) nouvelle = true;
      b.visible = v;
    }
    const now = performance.now();
    if (nouvelle && descend && now - dernierSon > REGLAGES.delaiMini) {
      dernierSon = now;
      jouerBulle();
    }
  }

  if (window.gsap) gsap.ticker.add(surveiller);
})();

