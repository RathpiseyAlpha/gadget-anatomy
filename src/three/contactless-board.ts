import * as THREE from 'three';
import { type ContactCase, contactDevices, exampleGap } from '../content/contactless.ts';
import { block, buildContactDevice, panel, print } from './contactless.ts';
import { LabRoomBase, type PacketStream } from './lab-room.ts';
import { radioWaveCurve } from './traffic.ts';
import { REDUCE } from './stage.ts';

const finish = (color: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, metalness, roughness: .56 });
const graphite = finish(0x27343b), rubber = finish(0x171d22), ivory = finish(0xeae8db);
const steel = finish(0xa1abb1,.62), wood = finish(0xa9754d), kraft = finish(0xb68556);
const screen = finish(0x193d44), blue = finish(0x245986);

function doorVeneer() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#98683f'; ctx.fillRect(0,0,256,256);
  for (let x=-6; x<262; x+=1.7) {
    ctx.beginPath();
    for (let y=0; y<=256; y+=4) {
      const grain = x + 2.8*Math.sin(y/57+x/13) + Math.sin(y/19+x/24);
      if (y===0) ctx.moveTo(grain,y); else ctx.lineTo(grain,y);
    }
    ctx.strokeStyle = 'rgba(54,29,17,' + (.075+.075*(1+Math.sin(x*4.23))) + ')';
    ctx.lineWidth = .7; ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: .69 });
}

function at(object: THREE.Object3D, x: number, y: number, z: number) {
  object.position.set(x,y,z); return object;
}

// Each instrument faces up in its own millimetre coordinates. The bench mounts it vertically.
function readerModel(c: ContactCase) {
  if (c.id === 'door') return buildContactDevice('smart-lock').object;
  const g = new THREE.Group();
  if (c.id === 'museum') {
    g.add(at(panel(71.5,146.7,7.25,8,steel),0,-4.025,0),at(panel(71,146,.4,8,blue),0,-.2,0));
    g.add(at(panel(29,29,2,5,graphite),-18,1,-49));
    for (const [x,z] of [[-24,-55],[-12,-43]]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(5.1,5.3,1.3,28),rubber);
      g.add(at(lens,x!,2.5,z!));
    }
    g.add(print('NFC',23,7,'#dae6eb',.02,0,-22));
  } else {
    const large = c.device === 'uhf-inlay', transit = c.id === 'transit';
    const w = large ? 250 : transit ? 125 : 76, d = large ? 250 : transit ? 180 : 119;
    const h = large ? 35 : transit ? 46 : 17;
    g.add(at(panel(w,d,h-2,large ? 14 : 6,graphite),0,-h/2-1,0));
    g.add(at(panel(w-3,d-3,2,large ? 12 : 5,large ? ivory : transit ? blue : rubber),0,-1,0));
    if (transit) {
      g.add(at(panel(93,45,1,4,screen),0,.5,-49));
    }
    g.add(print(large ? 'RAIN RFID' : transit ? 'TAP PASS' : 'PROX',w*.63,w*.13,large ? '#445758' : '#f2f5ea',.03,0,transit ? 32 : 0));
    if (large) for (const x of [-1,1]) for (const z of [-1,1]) {
      g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(3,3,1.2,16),steel),x*(w/2-13),.6,z*(d/2-13)));
    }
  }
  return g;
}

export class ContactlessBoard extends LabRoomBase {
  private readonly sample = new THREE.Group();
  private readonly statusLight = new THREE.MeshStandardMaterial({ color: 0x7d8783, emissive: 0x15221e });
  private readonly sampleAnchor = new THREE.Vector3();
  private readonly knobParts: THREE.Object3D[] = [];
  private readonly doorHinge = new THREE.Group();
  private readonly doorBolt = block(17,9,10,steel);
  private readonly reader: THREE.Object3D;
  private readonly readerAnchor = new THREE.Vector3();
  private readonly fareScreens: THREE.Object3D[] = [];
  private step = 0;
  private resultProgress = 0;
  private replyStart: number | undefined;
  private readonly outward: PacketStream;
  private readonly inward: PacketStream;
  private readonly height: number;

