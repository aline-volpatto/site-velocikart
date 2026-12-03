// Seção Baterias (VK-010): dados confirmados pela responsável em 03/12/2026.
// Só constantes, sem efeito colateral. O HTML da seção é estático e precisa
// bater com estes valores (conferido em tests/unit/heats.test.mjs).
// O limite de pilotos vem de business.js (fonte única) e é reexportado aqui.

import { MAX_PILOTS_PER_HEAT } from './business.js';

export const HEATS = Object.freeze([
  Object.freeze({ minutes: 15, pricePerPilot: 'R$ 85,00' }),
]);

export { MAX_PILOTS_PER_HEAT };
