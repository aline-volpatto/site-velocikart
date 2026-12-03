// Dados de negócio confirmados (docs/PLANEJAMENTO.md › decisões da responsável).
// Fonte única: componentes importam daqui; nada de número, endereço ou horário
// escrito em outro arquivo. Só constantes: não toca o DOM.

export const WHATSAPP = Object.freeze({
  international: '+55 47 99722-4651',
  e164: '5547997224651',
  display: '(47) 99722-4651',
});

export const INSTAGRAM = Object.freeze({
  handle: 'velocikart.racing',
});

export const ADDRESS = Object.freeze({
  street: 'Av. Gov. Celso Ramos, 345',
  district: 'Perequê',
  city: 'Porto Belo',
  state: 'SC',
});

export const OPENING_HOURS = Object.freeze({
  openDays: 'quarta a domingo',
  opens: '15h',
  closes: '21h',
  closedDays: 'segunda e terça',
});

// Mesmos horários no formato do schema.org (OpeningHoursSpecification), para o
// JSON-LD da VK-015. Manter em sincronia com OPENING_HOURS.
export const OPENING_HOURS_SCHEMA = Object.freeze({
  dayOfWeek: Object.freeze(['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  opens: '15:00',
  closes: '21:00',
});

// Mensagem padrão do WhatsApp (proposta v3, ratificada pela responsável).
export const DEFAULT_WHATSAPP_MESSAGE = 'Olá! Quero agendar uma bateria no Velocikart.';

// Capacidade da bateria confirmada pela responsável (03/12/2026): até 8 pilotos.
// Fonte única do limite: heats.js (seção Baterias) e LIMITS.pilotsMax
// (validators.js, formulário de orçamento) importam daqui.
export const MAX_PILOTS_PER_HEAT = 8;
