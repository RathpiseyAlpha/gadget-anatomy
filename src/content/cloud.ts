// Realistic 3D Cloud Computing interactive labs (SPEC decisions 23 & 24 — zero analogies):
//   1. Cloud Service Models (On-Premises, IaaS, PaaS, SaaS) — office + 7-layer data centre hall
//   2. Cloud Deployment & Failure Lab (Private, Public, Hybrid + live fibre ONT & broken laptop tests)

export type CloudLabId = 'services' | 'deployment';

export type ServiceModelId = 'onprem' | 'iaas' | 'paas' | 'saas';

export interface StackLayer {
  id: string;
  name: string;
  short: string;
  what: string;
  example: string;
}

export interface ServiceModel {
  id: ServiceModelId;
  num: number;
  name: string;
  full: string;
  audience: string;
  /** Number of top layers managed by you (0..7). */
  youCount: number;
  controlPct: number;
  summary: string;
  responsibility: string;
  examples: string;
  flowLabel: string;
}

/** Seven infrastructure layers from top (index 0) to bottom (index 6). */
export const STACK_LAYERS: StackLayer[] = [
  {
    id: 'app',
    name: 'Applications & Data',
    short: 'App & Data',
    what: 'Your software, web pages, photos, documents, and customer records.',
    example: 'Online shop site, school portal, or photo library.',
  },
  {
    id: 'runtime',
    name: 'Runtime & Tools',
    short: 'Runtime',
    what: 'The language environment and libraries your program needs to run.',
    example: 'Python, Node.js, Java, or web server software.',
  },
  {
    id: 'os',
    name: 'Operating System',
    short: 'OS',
    what: 'Core system software handling security updates, files, and accounts.',
    example: 'Linux Server or Windows Server.',
  },
  {
    id: 'virt',
    name: 'Virtualisation',
    short: 'Virtualisation',
    what: 'Hypervisor software that splits one physical server into several virtual machines.',
    example: 'KVM, VMware ESXi, or cloud hypervisors.',
  },
  {
    id: 'servers',
    name: 'Physical Servers',
    short: 'Servers',
    what: 'Real compute blades packed with CPUs, RAM sticks, fans, and power supplies.',
    example: 'Rack-mounted server blades inside a cooled server room.',
  },
  {
    id: 'storage',
    name: 'Storage Arrays',
    short: 'Storage',
    what: 'Cabinets of redundant enterprise SSDs and hard drives keeping files safe.',
    example: 'Mirrored drive bays that survive a failed disk.',
  },
  {
    id: 'network',
    name: 'Networking & Fibre',
    short: 'Networking',
    what: 'Switches, firewalls, routers, and high-speed optical fibre cables.',
    example: 'Data centre switches and redundant Internet lines.',
  },
];

export const SERVICE_MODELS: ServiceModel[] = [
  {
    id: 'onprem',
    num: 1,
    name: 'On-Premises',
    full: 'On-Premises (Self-Hosted)',
    audience: 'Your own IT team',
    youCount: 7,
    controlPct: 100,
    summary: 'You buy, power, cool, repair, and update every hardware and software layer in your own server room.',
    responsibility: 'You handle all 7 layers: building power, cables, servers, OS updates, and apps.',
    examples: 'A school server room, local clinic servers, or a company closet.',
    flowLabel: 'Full local control',
  },
  {
    id: 'iaas',
    num: 2,
    name: 'IaaS',
    full: 'Infrastructure as a Service',
    audience: 'IT administrators',
    youCount: 3,
    controlPct: 43,
    summary: 'You rent virtual servers and storage over the Internet while the provider runs the physical building and machines.',
    responsibility: 'Provider runs networking, storage, servers, and hypervisor; you run OS, runtime, and apps.',
    examples: 'AWS EC2, Google Compute Engine, Microsoft Azure Virtual Machines.',
    flowLabel: 'VM & OS management',
  },
  {
    id: 'paas',
    num: 3,
    name: 'PaaS',
    full: 'Platform as a Service',
    audience: 'Software developers',
    youCount: 1,
    controlPct: 14,
    summary: 'The provider runs the servers, operating system, and runtime automatically; developers deploy only their code and data.',
    responsibility: 'Provider handles 6 layers including OS security patches; you supply only your app and data.',
    examples: 'Google App Engine, Render, Heroku, Azure App Service.',
    flowLabel: 'App code deployment',
  },
  {
    id: 'saas',
    num: 4,
    name: 'SaaS',
    full: 'Software as a Service',
    audience: 'Everyday users',
    youCount: 0,
    controlPct: 0,
    summary: 'Finished software running completely in the provider’s data centre; you open a browser or mobile app and sign in.',
    responsibility: 'Provider handles all 7 layers behind the scenes; you simply use the finished app.',
    examples: 'Gmail, Google Docs, Google Drive, YouTube, Microsoft 365.',
    flowLabel: 'Ready web app (HTTPS)',
  },
];

