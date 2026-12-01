import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/jetbrains-mono/800.css';
import './styles/tokens.css';
import './styles/app.css';
import { parse } from './router.ts';
import { applyTheme, readTheme, type View } from './ui/common.ts';
import { closeup, compare, credits, projector } from './ui/pages.ts';
import { shelf } from './ui/shelf.ts';
import { viewer } from './ui/viewer.ts';
import { journey } from './ui/journey.ts';
import { scene } from './ui/scene.ts';
import { cloudView } from './ui/cloud.ts';
import { labView } from './ui/labs.ts';
import { learnSoftware } from './ui/learn-software.ts';
import { learnSoftwareTypes } from './ui/learn-software-types.ts';
import { learnInstall } from './ui/learn-install.ts';
import type { SoftwareStep } from './content/learn.ts';
import type { SoftwareTypesStep } from './content/learn-types.ts';

const root = document.getElementById('app')!;
let current: View | null = null;

function render() {
  current?.dispose();
  const r = parse(location.hash);
  window.scrollTo(0, 0);
  root.className = `page page--${r.view}`;
  current = r.view === 'device' ? viewer(root, r.device, r.part, r.photo, r.in ?? null, r.from ?? null)
    : r.view === 'compare' ? compare(root, r.part, r.from ?? null)
    : r.view === 'closeup' ? closeup(root, r.part, r.from ?? null)
    : r.view === 'show' ? projector(root, r.device, r.part)
    : r.view === 'journey' ? journey(root, r.journey, r.step)
    : r.view === 'scene' ? scene(root, r.scene, r.layers)
    : r.view === 'cloud' ? cloudView(root, r.lab)
    : r.view === 'lab' ? labView(root, r.lab, r.application)
    : r.view === 'learn'
      ? (r.page === 'software'
        ? learnSoftware(root, r.step as SoftwareStep)
        : r.page === 'software-types'
          ? learnSoftwareTypes(root, r.step as SoftwareTypesStep)
          : learnInstall(root, Number(r.step)))
    : r.view === 'credits' ? credits(root)
    : shelf(root, 'topic' in r ? r.topic : null, 'section' in r ? (r.section ?? null) : null);
  const h1 = root.querySelector('h1')?.textContent?.trim();
  document.title = r.view === 'shelf' || !h1 ? 'Gadget Anatomy' : `${h1} · Gadget Anatomy`;
}

applyTheme(readTheme());
window.addEventListener('hashchange', render);
render();
