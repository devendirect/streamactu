import { headers } from "next/headers";
import { aplatir, top10Series } from "@/lib/accueil";
import { checkRateLimit, getIp } from "@/lib/rate-limit";
import { getNouveautesSemaine } from "@/lib/tmdb";
import { bornesSemaine, getISOWeek } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Classement final du Top 10 StreamActu des séries d'une semaine terminée
 * (même calcul que l'accueil), lu chaque lundi par scripts/archiver-top10.mjs
 * pour l'archive en base. Sans paramètre : la semaine ISO précédente.
 * Données déjà publiques (accueil), en lecture seule ; non indexée.
 */
export async function GET(request: Request) {
  const ip = getIp(await headers());
  if (!checkRateLimit(`top10-semaine:${ip}`, 10, 60_000)) {
    return new Response("Trop de requêtes. Réessayez dans une minute.", { status: 429 });
  }

  const params = new URL(request.url).searchParams;
  const precedente = getISOWeek(new Date(Date.now() - 7 * 86_400_000));
  const semaine = Number(params.get("semaine") ?? precedente.semaine);
  const annee = Number(params.get("annee") ?? precedente.annee);
  const entete = { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" };

  if (!Number.isInteger(semaine) || !Number.isInteger(annee) || semaine < 1 || semaine > 53 || annee < 2020) {
    return Response.json({ erreur: "semaine ou annee invalide" }, { status: 400, headers: entete });
  }
  const { debut, fin } = bornesSemaine(semaine, annee);
  // Le classement d'une semaine en cours bouge encore : seulement une semaine terminée
  if (fin >= new Date().toISOString().slice(0, 10)) {
    return Response.json({ erreur: "semaine pas encore terminée" }, { status: 400, headers: entete });
  }

  const top = top10Series(aplatir(await getNouveautesSemaine(semaine, annee), "series"));
  return Response.json(
    {
      semaine,
      annee,
      debut,
      fin,
      titres: top.map((c, i) => ({ rang: i + 1, type: c.type, id: c.id, titre: c.titre, plateforme: c.plateforme?.id ?? null })),
    },
    { headers: entete }
  );
}
