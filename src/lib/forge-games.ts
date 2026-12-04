// Juegos publicados desde Tangelo Game Forge (lo genera Forge: no editar a mano).
import type { GameDef } from './games';

export const FORGE_GAMES: GameDef[] = [
 {
  "id": "fg-drift-control",
  "name": "DRIFT CONTROL",
  "kind": "playable",
  "avatarMode": "mc",
  "unlockLevel": 1,
  "unlockGems": 0,
  "color": "#0B0711",
  "ink": "#FFFFFF",
  "serial": "FG-401",
  "tagline": "Derrapa y escapa de la poli",
  "how": "A/D o toca los lados para girar y derrapar; Espacio = turbo. Esquiva y no te atrapen.",
  "par": 3500,
  "maxRate": 600,
  "maxScore": 70000,
  "minMs": 3000,
  "src": "fg-drift-control",
  "forge": true
 },
 {
  "id": "fg-gymbros",
  "name": "GYMBROS",
  "kind": "playable",
  "avatarMode": "mc",
  "unlockLevel": 1,
  "unlockGems": 0,
  "color": "#FF5A1F",
  "ink": "#0A0A0A",
  "serial": "FG-402",
  "tagline": "Press de banca explosivo",
  "how": "Toca o pulsa ESPACIO cuando el marcador cruce la zona verde. 10 repeticiones.",
  "par": 1800,
  "maxRate": 900,
  "maxScore": 3800,
  "minMs": 4000,
  "src": "fg-gymbros",
  "forge": true
 },
 {
  "id": "fg-bestial-arena",
  "name": "BESTIAL ARENA",
  "kind": "playable",
  "avatarMode": "mc",
  "unlockLevel": 1,
  "unlockGems": 0,
  "color": "#D97706",
  "ink": "#0B0E14",
  "serial": "FG-403",
  "tagline": "Duelo medieval contra la IA",
  "how": "A/D mover · Espacio saltar · J atacar · K bloquear · L esquivar. A 0 PV, el rival cae.",
  "par": 2750,
  "maxRate": 1200,
  "maxScore": 4000,
  "minMs": 3000,
  "src": "fg-bestial-arena",
  "forge": true
 }
];