  constructor(host: HTMLElement, private readonly example: ContactCase, private readonly onReply: () => void) {
    super(host, example.reader + ' exchanging a radio signal with ' + example.carrier);
    const wide = example.device === 'uhf-inlay';
    this.viewAzimuth = wide ? Math.PI / 4 : Math.PI * .39;
    this.height = example.id === 'warehouse' ? 130 : wide ? 165 : example.id === 'door' ? 76 : 100;
    const restGap = exampleGap(example,0);
    const rig = new THREE.Group();
    rig.scale.setScalar(.1); // Convert the shared teardown meshes from mm to the lab's centimetres.
    this.scene.add(rig);
    const door = example.id === 'door';
    const reader = readerModel(example);
    this.reader = reader;
    reader.rotation.x = Math.PI/2;
    reader.position.set(0,this.height,door ? -44 : 0);
    rig.add(reader);
    if (door) {
      const leaf = new THREE.Group();
      this.doorHinge.position.set(-58.5,0,-65);
      leaf.position.set(58.5,0,65);
      rig.add(this.doorHinge); this.doorHinge.add(leaf);
      leaf.add(reader,block(117,146,40,doorVeneer(),0,76,-65));
      this.doorBolt.position.set(58,this.height,-65);
      leaf.add(this.doorBolt);
      rig.add(block(10,149,33,graphite,65,76,-65));
      const trim = new THREE.Mesh(new THREE.CylinderGeometry(25,26,3,64),steel);
      trim.rotation.x = Math.PI/2;
      leaf.add(at(trim,0,this.height,-44));
      for (const x of [-20,20]) {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(1.8,2,.7,16),graphite);
        screw.rotation.x=Math.PI/2;
        leaf.add(at(screw,x,this.height,-42.2));
      }
      for (const part of reader.children) {
        if (['smart-lock-shell','smart-lock-cap','smart-lock-cam'].includes(part.userData.id)) this.knobParts.push(part);
      }
    } else if (example.id !== 'museum') {
      rig.add(block(wide ? 27 : 12,this.height,wide ? 27 : 12,steel,0,this.height/2,wide ? -46 : -49));
      rig.add(block(wide ? 135 : 67,4,wide ? 90 : 55,graphite,0,2,wide ? -46 : -49));
    }
    if (example.id === 'transit') {
      for (const words of ['TAP PASS','READING','3 TRIPS','2 TRIPS LEFT']) {
        const line = print(words,85,14,'#e8fad4',1.04,0,-49);
        reader.add(line); this.fareScreens.push(line);
      }
    }
    if (example.id === 'museum') {
      reader.rotation.order = 'YXZ';
      const front = new THREE.Group();
      front.rotation.z = Math.PI;
      front.position.y = -7.65;
      front.add(at(panel(67,141,.3,7,screen),0,.16,0),
        print('EXHIBIT 12',52,8,'#ffcf83',.35,0,-42),
        print('Bronze bell',56,9,'#ffffff',.35,0,-20),
        print('Museum guide',50,6,'#b5e3cc',.35,0,40));
      const bell = new THREE.Mesh(new THREE.LatheGeometry([
        new THREE.Vector2(3,13),new THREE.Vector2(9,10),new THREE.Vector2(12,-3),new THREE.Vector2(17,-9)
      ],32),wood);
      // A small relief on the exhibit page, lying flush with the phone screen.
      bell.scale.z = .025; bell.rotation.x = -Math.PI/2;
      front.add(at(bell,0,.8,9)); reader.add(front);
    }
    if (example.id === 'race') {
      rig.add(block(5,.6,185,ivory,0,.2,example.gap),print('5 km',50,16,'#283941',.7,28,example.gap-76));
    }

    const sample = buildContactDevice(example.device).object;
    const mount = new THREE.Group();
    mount.rotation.x = Math.PI/2;
    mount.add(sample);
    if (wide) {
      this.sample.rotation.y = Math.PI*.38;
      if (example.id === 'warehouse') {
        mount.add(block(190,118,260,kraft,0,-59,0),block(22,.5,260,wood,-69,.2,0));
        mount.add(block(22,118,.6,wood,-69,-59,-130), block(.6,118,.65,graphite,-69,-59,-130.1));
      } else {
        mount.add(at(panel(180,126,.5,3,ivory),0,-.25,0),print('208',99,55,'#263b66',.01,0,38));
        mount.add(print('CHECKPOINT',89,10,'#263b66',.01,0,-34));
        for (const x of [-82,82]) for (const z of [-55,55]) {
          const eyelet = new THREE.Mesh(new THREE.RingGeometry(1.7,3,20),steel);
          eyelet.rotation.x=-Math.PI/2; mount.add(at(eyelet,x,.1,z));
        }
      }
    } else if (example.id === 'museum') {
      mount.add(at(panel(87,70,3,3,ivory),0,-1.55,0),print('AUDIO GUIDE',54,7,'#374447',-.04,0,23));
    }
    this.sample.add(mount); rig.add(this.sample);
    const sampleX = door ? -22 : 0;
    this.sample.position.set(sampleX,this.height,restGap);

