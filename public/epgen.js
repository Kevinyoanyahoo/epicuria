/* Greffe du moteur classique : missions générées, missions VIP et événements.
   Ce script est chargé après le moteur principal du index.html : il partage donc
   son environnement lexical (S, MISSIONS, ELITES, ZONE…) sans le modifier. */
(function () {
  if (window.__epgenReady) return;
  window.__epgenReady = true;
  window.EPGEN = window.EPGEN || {};

  // Le niveau réel (sans plafond) sert aux badges de la tour 3D et des salons.
  try { window.myLv = myLv; } catch (e) {}

  // Libellés d'étage pour les missions générées et les dossiers VIP.
  try {
    ZONE.gen = ['Sur mesure', 'SUR MESURE'];
    ZONE.vip = ['Mission VIP', 'MISSION VIP'];
    KLAB.gen = 'Sur mesure';
    KLAB.vip = 'VIP';
  } catch (e) {}

  // ELITES() sert aussi les missions générées à la volée, sans toucher aux autres.
  try {
    var baseElites = ELITES;
    ELITES = function () {
      var E = baseElites();
      Object.assign(E, window.EPGEN);
      return E;
    };
  } catch (e) {}

  function register(id, entry, meta) {
    window.EPGEN[id] = entry;
    if (!MI(id)) {
      MISSIONS.push({
        id: id,
        kind: (meta && meta.kind) || 'gen',
        eng: 1,
        req: (meta && meta.req) || 1,
        xp: (meta && meta.xp) || 300,
        cr: (meta && meta.cr) || 300,
      });
      MISSIONS.sort(function (a, b) { return a.req - b.req; });
    }
    return id;
  }

  window.EPGenHooks = {
    register: register,
    san: function (r) { return sanCustom(r); },
    play: function (id) {
      try { initAudio(); SFX.sel(); } catch (e) {}
      startMission(id);
    },
    openMissions: function () { panelMissions(); },
    // Missions fixes encore jouables au niveau du joueur.
    fixedLeft: function () {
      return MISSIONS.filter(function (m) {
        return !m.hidden && !m.eng && ['story', 'command', 'elite', 'afr'].indexOf(m.kind) >= 0;
      }).filter(function (m) { return mAccess(m) && !S.done[m.id]; }).length;
    },
    ctx: function () {
      return {
        lv: myLv(),
        rank: rankOf(myLv()),
        track: S.track || '',
        employer: (S.career && S.career.employer) || '',
        city: S.city || '',
      };
    },
    sheet: function (title, html) { openSheet(title, html); },
    hide: function () { hideSheet(); },
    fmt: function (n) { return fmt(n); },
    esc: function (s) { return esc(s); },
  };
})();
