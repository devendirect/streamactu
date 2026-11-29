"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { PersonneCasting } from "@/types";
import Icone from "@/components/Icone";
import { evenementGA } from "@/lib/ga";

interface TitrePersonne {
  type: "film" | "serie";
  id: number;
  titre: string;
  annee: number | null;
  href: string;
  affiche: string | null;
  personnage: string | null;
  plateformes: { nom: string; slug: string; couleur: string }[];
}

type Etat = { etat: "charge" } | { etat: "ok"; titres: TitrePersonne[] } | { etat: "erreur" };

interface Props {
  casting: PersonneCasting[];
  /** Titre de la fiche, retiré de la liste */
  fiche: { type: "film" | "serie"; id: number };
}

/**
 * Distribution principale. Un clic sur une personne ouvre, sous la liste, ses
 * autres films et séries disponibles aujourd'hui en streaming en France
 * (/api/personne). Rien n'est chargé avant le clic, et aucune page acteur
 * n'est créée : rien à indexer.
 */
export default function DistributionFiche({ casting, fiche }: Props) {
  const [choisi, setChoisi] = useState<PersonneCasting | null>(null);
  const [etats, setEtats] = useState<Record<number, Etat>>({});
  const panneau = useRef<HTMLDivElement>(null);

  async function charger(p: PersonneCasting) {
    if (etats[p.id]?.etat === "ok" || etats[p.id]?.etat === "charge") return;
    setEtats((e) => ({ ...e, [p.id]: { etat: "charge" } }));
    try {
      const res = await fetch(`/api/personne/${p.id}?sauf=${fiche.type}-${fiche.id}`);
      if (!res.ok) throw new Error(String(res.status));
      const { titres } = (await res.json()) as { titres: TitrePersonne[] };
      setEtats((e) => ({ ...e, [p.id]: { etat: "ok", titres } }));
    } catch {
      setEtats((e) => ({ ...e, [p.id]: { etat: "erreur" } }));
    }
  }

  function choisir(p: PersonneCasting) {
    if (choisi?.id === p.id) {
      setChoisi(null);
      return;
    }
    setChoisi(p);
    evenementGA("clic_acteur", { personne: p.nom });
    void charger(p);
    // Sur téléphone, le panneau est sous la liste : on l'amène à l'écran
    requestAnimationFrame(() => panneau.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  const etat = choisi ? etats[choisi.id] : undefined;

  return (
    <>
      <p className="-mt-2 mb-4 text-[14px] text-texte-2">Choisissez une personne pour voir ses autres titres en streaming.</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-3.5 gap-y-[18px]">
        {casting.slice(0, 8).map((personne) => {
          const actif = choisi?.id === personne.id;
          return (
            <li key={personne.id} className="min-w-0">
              <button
                type="button"
                onClick={() => choisir(personne)}
                aria-expanded={actif}
                aria-controls="panneau-acteur"
                className={`group flex w-full min-w-0 items-center gap-3 rounded-full py-1 pr-3 pl-1 text-left transition-colors duration-200 hover:bg-surface ${
                  actif ? "bg-surface" : ""
                }`}
              >
                <span
                  className={`relative size-[60px] flex-none overflow-hidden rounded-full bg-surface-2 ring-2 transition-[box-shadow] duration-200 ${
                    actif ? "ring-ambre" : "ring-transparent group-hover:ring-white/20"
                  }`}
                >
                  {personne.photo && <Image src={personne.photo} alt="" fill sizes="60px" className="object-cover" />}
                </span>
                <span className="min-w-0">
                  <strong className="block truncate text-[15px]">{personne.nom}</strong>
                  <span className="block truncate text-[13.5px] text-texte-2">{personne.personnage}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id="panneau-acteur" ref={panneau} aria-live="polite" className="scroll-mt-24">
        {choisi && (
          <div className="mt-5 rounded-[14px] border border-trait bg-surface p-[clamp(16px,2vw,22px)]">
            <div className="mb-3.5 flex items-start justify-between gap-4">
              <h3 className="text-[clamp(17px,1.4vw,19px)] font-bold">
                {choisi.nom} dans d&apos;autres titres en streaming
              </h3>
              <button
                type="button"
                onClick={() => setChoisi(null)}
                aria-label="Fermer"
                className="grid size-8 flex-none place-items-center rounded-full bg-white/10 transition-colors duration-200 hover:bg-white/20"
              >
                <Icone nom="fermer" taille={16} />
              </button>
            </div>

            {(!etat || etat.etat === "charge") && (
              <ul aria-hidden="true" className="flex gap-3 overflow-hidden">
                {Array.from({ length: 5 }, (_, i) => (
                  <li key={i} className="aspect-[2/3] w-[118px] flex-none animate-pulse rounded-[10px] bg-surface-2" />
                ))}
              </ul>
            )}

            {etat?.etat === "erreur" && (
              <p className="text-[15px] text-texte-doux">La liste n&apos;a pas pu être chargée. Réessayez dans un moment.</p>
            )}

            {etat?.etat === "ok" && etat.titres.length === 0 && (
              <p className="text-[15px] text-texte-doux">
                Aucun autre film ou série avec {choisi.nom} n&apos;est disponible aujourd&apos;hui sur les plateformes suivies en France.
              </p>
            )}

            {etat?.etat === "ok" && etat.titres.length > 0 && (
              <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
                {etat.titres.map((t) => (
                  <li key={`${t.type}-${t.id}`} className="w-[118px] flex-none snap-start">
                    <Link href={t.href} className="group block">
                      <span className="relative block aspect-[2/3] overflow-hidden rounded-[10px] bg-surface-2">
                        {t.affiche && (
                          <Image
                            src={t.affiche}
                            alt=""
                            fill
                            sizes="118px"
                            className="object-cover transition-transform duration-[400ms] ease-salle group-hover:scale-[1.04]"
                          />
                        )}
                      </span>
                      <span className="mt-2 line-clamp-2 block text-[14px] leading-snug font-semibold group-hover:text-ambre">
                        {t.titre}
                      </span>
                      <span className="block text-[12.5px] text-texte-2">
                        {t.type === "film" ? "Film" : "Série"}
                        {t.annee ? ` · ${t.annee}` : ""}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-texte-doux">
                        <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: t.plateformes[0].couleur }} />
                        {t.plateformes[0].nom}
                        {t.plateformes.length > 1 ? ` +${t.plateformes.length - 1}` : ""}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </>
  );
}
