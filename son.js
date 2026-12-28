// SONS D'AMBIANCE ET EFFETS. A charger APRES app.js.
// Le bouton cor (#btn-son) active et coupe tout, comme avant.
(function () {
  'use strict';

  const DOSSIER = 'assets/son/';
  const VOLUME_GENERAL = 1;       // 0 à 1
  const FONDU = 1.5;              // secondes pour passer d'une ambiance à l'autre
  const RECOUVREMENT = 2;         // secondes de fondu quand une boucle recommence

  // Ambiances : quelle(s) boucle(s) pour quelle scène, avec leur volume
  const AMBIANCES = {
    's-intro':        { mer: .35 },
    's-archives':     { nuit: .25, feu: .15 },
    's-nav':          { mer: .55, vent: .25 },
    's-carte':        { vent: .2 },
    's-royaume':      { rivage: .5 },
    's-dialogue':     { feu: .6, nuit: .25 },
    's-malediction':  { menace: .45, vent: .3 },
    's-matin':        { rivage: .45 },
    's-tempete':      { tempete: .75 },
    's-derive':       { mer: .45 },
    's-ile':          { rivage: .5 },
    's-sejour':       { rivage: .4 },
    's-radeau-calme': { mer: .4 },
    's-islande':      { rivage: .4, vent: .2 },
    's-grotte':       { grotte: .65, feu: .15 },
    's-plage':        { mer: .35, nuit: .3 },
    's-gl-1':         { mer: .4, vent: .35 },
    's-gl-2':         { mer: .45, vent: .35, menace: .2 },
    's-gl-3':         { tempete: .3, menace: .4 },
    's-gl-4':         { mer: .4, vent: .35 },
    's-vin-tempete':  { tempete: .7, menace: .2 },
    's-vin-combat':   { tempete: .55, menace: .35 },
    's-vin-rivage':   { rivage: .5 },
    's-vin-ruines':   { nuit: .35, vent: .2 },
    's-dataviz':      { mer: .2 },
  };

  // Effets : [moment dans la scène, fichier, volume]
  // Le moment utilise la même unité que data-debut dans le HTML.
  const EFFETS = {
    's-nav':          [[7, 'plouf', .5], [15.5, 'plouf', .5]],
    's-dialogue':     [[7.8, 'grondement', .6]],
    's-tempete':      [[3, 'tonnerre', .5], [11.95, 'foudre', 1], [12.2, 'bois_casse', .9]],
    's-archives':     [[1, 'parchemin', .6]],
    's-malediction':  [[1.2, 'malediction', .7], [4, 'tonnerre', .35]],
    's-sejour':       [[3, 'marteau', .5], [7, 'marteau', .45], [11.5, 'marteau', .5], [17, 'marteau', .45]],
    's-radeau-calme': [[6.2, 'fylgja', .7]],
    's-grotte':       [[5.8, 'fylgja', .55], [10.2, 'rune', .8], [16.6, 'fylgja', .4]],
    's-plage':        [[1.5, 'fylgja', .25]],
    's-gl-2':         [[1, 'grondement', .9], [7, 'monstre', .7], [11.8, 'vague', .7]],
    's-gl-3':         [[1.2, 'monstre', 1], [9.8, 'rafale', 1]],
    's-vin-tempete':  [[.8, 'tonnerre', .7], [4.4, 'grondement', .65], [11, 'tonnerre', .5]],
    's-vin-combat':   [[4.4, 'rune', .8], [6.4, 'fylgja', .7], [7.6, 'parchemin', .3],
                       [9.8, 'hache_elan', .8], [11.15, 'hache_impact', 1], [11.4, 'tonnerre', .6]],
    's-vin-rivage':   [[4.8, 'cor', .45]],
    's-vin-ruines':   [[2, 'tresor', .7], [5, 'tresor', .5], [11.2, 'fylgja', .7], [24.6, 'fylgja', .35]],
    // un coup de bouclier à chaque siècle de la dataviz
    's-dataviz':      [0, 1, 2, 3, 4].map((i) => [8.6 + i * 5, 'bouclier', .7]),
  };

  const btn = document.getElementById('btn-son');
  const actif = () => btn.getAttribute('aria-pressed') === 'true';
  const url = (nom) => DOSSIER + nom + '.mp4';
  const borne = (v) => Math.max(0, Math.min(1, v));

  function creer(nom) {
    const a = new Audio(url(nom));
    a.preload = 'auto';
    return a;
  }

  /* boucles : deux lecteurs qui se relaient, pour éviter la coupure */
  const boucles = {};
  Object.values(AMBIANCES).forEach((mix) => Object.keys(mix).forEach((nom) => {
    if (!boucles[nom]) boucles[nom] = { p: [creer(nom), creer(nom)], i: 0, vol: 0, cible: 0 };
  }));

  /* effets : un lecteur par fichier */
  const effets = {};
  const nomsEffets = ['vague', 'cor', 'tonnerre'];
  Object.values(EFFETS).forEach((l) => l.forEach((e) => nomsEffets.push(e[1])));
  nomsEffets.forEach((nom) => { if (!effets[nom]) effets[nom] = creer(nom); });

  function jouer(nom, volume) {
    const a = effets[nom];
    if (!a || !actif() || document.hidden) return;
    a.pause();
    a.currentTime = 0;
    a.volume = borne(volume * VOLUME_GENERAL);
    a.play().catch(() => {});
  }

  /* les navigateurs n'autorisent le son qu'après un clic : on débloque tout ici */
  let debloque = false;
  function debloquer() {
    if (debloque) return;
    debloque = true;
    const tous = Object.values(effets).concat(...Object.values(boucles).map((b) => b.p));
    tous.forEach((a) => {
      a.muted = true;
      const p = a.play();
      if (p) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; })
              .catch(() => { a.muted = false; });
    });
  }

  function toutCouper() {
    Object.values(boucles).forEach((b) => { b.vol = 0; b.p.forEach((a) => a.pause()); });
    Object.values(effets).forEach((a) => a.pause());
  }

  btn.addEventListener('click', () => { if (actif()) debloquer(); else toutCouper(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) toutCouper(); });

  /* scène affichée : la dernière visible dans l'ordre d'empilement */
  const scenes = Array.from(document.querySelectorAll('.scene'));
  function sceneActive() {
    let meilleure = null, zMax = -Infinity;
    scenes.forEach((s) => {
      if (s.style.visibility === 'hidden' || parseFloat(getComputedStyle(s).opacity) < .5 ||
          getComputedStyle(s).visibility === 'hidden') return;
      const z = parseInt(getComputedStyle(s).zIndex, 10) || 0;
      if (z >= zMax) { zMax = z; meilleure = s; }
    });
    return meilleure;
  }

  /* vagues et transitions illustrées : un bruit quand elles entrent à l'écran */
  const panneaux = Array.from(document.querySelectorAll('.vague--avant, .trans--avant'))
    .map((el) => ({ el, dedans: false, orage: false }));
  const orage = document.querySelectorAll('.trans--avant')[1];
  panneaux.forEach((p) => { p.orage = p.el === orage; });

  let avant = null;               // position précédente dans la timeline
  let dernier = performance.now();

  function suivre() {
    const maintenant = performance.now();
    const dt = Math.min(.1, (maintenant - dernier) / 1000);
    dernier = maintenant;

    const t = tl.time();
    const prec = avant === null ? t : avant;
    avant = t;
    // on ne joue les effets qu'en descendant, et pas après un grand saut
    const passe = (moment) => prec < moment && t >= moment && t - prec < 8;

    if (actif()) {
      scenes.forEach((s) => {
        const t0 = parseFloat(s.dataset.t0);
        if (isNaN(t0)) return;
        (EFFETS[s.id] || []).forEach(([m, nom, vol]) => { if (passe(t0 + m)) jouer(nom, vol); });
      });
      // cor à l'arrivée de chaque chapitre
      debutsChapitres.forEach((d) => { if (passe(d + 1)) jouer('cor', .55); });
    }

    panneaux.forEach((p) => {
      const dedans = gsap.getProperty(p.el, 'y') < document.getElementById('stage').clientHeight * .9;
      if (dedans && !p.dedans && t > prec) {
        jouer('vague', .6);
        if (p.orage) jouer('tonnerre', .7);
      }
      p.dedans = dedans;
    });

    const scene = sceneActive();
    const mix = (scene && AMBIANCES[scene.id]) || {};
    Object.entries(boucles).forEach(([nom, b]) => {
      b.cible = actif() && !document.hidden ? (mix[nom] || 0) : 0;
      const pas = dt / FONDU;
      b.vol += Math.max(-pas, Math.min(pas, b.cible - b.vol));

      if (b.vol <= .001 && b.cible === 0) {
        b.p.forEach((a) => { if (!a.paused && !a.muted) a.pause(); });
        return;
      }
      let a = b.p[b.i];
      const autre = b.p[1 - b.i];
      if (a.paused) a.play().catch(() => {});

      // relais avant la fin de la boucle
      const reste = a.duration - a.currentTime;
      if (reste < RECOUVREMENT) {
        autre.currentTime = 0;
        autre.volume = 0;
        autre.play().catch(() => {});
        b.i = 1 - b.i;
        a = autre;
      }
      const ancien = b.p[1 - b.i];
      const k = ancien.paused ? 1 : borne(a.currentTime / RECOUVREMENT);
      a.volume = borne(b.vol * k * VOLUME_GENERAL);
      if (!ancien.paused) ancien.volume = borne(b.vol * (1 - k) * VOLUME_GENERAL);
    });
  }

  gsap.ticker.add(suivre);
})();
