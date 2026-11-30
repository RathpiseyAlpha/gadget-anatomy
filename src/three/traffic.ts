import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export function trafficLine(
  curve: THREE.Curve<THREE.Vector3>,
  color: number,
  { width = 1.4, opacity = 0.75, dash = 0 } = {},
): Line2 {
  const geometry = new LineGeometry().setPositions(curve.getPoints(64).flatMap((p) => p.toArray()));
  const material = new LineMaterial({
    color, linewidth: width, opacity, transparent: true, depthWrite: false, toneMapped: false,
    dashed: dash > 0, dashSize: dash, gapSize: dash * 0.8,
  });
  const line = new Line2(geometry, material);
  if (dash) line.computeLineDistances();
  return line;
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
      color, size: 3.8, map: roundDot(), sizeAttenuation: false, alphaTest: 0.04,
      transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.positions = positions;
    this.frustumCulled = false;
    this.renderOrder = 4;
  }

  follow(curve: THREE.Curve<THREE.Vector3>, phase: number, still: boolean) {
    const count = this.positions.count;
    for (let i = 0; i < count; i++) {
      const t = still ? (i + 0.5) / count : (phase + i / count) % 1;
      curve.getPointAt(t, this.point);
      this.positions.setXYZ(i, this.point.x, this.point.y, this.point.z);
    }
    this.positions.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
