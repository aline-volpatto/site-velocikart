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
