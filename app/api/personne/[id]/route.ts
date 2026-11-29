import { headers } from "next/headers";
import { checkRateLimit, getIp } from "@/lib/rate-limit";
import { getTitresPersonne } from "@/lib/tmdb";

/**
 * Panneau acteur des fiches : autres films et séries d'une personne,
 * disponibles aujourd'hui en streaming en France. Chargé au clic, sans page
 * propre : rien à indexer.
 *
 *   GET /api/personne/1234?sauf=film-1726   (sauf : le titre de la fiche)
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const entete = { "X-Robots-Tag": "noindex" };
  const ip = getIp(await headers());
  if (!checkRateLimit(`personne:${ip}`, 30, 60_000)) {
    return Response.json({ erreur: "Trop de requêtes. Réessayez dans une minute." }, { status: 429, headers: entete });
  }

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ erreur: "identifiant invalide" }, { status: 400, headers: entete });
  }
  const sauf = new URL(request.url).searchParams.get("sauf") ?? "";

  try {
    const titres = (await getTitresPersonne(id)).filter((t) => `${t.type}-${t.id}` !== sauf).slice(0, 10);
    return Response.json({ titres }, { headers: { ...entete, "Cache-Control": "public, max-age=3600" } });
  } catch (err) {
    console.error("[personne]", err instanceof Error ? err.message : err);
    return Response.json({ erreur: "indisponible" }, { status: 502, headers: entete });
  }
}