    const led = new THREE.Mesh(new THREE.CylinderGeometry(door ? 1.6 : wide ? 5 : 2.4,door ? 1.6 : wide ? 5 : 2.4,1,24),this.statusLight);
    reader.add(at(led,door ? 9 : 0,door ? 44.3 : 1,door ? 4 : wide ? 76 : 25));

    const length = wide ? 500 : 100;
    const ruler = new THREE.Group(), rulerX = wide ? 147 : 68;
    ruler.add(block(12,1.5,length,ivory,0,0,length/2));
    for (let i = 0; i <= 20; i++) {
      const major = i % 5 === 0;
      ruler.add(block(major ? 8 : 4,.2,wide ? 1.4 : .5,graphite,major ? 1 : 3,.85,i*length/20));
    }
    ruler.position.set(rulerX,3,0); rig.add(ruler);
    const maxZ = restGap + (wide ? 90 : 24);
    rig.add(block(wide ? 380 : 205,5,maxZ+(wide ? 110 : 90),finish(0xb2a58d),0,-2.6,(maxZ-(wide ? 110 : 90))/2));
    this.readerAnchor.set(0,(reader.position.y+(door?20:wide?95:48))/10,reader.position.z/10);
    this.addLabel(example.reader,this.readerAnchor,'#398caa');
    this.sampleAnchor.set(sampleX/10,(this.height+(wide?18:12))/10,restGap/10);
    this.addLabel(example.carrier,this.sampleAnchor,'#c27f32');
    rig.updateMatrixWorld(true);
    this.setInspectionTargets([
      { id:'reader', label:example.reader, object:reader, size:door ? 'Reader knob Ø32 × 44 mm' : example.id === 'attendance' ? '119 × 76 × 17 mm' : 'Representative reader housing' },
      { id:'sample', label:example.carrier, object:sample, size:contactDevices.find(d=>d.id===example.device)!.size.text },
    ], 'Reader and credential at the same scale');
    const start = new THREE.Vector3(0,reader.position.y/10,0);
    const end = new THREE.Vector3(sampleX/10,this.height/10,example.gap/10);
    const mid = start.clone().lerp(end,.5); mid.y += wide ? 5 : 2;
    const wave = radioWaveCurve(new THREE.QuadraticBezierCurve3(start,mid,end));
    this.outward = this.addStream(wave,1.5,0x2989c1,0xb4f6ff,2,.42);
    const reply = new THREE.CurvePath<THREE.Vector3>();
    const points = wave.getPoints(100).reverse();
    for (let i=1;i<points.length;i++) reply.add(new THREE.LineCurve3(points[i-1]!,points[i]!));
    this.inward = this.addStream(reply,1.5,0x2989c1,0xb4f6ff,1,0);
    for (const stream of [this.outward,this.inward]) {
      stream.packets.wirelessFraction = 1;
      stream.lineMat.depthTest = false;
      stream.group.renderOrder = 3;
      if (example.id === 'museum') stream.group.position.z = (restGap-example.gap)/10;
    }
    this.setStep(0);
    this.finishSetup(new THREE.Box3().setFromObject(rig));
  }

  setStep(step: number) {
    if (this.built) this.refreshInspectionTargets();
    this.step = step;
    const gap = exampleGap(this.example,step);
    const museum = this.example.id === 'museum';
    this.sample.position.z = museum ? exampleGap(this.example,0) : gap;
    if (museum) this.reader.position.z = this.sample.position.z-gap;
    this.outward.group.visible = this.outward.active = step === 1;
    this.inward.group.visible = this.inward.active = step === 2;
    this.inward.phase = 0;
    this.outward.phase = 0;
    this.replyStart = step === 2 && !REDUCE ? performance.now() : undefined;
    this.updateReader();
    this.resultProgress = step === 3 && REDUCE ? 1 : 0;
    this.placeHardware();
    this.host.dataset.exchange = String(step);
    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
  }

  private updateReader() {
    const phase = this.replyStart !== undefined ? 1 : this.step;
    const accepted = phase === 3 || (this.example.id === 'door' && phase === 2);
    this.statusLight.color.setHex(accepted ? 0x50dca0 : phase ? 0xefc96d : 0x87928d);
    this.statusLight.emissive.setHex(accepted ? 0x23964b : phase ? 0x6e4a08 : 0x15221e);
    this.fareScreens.forEach((face,i) => { face.visible = i === phase; });
  }

  protected override updateCustom(dt: number) {
    if (this.replyStart !== undefined) {
      const progress = Math.min(1,(performance.now()-this.replyStart)/820);
      this.inward.phase = Math.min(.995,progress);
      if (progress === 1) {
        this.replyStart = undefined;
        this.inward.active = false;
        this.updateReader();
        this.onReply();
      }
      return true;
    }
    if (this.step !== 3 || this.resultProgress >= 1) return false;
    this.resultProgress = Math.min(1,this.resultProgress + dt*1.35);
    this.placeHardware();
    this.dirty = true;
    return true;
  }

  private placeHardware() {
    const t = this.resultProgress, id = this.example.id;
    const eased = THREE.MathUtils.smoothstep(t,0,1);
    if (id === 'door') {
      const turn = THREE.MathUtils.smoothstep(t,0,.42);
      this.doorBolt.position.x = 58 - 16*turn;
      for (const part of this.knobParts) part.rotation.y = turn*Math.PI/3;
      const angle = THREE.MathUtils.smoothstep(t,.4,1)*Math.PI*.34;
      this.doorHinge.rotation.y = angle;
      this.readerAnchor.x = (-58.5 + 58.5*Math.cos(angle) + 21*Math.sin(angle))/10;
      this.readerAnchor.z = (-65 - 58.5*Math.sin(angle) + 21*Math.cos(angle))/10;
      this.sample.position.z = exampleGap(this.example,this.step) + 48*eased;
    } else if (id === 'museum') {
      this.reader.position.z = this.sample.position.z - exampleGap(this.example,this.step) - 70*eased;
      this.reader.rotation.y = Math.PI*eased;
      this.readerAnchor.z = this.reader.position.z/10;
    } else if (id === 'race' || id === 'warehouse') {
      this.sample.position.x = this.step === 0 ? -64 : 85*eased;
    } else if (id === 'transit') {
      this.sample.position.z = exampleGap(this.example,this.step)+65*eased;
    }
    this.sampleAnchor.x = this.sample.position.x/10;
    this.sampleAnchor.z = this.sample.position.z/10;
  }

  override dispose() {
    super.dispose();
    this.renderer.forceContextLoss();
  }
}

