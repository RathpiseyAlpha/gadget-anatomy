import * as THREE from 'three';

export interface InspectionTarget {
  id: string;
  label: string;
  object: THREE.Object3D;
  size?: string;
  /** Physical centimetres represented by one world unit in the close-up. */
  cmPerUnit?: number;
  detail?: THREE.Object3D;
}

export class BoardInspection {
  private readonly select = document.createElement('select');
  private readonly back = document.createElement('button');
  private readonly readout = document.createElement('div');
  private readonly caption = document.createElement('span');
  private readonly ruler = document.createElement('span');
  private readonly ray = new THREE.Raycaster();

  constructor(
    host: HTMLElement,
    tools: HTMLElement,
    canvas: HTMLCanvasElement,
    camera: THREE.OrthographicCamera,
    public readonly targets: InspectionTarget[],
    overview: string,
    onSelect: (target: InspectionTarget | undefined) => void,
  ) {
    this.select.className = 'inspect-select';
    this.select.setAttribute('aria-label', 'Inspect an object');
    this.select.add(new Option('Inspect an object', ''));
    for (const target of targets) this.select.add(new Option(target.label, target.id));
    this.select.addEventListener('change', () => onSelect(targets.find((t) => t.id === this.select.value)));

    this.back.className = 'btn';
    this.back.type = 'button';
    this.back.textContent = 'Back to overview';
    this.back.hidden = true;
    this.back.addEventListener('click', () => {
      onSelect(undefined);
      this.select.focus();
    });
    tools.append(this.select, this.back);

    this.readout.className = 'inspect-readout';
    this.caption.textContent = overview;
    this.caption.setAttribute('aria-live', 'polite');
    this.ruler.className = 'inspect-ruler';
    this.ruler.hidden = true;
    this.readout.append(this.caption, this.ruler);
    host.append(this.readout);

    let down: PointerEvent | undefined;
    canvas.addEventListener('pointerdown', (e) => {
      down = e.isPrimary && e.button === 0 ? e : undefined;
    });
    canvas.addEventListener('pointercancel', () => { down = undefined; });
    canvas.addEventListener('pointerup', (e) => {
      const start = down;
      down = undefined;
      if (this.select.value || !start || e.pointerId !== start.pointerId ||
          Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6) return;
      const rect = canvas.getBoundingClientRect();
      this.ray.setFromCamera(new THREE.Vector2(
        (e.clientX - rect.left) / rect.width * 2 - 1,
        1 - (e.clientY - rect.top) / rect.height * 2,
      ), camera);
      const objects = this.targets.filter((t) => this.visible(t.object)).map((t) => t.object);
      for (const hit of this.ray.intersectObjects(objects, true)) {
        let object: THREE.Object3D | null = hit.object;
        while (object && !objects.includes(object)) object = object.parent;
        const picked = this.targets.find((t) => t.object === object);
        if (picked) { onSelect(picked); break; }
      }
    });

    this.setTarget = (target) => {
      this.select.value = target?.id ?? '';
      this.back.hidden = !target;
      this.caption.textContent = target ? [target.label, target.size].filter(Boolean).join(' · ') : overview;
      this.ruler.hidden = !target || target.cmPerUnit === 0;
    };
  }

  readonly setTarget: (target: InspectionTarget | undefined) => void;

  /** The readout's height, kept by a ResizeObserver: the boards ask for it while placing labels on every frame, and
   *  reading offsetHeight there forced a full page layout per label (500 ms in a 3 s drag on the school lab). */
  private height = -1;
  private readonly sizes = new ResizeObserver(() => { this.height = this.readout.offsetHeight; });
  get readoutHeight() {
    if (this.height < 0) { this.height = this.readout.offsetHeight; this.sizes.observe(this.readout); }
    return this.height + 20;
  }

  private visible(object: THREE.Object3D | null): boolean {
    for (let part = object; part; part = part.parent) {
      if (!part.visible) return false;
    }
    return true;
  }

  refreshAvailability() {
    for (const [i, target] of this.targets.entries()) {
      this.select.options[i + 1]!.disabled = !this.visible(target.object);
    }
  }

  updateRuler(pixelsPerCm: number) {
    if (this.ruler.hidden || pixelsPerCm <= 0) return;
    const span = 86 / pixelsPerCm;
    const order = 10 ** Math.floor(Math.log10(span));
    const length = (span / order >= 5 ? 5 : span / order >= 2 ? 2 : 1) * order;
    const [value, unit] = length >= 100 ? [length / 100, 'm'] : length < 1 ? [length * 10, 'mm'] : [length, 'cm'];
    const label = `${Number(value.toPrecision(2))} ${unit}`;
    this.ruler.style.width = `${length * pixelsPerCm}px`;
    if (this.ruler.textContent !== label) this.ruler.textContent = label;
  }

  dispose() {
    this.sizes.disconnect();
    this.readout.remove();
  }
}

export function addObjectLabelToggle(host: HTMLElement, tools: HTMLElement, onChange: () => void) {
  const button = document.createElement('button');
  button.className = 'btn board-label-toggle';
  button.type = 'button';
  button.textContent = 'Labels';
  button.setAttribute('aria-label', 'Object labels');

  const key = 'ga-object-labels';
  function apply(shown: boolean) {
    button.setAttribute('aria-pressed', String(shown));
    host.dataset.objectLabels = shown ? 'shown' : 'hidden';
  }
  let shown = true;
  try { shown = localStorage.getItem(key) !== 'hidden'; } catch { /* Use the default for this visit. */ }
  apply(shown);
  button.addEventListener('click', () => {
    shown = host.dataset.objectLabels === 'hidden';
    apply(shown);
    try { localStorage.setItem(key, shown ? 'shown' : 'hidden'); } catch { /* The toggle still works on this board. */ }
    onChange();
  });
  tools.append(button);
}
