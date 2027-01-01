import tyrionImg from '../assets/images/photo_tyrion_rag_1797418539054.webp';
import turbofanImg from '../assets/images/photo_turbofan_rul_1797418539275.webp';
import guardianImg from '../assets/images/photo_guardian_ids_1797418539272.webp';
import barracudaImg from '../assets/images/photo_barracuda_ops_1797418539856.webp';
import thoraxlensImg from '../assets/images/photo_thoraxlens_xai_1797418539267.webp';

export interface ProjectVisualMeta {
  src: string;
  alt: string;
  accentHex: string;
  tintBg: string;
  shortMetric: string;
}

export const PROJECT_VISUALS: Record<string, ProjectVisualMeta> = {
  'tyrion-2': {
    src: tyrionImg,
    alt: 'Documentary engineering desk with dark analytical retrieval monitor, printed industrial schematic, and warm tungsten lamp',
    accentHex: '#FF8AD2',
    tintBg: '#F0FDFA',
    shortMetric: '11/11 Retrieval · 53/53 Tests',
  },
  'turbofan-rul': {
    src: turbofanImg,
    alt: 'Commercial aerospace turbofan jet engine undergoing inspection inside a dark maintenance hangar bay',
    accentHex: '#60A5FA',
    tintBg: '#EFF6FF',
    shortMetric: '11–13 Cycle RMSE · 0.89 Coverage',
  },
  'guardian-sentinel': {
    src: guardianImg,
    alt: 'Dark enterprise data center server corridor with illuminated optical fiber racks and status LEDs',
    accentHex: '#A78BFA',
    tintBg: '#F5F3FF',
    shortMetric: '78 Flow Features · 3-Model Consensus',
  },
  'barracuda-delisting': {
    src: barracudaImg,
    alt: 'Overhead midnight engineering workbench with automated verification terminal console, mechanical keyboard, and blueprint ledger',
    accentHex: '#38BDF8',
    tintBg: '#F0F9FF',
    shortMetric: 'Playwright · SQLite Automation',
  },
  thoraxlens: {
    src: thoraxlensImg,
    alt: 'Dimly lit clinical radiology diagnostic station displaying high-contrast thoracic chest radiographs on an OLED monitor',
    accentHex: '#34D399',
    tintBg: '#EEF2FF',
    shortMetric: 'DenseNet-121 · Grad-CAM XAI',
  },
};
