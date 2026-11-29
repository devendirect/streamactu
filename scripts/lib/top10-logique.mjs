/**
 * Logique pure de l'archive du Top 10 (scripts/archiver-top10.mjs), testée
 * dans top10-logique.test.mjs.
 */

/** Semaine ISO d'une date (même calcul que getISOWeek de lib/utils.ts) */
export function semaineIso(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const debutAnnee = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return { semaine: Math.ceil(((d.getTime() - debutAnnee.getTime()) / 86400000 + 1) / 7), annee: d.getUTCFullYear() };
}

/** Semaine ISO écoulée : celle d'il y a 7 jours */
export function semainePrecedente(maintenant = new Date()) {
  return semaineIso(new Date(maintenant.getTime() - 7 * 86400000));
}

/**
 * Vérifie la réponse de /api/top10-semaine avant de l'écrire : la bonne
 * semaine, 1 à 10 titres, rangs 1..n dans l'ordre, sans doublon. Renvoie les
 * lignes à insérer, ou lève une erreur qui explique ce qui ne va pas.
 */
export function lignesTop10(reponse, attendue) {
  if (!reponse || reponse.semaine !== attendue.semaine || reponse.annee !== attendue.annee) {
    throw new Error(`semaine reçue ${reponse?.annee}-${reponse?.semaine}, attendue ${attendue.annee}-${attendue.semaine}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reponse.debut ?? "")) throw new Error(`lundi invalide : ${reponse.debut}`);
  const titres = Array.isArray(reponse.titres) ? reponse.titres : [];
  if (titres.length === 0 || titres.length > 10) throw new Error(`${titres.length} titres reçus (1 à 10 attendus)`);
  const vus = new Set();
  return titres.map((t, i) => {
    if (t.rang !== i + 1) throw new Error(`rang ${t.rang} à la position ${i + 1}`);
    if (t.type !== "film" && t.type !== "serie") throw new Error(`type inconnu : ${t.type}`);
    if (!Number.isInteger(t.id) || t.id <= 0) throw new Error(`identifiant invalide : ${t.id}`);
    const cle = `${t.type}-${t.id}`;
    if (vus.has(cle)) throw new Error(`titre en double : ${cle}`);
    vus.add(cle);
    return {
      annee: attendue.annee,
      semaine: attendue.semaine,
      rang: t.rang,
      type: t.type,
      tmdbId: t.id,
      plateforme: Number.isInteger(t.plateforme) ? t.plateforme : null,
      lundi: reponse.debut,
    };
  });
}
