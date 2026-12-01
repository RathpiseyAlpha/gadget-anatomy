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

// Both board cameras are orthographic. A route tangent in camera space gives the
// marker its screen direction even after orbiting or switching to the flat view.
const packetVertex = `
  attribute vec3 travel;
  uniform float diameter;
  varying vec2 heading;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = diameter;
    heading = (modelViewMatrix * vec4(travel, 0.0)).xy;
  }
`;

const packetFragment = `
  uniform vec3 tint;
  varying vec2 heading;
  float segmentDistance(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    return length(p - a - ab * clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0));
  }
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
    float radius = length(p);
    float aa = fwidth(radius);
    float alpha = 1.0 - smoothstep(0.92 - aa, 0.92 + aa, radius);
    if (alpha <= 0.0) discard;
    vec3 ink = vec3(0.012, 0.022, 0.032) + 0.055 * tint;
    float white = smoothstep(0.77 - aa, 0.77 + aa, radius);
    if (length(heading) > 0.001) {
      vec2 axis = normalize(heading);
      vec2 q = vec2(dot(p, axis), abs(dot(p, vec2(-axis.y, axis.x))));
      float shaft = segmentDistance(q, vec2(-0.48, 0.0), vec2(0.40, 0.0));
      float head = segmentDistance(q, vec2(0.08, 0.34), vec2(0.43, 0.0));
      white = max(white, 1.0 - smoothstep(0.105 - aa, 0.105 + aa, min(shaft, head)));
    }
    gl_FragColor = vec4(mix(ink, vec3(1.0), white), alpha);
    #include <colorspace_fragment>
  }
`;

export class PacketMarkers extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  private readonly point = new THREE.Vector3();
  private readonly before = new THREE.Vector3();
  private readonly travel = new THREE.Vector3();

  constructor(count: number, color: number) {
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'travel']) {
      geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    }
    super(geometry, new THREE.ShaderMaterial({
      uniforms: { diameter: { value: 20 }, tint: { value: new THREE.Color(color) } },
      vertexShader: packetVertex, fragmentShader: packetFragment,
      transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
    }));
    this.frustumCulled = false;
    this.renderOrder = 4;
  }

  override onBeforeRender(renderer: THREE.WebGLRenderer) {
    this.material.uniforms.diameter!.value = 20 * renderer.getPixelRatio();
  }

  follow(curve: THREE.Curve<THREE.Vector3>, phase: number, still: boolean, pixelsPerUnit: number, reverse = false) {
    const positions = this.geometry.getAttribute('position');
    const headings = this.geometry.getAttribute('travel');
    const count = THREE.MathUtils.clamp(Math.floor(curve.getLength() * pixelsPerUnit / 55), 1, positions.count);
    this.geometry.setDrawRange(0, count);
    for (let i = 0; i < count; i++) {
      const progress = still ? (i + 0.5) / count : (phase + i / count) % 1;
      const t = reverse ? 1 - progress : progress;
      curve.getPointAt(t, this.point);
      // Sample across a short stretch so the arrow turns smoothly at cable bends and radio crests.
      curve.getPointAt(Math.max(0, t - 0.025), this.before);
      curve.getPointAt(Math.min(1, t + 0.025), this.travel).sub(this.before).normalize();
      if (reverse) this.travel.negate();
      positions.setXYZ(i, this.point.x, this.point.y, this.point.z);
      headings.setXYZ(i, this.travel.x, this.travel.y, this.travel.z);
    }
    positions.needsUpdate = true;
    headings.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
