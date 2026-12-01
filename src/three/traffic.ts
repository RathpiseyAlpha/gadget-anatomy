import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export function trafficLine(
  curve: THREE.Curve<THREE.Vector3>,
  color: number,
  { width = 2.5, opacity = 0.94 } = {},
): Line2 {
  const geometry = new LineGeometry().setPositions(curve.getPoints(96).flatMap((p) => p.toArray()));
  const material = new LineMaterial({
    color, linewidth: width, opacity, transparent: true, depthWrite: false, toneMapped: false,
  });
  return new Line2(geometry, material);
}

/** A stylized radio waveform along an arc, tapering into both antenna endpoints. */
export function radioWaveCurve(arc: THREE.QuadraticBezierCurve3) {
  const span = arc.v2.clone().sub(arc.v0);
  const length = span.length();
  const cycles = THREE.MathUtils.clamp(Math.round(length / 24), 3, 8);
  const amplitude = Math.min(length * 0.13, 12);
  const across = new THREE.Vector3(-span.z, 0, span.x).normalize();
  if (across.lengthSq() === 0) across.set(1, 0, 0);
  const segments = cycles * 12;
  const points = [arc.v0.clone()];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const offset = Math.sin(2 * Math.PI * cycles * t) * Math.sin(Math.PI * t) * amplitude;
    points.push(arc.getPoint(t).addScaledVector(across, offset));
  }
  points.push(arc.v2.clone());
  return new THREE.CatmullRomCurve3(points);
}

let dotTexture: THREE.DataTexture | undefined;

function roundDot() {
  if (dotTexture) return dotTexture;
  const size = 16;
  const rgba = new Uint8Array(size * size * 4).fill(255);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const distance = Math.hypot(col + 0.5 - size / 2, row + 0.5 - size / 2);
      rgba[(row * size + col) * 4 + 3] = Math.round(255 * THREE.MathUtils.clamp(7.85 - distance, 0, 1));
    }
  }
  dotTexture = new THREE.DataTexture(rgba, size, size);
  dotTexture.magFilter = THREE.LinearFilter;
  dotTexture.minFilter = THREE.LinearFilter;
  dotTexture.needsUpdate = true;
  return dotTexture;
}

/** Small screen-space dots keep the same diameter at room and component zoom levels. */
export class PacketDots extends THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  private readonly positions: THREE.BufferAttribute;
  private readonly point = new THREE.Vector3();

  constructor(count: number, color: number) {
    const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    super(new THREE.BufferGeometry().setAttribute('position', positions), new THREE.PointsMaterial({
      color, size: 5.6, map: roundDot(), sizeAttenuation: false, alphaTest: 0.04,
      transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.positions = positions;
    this.frustumCulled = false;
    this.renderOrder = 4;
  }

  follow(curve: THREE.Curve<THREE.Vector3>, phase: number, still: boolean, reverse = false) {
    const count = this.positions.count;
    for (let i = 0; i < count; i++) {
      const t = still ? (i + 0.5) / count : (phase + i / count) % 1;
      curve.getPointAt(reverse ? 1 - t : t, this.point);
      this.positions.setXYZ(i, this.point.x, this.point.y, this.point.z);
    }
    this.positions.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
