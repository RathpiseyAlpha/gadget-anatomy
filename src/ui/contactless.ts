import { contactCases, contactDevices, exampleGap, type ContactCase } from '../content/contactless.ts';
import { topicOf } from '../content/topics.ts';
import { href } from '../router.ts';
import { ContactlessBoard, ContactScaleBoard } from '../three/contactless-board.ts';
import { REDUCE, webglAvailable } from '../three/stage.ts';
import { backLink, esc, topBar, topicStepper, wireTopBar, type View } from './common.ts';

export function contactlessLab(root: HTMLElement, application?: string): View {
  const home = topicOf(c => c.kind === 'lab' && c.lab === 'contactless');
  let selected = contactCases.find(c => c.id === application) ?? contactCases[0]!;
  let compare = application === 'sizes', step = 0;
  let board: ContactlessBoard | ContactScaleBoard | undefined;
  let awaitingReply = false;
  const gl = webglAvailable();
  root.innerHTML = topBar('<h1 class="title">NFC and RFID in use</h1>',backLink('#/t/input-output','Back to Input and output'),false,'Input and output') +
    `<main class="journey" id="main" tabindex="-1">
      <div class="contact-picker"><label for="contact-case">Application</label>
      <select id="contact-case">${contactCases.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select>
      <button class="btn btn--sm" type="button" id="contact-sizes">Compare sizes</button></div>
      <div class="journey-body"><section class="board" aria-label="Contactless hardware"><div class="stage" id="board"></div></section>
      <aside class="side"><div class="narr"><div id="exchange-panel"></div>${topicStepper(home)}</div></aside></div></main>`;
  wireTopBar(root);
  const host = root.querySelector<HTMLElement>('#board')!, area = root.querySelector<HTMLElement>('#exchange-panel')!;
  const picker = root.querySelector<HTMLSelectElement>('#contact-case')!, sizes = root.querySelector<HTMLButtonElement>('#contact-sizes')!;
  const deviceLink = (id: string) => {
    const d = contactDevices.find(x => x.id === id)!;
    return `<a class="btn btn--sm" href="${href({view:'device',device:id,part:null,photo:false,from:'lab:contactless:'+(compare?'sizes':selected.id)})}">${esc(d.name)}</a>`;
  };
  const phaseTitle = (c: ContactCase) => [c.title, 'Reader sends a query', c.reader + ' receives the reply', c.result][step];
  const display = document.createElement('section');
  display.className = 'contact-display';
  display.setAttribute('aria-label','Simulated application display');
  function updateDisplay(c: ContactCase) {
    display.hidden = compare || step < 2;
    if (display.hidden) { display.replaceChildren(); return; }
    const reply = step === 2;
    const fields: [string, string][] = reply ? (awaitingReply ? [['From',c.carrier]] : [c.received]) : c.record;
    display.dataset.phase = reply ? 'reply' : 'result';
    display.innerHTML = `<strong>${esc(reply ? c.reader + (awaitingReply ? ' · Receiving' : ' · Reply received') : c.display)}</strong>
      <dl>${fields.map(([key,value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
  }
  function renderStep(focus = false) {
    awaitingReply = !compare && step === 2 && !!board && !REDUCE;
    updateDisplay(selected);
    if (compare) {
      area.innerHTML = `<p class="step-count">Scale comparison</p><h2>Five devices, one scale</h2>
        <p class="what">Compare both wallet cards with the 25 mm sticker, the long UHF inlay and the reader knob. The marks on the mat span 100 mm.</p>
        <div class="at-work"><p class="tag">Open a teardown</p><div class="layer-row">${contactDevices.map(d=>deviceLink(d.id)).join('')}</div></div>`;
      return;
    }
    const c = selected, gap = exampleGap(c,step);
    if (board instanceof ContactlessBoard) board.setStep(step);
    const description = [`Present the ${c.carrier.toLowerCase()} to the ${c.reader.toLowerCase()} and follow one exchange.`,c.query,awaitingReply ? `Follow the reply from the ${c.carrier.toLowerCase()} back to the ${c.reader.toLowerCase()}.` : c.reply,c.outcome][step]!;
    const present = c.id === 'museum' ? 'Tap the exhibit with the phone' : 'Present '+c.carrier.toLowerCase();
    const device = contactDevices.find(d=>d.id===c.device)!;
    const direction = step === 1 ? c.reader+' → '+c.carrier : step === 2 ? c.carrier+' → '+c.reader : '';
    area.innerHTML = `<p class="step-count">Step ${step+1} of 4 · ${esc(c.band)}</p>
      <h2 tabindex="-1">${esc(phaseTitle(c)!)}</h2><p class="what">${esc(description)}</p>
      ${direction ? `<p class="why-box"><b>Signal direction</b>${esc(direction)}</p>` : ''}
      <div class="row nav-row"><button class="btn" type="button" data-prev ${step===0?'disabled':''}>Previous</button>
      <button class="btn btn--primary" type="button" data-next ${awaitingReply?'disabled':''}>${esc([present,c.readAction,c.applyAction,'Try again'][step]!)}</button></div>
      <dl class="meta"><div><dt>${step===0?'Starting gap':'Read gap'}</dt><dd>${gap} mm</dd></div><div><dt>${esc(c.carrier)}</dt><dd>${esc(device.size.text)}</dd></div>
      <div><dt>Reader</dt><dd>${c.id==='door'?'Ø32 × 44 mm reader knob':c.id==='attendance'?'119 × 76 × 17 mm housing':'Illustrative housing at a representative size'}</dd></div></dl>
      <div class="at-work"><p class="tag">Open a teardown</p><div class="layer-row">${deviceLink(c.device)}${c.id==='door'?deviceLink('smart-lock'):''}</div></div>
      <p class="credit">${c.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')}</p>`;
    if (focus) area.querySelector<HTMLElement>('h2')!.focus();
  }
  function receiveReply() {
    awaitingReply = false;
    updateDisplay(selected);
    area.querySelector<HTMLElement>('.what')!.textContent = selected.reply;
    area.querySelector<HTMLButtonElement>('[data-next]')!.disabled = false;
  }
  function switchView() {
    board?.dispose(); board = undefined; host.replaceChildren();
    picker.value = selected.id;
    sizes.setAttribute('aria-pressed', String(compare));
    sizes.textContent = compare ? 'Back to interaction' : 'Compare sizes';
    if (gl) board = compare ? new ContactScaleBoard(host) : new ContactlessBoard(host,selected,receiveReply);
    else host.innerHTML = '<p class="nogl">The hardware dimensions and each step of the exchange are available in the lesson.</p>';
    host.append(display);
    step=0; renderStep();
    history.replaceState(null,'',href({view:'lab',lab:'contactless',application:compare?'sizes':selected.id}));
  }
  area.addEventListener('click',e=>{
    const button=(e.target as HTMLElement).closest('button');
    if (button?.hasAttribute('data-next')) step=(step+1)%4;
    else if (button?.hasAttribute('data-prev')) step=Math.max(0,step-1);
    else return;
    renderStep(true);
  });
  picker.addEventListener('change',()=>{ selected=contactCases.find(c=>c.id===picker.value)!;compare=false;switchView(); });
  sizes.addEventListener('click',()=>{compare=!compare;switchView();});
  switchView();
  return { dispose() { board?.dispose(); } };
}
