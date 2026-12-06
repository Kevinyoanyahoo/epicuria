// Accès au backend depuis le jeu : profil public, fil de ville, filiales, affaires.
export function api() {
  return window.base44 || null;
}

export async function me() {
  const b = api();
  if (!b || !b.auth) return null;
  try {
    if (!(await b.auth.isAuthenticated())) return null;
    return await b.auth.me();
  } catch (e) {
    return null;
  }
}

function rows(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return res.items || [];
}

// Mon profil public : ville, niveau, statut de Boss, rang local.
export async function syncProfile(patch) {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  // L'XP et les crédits ne passent jamais par le client : le profil public est
  // écrit côté serveur, qui garde l'XP validée par saveProgress.
  const data = Object.assign({}, patch || {});
  delete data.xp;
  delete data.cr;
  try {
    const res = await b.functions.invoke('playerProfile', data);
    return (res && res.data) || null;
  } catch (e) {
    return null;
  }
}

export async function myProfile() {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  try {
    const mine = rows(await b.entities.Player.filter({ uid: user.id }));
    return mine[0] || null;
  } catch (e) {
    return null;
  }
}

export async function cityPlayers(cityId, limit) {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.Player.filter({ city: cityId }, { sort: '-xp', limit: limit || 12 }));
  } catch (e) {
    return [];
  }
}

export async function cityPosts(cityId) {
  const b = api();
  if (!b) return [];
  try {
    const list = rows(await b.entities.CityPost.filter({ city: cityId }, { sort: '-createdAt', limit: 30 }));
    return list.filter((p) => !p.hidden);
  } catch (e) {
    return [];
  }
}

export async function addPost({ city, text, type }) {
  const b = api();
  const user = await me();
  if (!b || !user) return null;
  try {
    return await b.entities.CityPost.create({
      city,
      authorUid: user.id,
      authorName: user.full_name || 'Joueur',
      text,
      type: type || 'post',
      createdAt: Date.now(),
      reports: 0,
      hidden: false,
    });
  } catch (e) {
    return null;
  }
}

export async function reportPost(post) {
  const b = api();
  if (!b || !post) return;
  const reports = (post.reports || 0) + 1;
  try {
    await b.entities.CityPost.update(post.id, { reports, hidden: reports >= 3 });
  } catch (e) {}
}

export async function myBranches(cityId) {
  const b = api();
  const user = await me();
  if (!b || !user) return [];
  try {
    const q = { ownerUid: user.id };
    if (cityId) q.city = cityId;
    return rows(await b.entities.Branch.filter(q, { sort: '-createdAt', limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function cityBranches(cityId) {
  const b = api();
  if (!b) return [];
  try {
    return rows(await b.entities.Branch.filter({ city: cityId }, { limit: 20 }));
  } catch (e) {
    return [];
  }
}

export async function myDeals() {
  const b = api();
  const user = await me();
  if (!b || !user) return [];
  try {
    const sent = rows(await b.entities.Deal.filter({ fromUid: user.id }, { sort: '-created_date', limit: 20 }));
    const got = rows(await b.entities.Deal.filter({ toUid: user.id }, { sort: '-created_date', limit: 20 }));
    return { sent, got, uid: user.id };
  } catch (e) {
    return { sent: [], got: [], uid: null };
  }
}

// Joueurs présents dans la ville (position publiée par la tour).
export function onlineIn(cityId) {
  try {
    const list = typeof window.__epCityOnline === 'function' ? window.__epCityOnline() : [];
    return (list || []).filter((p) => p && p.city === cityId);
  } catch (e) {
    return [];
  }
}