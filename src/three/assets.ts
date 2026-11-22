// Free-licence 3D models drawn on the boards (SPEC decision 20). Each file is in public/models, packed as one GLB with
// its textures shrunk to 512 px; who made it and under which licence is listed here and in design/SOURCES.md. A board
// loads the files it needs before it is drawn; each file is loaded once and copied for every use.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface ModelFile {
  file: string;
  /** The model's name on its source page, its author, licence and page. */
  title: string;
  author: string;
  licence: 'CC0 1.0' | 'CC BY 4.0';
  page: string;
}

const PH = (id: string) => `https://polyhaven.com/a/${id}`;

export const MODELS = {
  'school-chair': { file: 'school-chair.glb', title: 'School Chair 01', author: 'Ethan Place', licence: 'CC0 1.0', page: PH('SchoolChair_01') },
  'office-desk': { file: 'office-desk.glb', title: 'Metal Office Desk', author: 'Ulan Cabanilla', licence: 'CC0 1.0', page: PH('metal_office_desk') },
  sofa: { file: 'sofa.glb', title: 'Sofa 01', author: 'Kirill Sannikov', licence: 'CC0 1.0', page: PH('Sofa_01') },
  'coffee-table': { file: 'coffee-table.glb', title: 'Modern Coffee Table 01', author: 'Amin', licence: 'CC0 1.0', page: PH('modern_coffee_table_01') },
  'tv-cabinet': { file: 'tv-cabinet.glb', title: 'Modern Wooden Cabinet', author: 'Patrik Pangerl', licence: 'CC0 1.0', page: PH('modern_wooden_cabinet') },
  'side-table': { file: 'side-table.glb', title: 'Side Table 01', author: 'James Ray Cock', licence: 'CC0 1.0', page: PH('side_table_01') },
  plant: { file: 'plant.glb', title: 'Potted Plant 02', author: 'Rico Cilliers', licence: 'CC0 1.0', page: PH('potted_plant_02') },
  'projector-screen': { file: 'projector-screen.glb', title: 'Projector Screen', author: 'PeterM', licence: 'CC0 1.0', page: PH('projector_screen') },
  aircon: { file: 'aircon.glb', title: 'Exterior Aircon Unit', author: 'Monsta3D', licence: 'CC0 1.0', page: PH('exterior_aircon_unit') },
  table: { file: 'table.glb', title: 'Wooden Table 02', author: 'Serhii Khromov', licence: 'CC0 1.0', page: PH('wooden_table_02') },
} satisfies Record<string, ModelFile>;
export type ModelName = keyof typeof MODELS;

const loaded = new Map<ModelName, THREE.Group>();
const pending = new Map<ModelName, Promise<void>>();
const loader = new GLTFLoader();

/** Load these models (each once). Resolves when all are ready; a file that fails is left out (its use draws nothing). */
export function loadModels(names: Iterable<ModelName>): Promise<void> {
  const jobs: Promise<void>[] = [];
  for (const n of new Set(names)) {
    if (loaded.has(n)) continue;
    let p = pending.get(n);
    if (!p) {
      p = loader.loadAsync(`models/${MODELS[n].file}`).then((g) => {
        // The files are in metres; the boards' rooms are in centimetres.
        const root = new THREE.Group(); root.add(g.scene); g.scene.scale.setScalar(100);
        root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
        loaded.set(n, root);
      }).catch(() => { console.warn(`model ${n} did not load`); });
      pending.set(n, p);
    }
    jobs.push(p);
  }
  return Promise.all(jobs).then(() => undefined);
}

/** A copy of a loaded model standing on the ground (y = 0), centred on x and z, in centimetres. */
export function model(name: ModelName): THREE.Group {
  const src = loaded.get(name), g = new THREE.Group();
  if (!src) return g;
  const c = src.clone(true);
  const box = new THREE.Box3().setFromObject(c), mid = box.getCenter(new THREE.Vector3());
  c.position.set(-mid.x, -box.min.y, -mid.z);
  g.add(c);
  return g;
}

export const isLoaded = (name: ModelName) => loaded.has(name);
