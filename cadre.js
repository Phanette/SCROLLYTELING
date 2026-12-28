// CADRE : sur les écrans qui ne sont pas des PC, on affiche la version PC (1280 x 720)
// réduite et centrée dans la page. A charger AVANT les autres scripts du projet.
(function () {
  'use strict';
  const L = 1280, H = 720;                       // taille de la composition dans le cadre
  const ecran = document.getElementById('ecran');
  const stage = document.getElementById('stage');

  function ajuster() {
    const w = document.documentElement.clientWidth, h = window.innerHeight;
    const cadre = w < 1024 || w / h < 4 / 3;     // téléphone, tablette, portrait
    ecran.classList.toggle('en-cadre', cadre);
    stage.style.setProperty('--echelle', cadre ? Math.min(w / L, h / H) : 1);
  }
  ajuster();
  window.addEventListener('resize', () => {
    ajuster();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  });
})();
