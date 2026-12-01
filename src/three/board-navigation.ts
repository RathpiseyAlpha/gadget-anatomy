import { MOUSE, TOUCH, type OrthographicCamera } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function boardNavigationHint() {
  return matchMedia('(pointer: coarse)').matches
    ? 'Drag to move · Pinch to zoom'
    : 'Drag to move · Scroll to zoom · Right-drag to orbit';
}

export function createBoardControls(camera: OrthographicCamera, canvas: HTMLCanvasElement) {
  const controls = new OrbitControls(camera, canvas);
  controls.mouseButtons.LEFT = MOUSE.PAN;
  controls.mouseButtons.RIGHT = MOUSE.ROTATE;
  controls.touches.ONE = TOUCH.PAN;
  controls.touches.TWO = TOUCH.DOLLY_PAN;
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;
  canvas.title = boardNavigationHint();
  return controls;
}

/** A drag, even one that returns to its starting point, must never select a device. */
export function onBoardTap(canvas: HTMLCanvasElement, pick: (event: PointerEvent) => void) {
  let start: PointerEvent | undefined;
  const moved = (event: PointerEvent) => start &&
    Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 6;
  canvas.addEventListener('pointerdown', (event) => {
    start = event.isPrimary && event.button === 0 ? event : undefined;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (start?.pointerId === event.pointerId && moved(event)) start = undefined;
  });
  canvas.addEventListener('pointercancel', () => { start = undefined; });
  canvas.addEventListener('pointerup', (event) => {
    const tap = start?.pointerId === event.pointerId && !moved(event);
    start = undefined;
    if (tap) pick(event);
  });
}
