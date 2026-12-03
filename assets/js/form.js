// Formulário de orçamento (VK-012): validação própria, erros acessíveis,
// estados idle/loading/success/error e confirmação num <dialog> antes de abrir
// o WhatsApp. Nada é enviado nem guardado: o link wa.me só abre com o clique
// da pessoa em "Abrir". Todo texto entra por textContent (nada de HTML).

import { buildQuoteLink } from './quote.js';
import {
  LIMITS,
  QUOTE_FIELDS,
  todayInSaoPaulo,
  validateCompany,
  validateDate,
  validateMessage,
  validateName,
  validateOccasion,
  validatePhone,
  validatePilots,
  validateQuote,
} from './validators.js';

const LABELS = Object.freeze({
  nome: 'Nome',
  empresa: 'Empresa',
  whatsapp: 'WhatsApp',
  pilotos: 'Pilotos',
  data: 'Data desejada',
  ocasiao: 'Ocasião',
  mensagem: 'Mensagem',
});

const SINGLE_FIELD = Object.freeze({
  nome: validateName,
  empresa: validateCompany,
  whatsapp: validatePhone,
  pilotos: validatePilots,
  data: (value) => validateDate(value, todayInSaoPaulo(new Date())),
  ocasiao: validateOccasion,
  mensagem: validateMessage,
});

const SUCCESS_TEXT = 'Pronto: sua mensagem está pronta no WhatsApp.';
const FAILURE_TEXT = 'Erro: não foi possível preparar a mensagem. Tente de novo.';

function initQuoteForm(form) {
  const section = form.closest('.quote');
  const fallback = section.querySelector('.quote-fallback');
  const dialog = section.querySelector('.modal');
  const openLink = dialog.querySelector('.modal-open');
  const backButton = dialog.querySelector('.modal-back');
  const submit = form.querySelector('.quote-submit');
  const summary = form.querySelector('.quote-summary');
  const status = form.querySelector('.quote-status');
  const loading = form.querySelector('.quote-loading');

  // Sem <dialog> nativo (navegador antigo), fica o link direto do HTML.
  if (typeof dialog.showModal !== 'function') return;

  const input = (field) => form.elements.namedItem(field);
  const errorBox = (field) => document.getElementById(`quote-${field}-erro`);

  let busy = false;
  let confirmed = false;

  function setState(state) {
    form.dataset.state = state;
    const isLoading = state === 'loading';
    form.setAttribute('aria-busy', String(isLoading));
    loading.hidden = !isLoading;
    // aria-disabled (e não disabled) mantém o botão focável para o retorno do foco.
    if (isLoading) submit.setAttribute('aria-disabled', 'true');
    else submit.removeAttribute('aria-disabled');
    if (state !== 'success') status.replaceChildren();
  }

  function showFieldError(field, message) {
    const box = errorBox(field);
    box.querySelector('.quote-error__text').textContent = `Erro: ${message}`;
    box.hidden = false;
    const control = input(field);
    control.setAttribute('aria-invalid', 'true');
    control.setAttribute('aria-describedby', box.id);
  }

  function clearFieldError(field) {
    errorBox(field).hidden = true;
    const control = input(field);
    control.removeAttribute('aria-invalid');
    control.removeAttribute('aria-describedby');
  }

  function renderSummary(errors) {
    const fields = QUOTE_FIELDS.filter((field) => field in errors);
    if (fields.length === 0) {
      summary.replaceChildren();
      return;
    }
    const title = document.createElement('p');
    title.className = 'quote-summary__title';
    const icon = document.createElement('span');
    icon.className = 'quote-error__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '✕';
    const count = fields.length === 1 ? '1 campo' : `${fields.length} campos`;
    title.append(icon, `Erro: confira ${count}.`);

    const list = document.createElement('ul');
    list.className = 'quote-summary__list';
    for (const field of fields) {
      const link = document.createElement('a');
      link.href = `#quote-${field}`;
      link.dataset.field = field;
      link.textContent = `${LABELS[field]}: ${errors[field]}`;
      const item = document.createElement('li');
      item.append(link);
      list.append(item);
    }
    summary.replaceChildren(title, list);
  }

  function readRaw() {
    return Object.fromEntries(QUOTE_FIELDS.map((field) => [field, input(field).value]));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return; // trava contra envio duplo
    busy = true;
    setState('loading');

    const { valid, values, errors } = validateQuote(readRaw(), todayInSaoPaulo(new Date()));
    for (const field of QUOTE_FIELDS) {
      if (field in errors) showFieldError(field, errors[field]);
      else clearFieldError(field);
    }

    if (!valid) {
      renderSummary(errors);
      setState('error');
      busy = false;
      input(QUOTE_FIELDS.find((field) => field in errors)).focus();
      return;
    }

    renderSummary({});
    let link;
    try {
      link = buildQuoteLink(values);
    } catch {
      setState('error');
      status.textContent = FAILURE_TEXT;
      busy = false;
      return;
    }
    openLink.href = link;
    confirmed = false;
    dialog.showModal();
  }

  // Depois de um envio com erro, o aviso do campo some assim que ele fica
  // válido. O resumo (role="alert") só muda no próximo envio: alterá-lo a cada
  // tecla faria o leitor de tela reanunciá-lo, com uma contagem desatualizada.
  function handleEdit(event) {
    const field = event.target.name;
    if (!(field in SINGLE_FIELD) || event.target.getAttribute('aria-invalid') !== 'true') return;
    if (SINGLE_FIELD[field](event.target.value).ok) clearFieldError(field);
  }

  form.addEventListener('submit', handleSubmit);
  form.addEventListener('input', handleEdit);
  form.addEventListener('change', handleEdit);

  summary.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-field]');
    if (!link) return;
    event.preventDefault();
    input(link.dataset.field).focus();
  });

  // Fecha depois do clique, para não interferir na abertura do link.
  openLink.addEventListener('click', () => {
    confirmed = true;
    setTimeout(() => dialog.close(), 0);
  });
  backButton.addEventListener('click', () => dialog.close());

  // O <dialog> modal deixa o Tab sair para a interface do navegador; aqui o
  // foco circula só entre "Abrir" e "Voltar".
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const first = openLink;
    const last = backButton;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  });

  // Fecha por "Abrir", "Voltar" ou Esc: destrava e devolve o foco ao botão.
  dialog.addEventListener('close', () => {
    busy = false;
    if (confirmed) {
      setState('success');
      status.textContent = SUCCESS_TEXT;
    } else {
      setState('idle');
    }
    submit.focus();
  });

  input('data').min = todayInSaoPaulo(new Date());
  // Limite de pilotos: LIMITS.pilotsMax (fonte única em business.js).
  input('pilotos').max = String(LIMITS.pilotsMax);
  fallback.hidden = true;
  form.hidden = false;
}

const form = document.querySelector('.quote-form');
if (form) initQuoteForm(form);
