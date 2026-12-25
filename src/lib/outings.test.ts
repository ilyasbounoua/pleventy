import assert from "node:assert/strict";
import { test } from "node:test";
import { isOuting } from "./outings.ts";

test("leaves out help desks, recruitment and consultations", () => {
  for (const title of [
    "Écrivain public",
    "Permanence : écoute psychologique",
    "Déclic - Aide numérique",
    "S'informer sur ses droits en santé : Migrations santé",
    "Atelier d'idéation 1 - Budget Participatif - Mairie du 17e",
    "Saison 2026-2027 : ouverture des inscriptions",
    "Broyage en 2 temps de vos déchets verts",
  ]) {
    assert.equal(isOuting(title), false, title);
  }
});

test("keeps outings that share their words", () => {
  for (const title of [
    "Mode d'emploi pour metteur en scène",
    "Olivier de Benoist - Le Droit au Bonheur",
    "Conférence dessinée - Le droit à la fraîcheur",
    "Don du sang — Maison Formation et Emploi, Massy",
    "La permanence des rêves",
    "Atelier parents-enfants",
  ]) {
    assert.equal(isOuting(title), true, title);
  }
});