export type DeploymentModeId = 'private' | 'public' | 'hybrid';

export interface DeploymentMode {
  id: DeploymentModeId;
  num: number;
  name: string;
  caseStudy: string;
  summary: string;
  pros: string;
  cons: string;
  usePrivate: boolean;
  usePublic: boolean;
}

export const DEPLOYMENT_MODES: DeploymentMode[] = [
  {
    id: 'private',
    num: 1,
    name: 'Private Cloud',
    caseStudy: 'Hospital patient records',
    summary: 'Dedicated server racks owned and operated exclusively for one organisation inside its own locked room.',
    pros: 'Full privacy and control; local office work keeps running if the public Internet drops.',
    cons: 'High cost to buy, cool, upgrade, and repair hardware yourself.',
    usePrivate: true,
    usePublic: false,
  },
  {
    id: 'public',
    num: 2,
    name: 'Public Cloud',
    caseStudy: 'Email, Docs & Drive',
    summary: 'Shared data centre servers run by a cloud provider over the Internet, reachable from your laptop or phone.',
    pros: 'Pay only for what you use; a broken laptop never destroys saved cloud files.',
    cons: 'Requires an active Internet link; physical hardware is shared with other customers.',
    usePrivate: false,
    usePublic: true,
  },
  {
    id: 'hybrid',
    num: 3,
    name: 'Hybrid Cloud',
    caseStudy: 'Local retail shop',
    summary: 'Keeps private customer records on a locked local server while hosting the public online catalogue in the cloud.',
    pros: 'Sensitive files stay inside the building while public web pages reach customers anywhere.',
    cons: 'More network links and security rules to maintain between office and cloud.',
    usePrivate: true,
    usePublic: true,
  },
];

export function deploymentStatus(mode: DeploymentMode, netCut: boolean, lapBroken: boolean): { text: string; warn: boolean } {
  if (netCut && lapBroken) {
    if (mode.id === 'private') {
      return {
        warn: true,
        text: 'BOTH FAULTS: The broken laptop cannot open local files, though the locked server rack itself is still intact.',
      };
    }
    return {
      warn: true,
      text: 'BOTH FAULTS: Laptop is broken and fibre is unplugged — cloud copies stay safe in the data centre until service returns.',
    };
  }
  if (netCut && mode.usePublic) {
    return {
      warn: true,
      text: mode.id === 'hybrid'
        ? 'FIBRE UNPLUGGED: Public online catalogue is offline, while private checkout records still run on the office LAN.'
        : 'FIBRE UNPLUGGED: Public cloud files are unreachable offline because cloud access depends on the Internet link.',
    };
  }
  if (netCut && mode.id === 'private') {
    return {
      warn: false,
      text: 'FIBRE UNPLUGGED: Local private servers keep running inside the office because they do not need the public Internet.',
    };
  }
  if (lapBroken && mode.usePublic) {
    return {
      warn: false,
      text: 'LAPTOP BROKEN: Unsaved local work stops, yet the smartphone on the desk opens the synced cloud files intact.',
    };
  }
  if (lapBroken && mode.id === 'private') {
    return {
      warn: true,
      text: 'LAPTOP BROKEN: Unsaved files on the laptop are lost unless already saved onto the private office server.',
    };
  }
  if (mode.id === 'private') {
    return {
      warn: false,
      text: 'NORMAL: Private server closet active — only staff inside the building reach patient records over local Ethernet.',
    };
  }
  if (mode.id === 'public') {
    return {
      warn: false,
      text: 'NORMAL: Office laptop and smartphone both sync live over optical fibre to the public cloud data centre.',
    };
  }
  return {
    warn: false,
    text: 'NORMAL: Private billing records stay in the locked office server closet while the public catalogue syncs to the cloud.',
  };
}