export class ContactScaleBoard extends LabRoomBase {
  constructor(host: HTMLElement) {
    super(host, 'Five contactless devices together on a millimetre measuring mat');
    const rig = new THREE.Group();
    rig.scale.setScalar(.1);
    this.scene.add(rig);
    rig.add(block(290,3,180,finish(0xb6aa91),0,-1.5,0));
    const slots = [[-93,-48],[6,-48],[-113,30],[-37,30],[103,5]] as const;
    const targets = contactDevices.map((d,i) => {
      const object = buildContactDevice(d.id).object;
      const [x,z] = slots[i]!;
      if (d.id === 'smart-lock') object.rotation.x = Math.PI/2;
      const bottom = new THREE.Box3().setFromObject(object).min.y;
      object.position.set(x,.1-bottom,z);
      rig.add(object);
      this.addLabel(d.name,new THREE.Vector3(x/10,(.1-bottom)/10,z/10));
      return { id:d.id, label:d.name, object, size:d.size.text };
    });
    for (let mm=0; mm<=100; mm+=2) {
      const major = mm%10===0;
      rig.add(block(.5,.12,major ? 6 : 3,graphite,mm-110,.12,major ? 79 : 80.5));
    }
    rig.add(print('0',5,4,'#202c2b',.12,-110,72),print('100 mm',24,4,'#202c2b',.12,-11,72));
    rig.updateMatrixWorld(true);
    this.setInspectionTargets(targets,'Shared millimetre scale · Select an object to zoom');
    this.finishSetup(new THREE.Box3().setFromObject(rig));
  }

  override dispose() {
    super.dispose();
    this.renderer.forceContextLoss();
  }
}
