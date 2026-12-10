import tyrionImg from '../assets/images/project_tyrion_rag_1796836143322.jpg';
import turbofanImg from '../assets/images/project_turbofan_rul_1796836143443.jpg';
import guardianImg from '../assets/images/project_guardian_ids_1796836143606.jpg';
import barracudaImg from '../assets/images/project_barracuda_agent_1796836143838.jpg';
import thoraxlensImg from '../assets/images/project_thoraxlens_xai_1796836144168.jpg';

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
    alt: 'Isometric illustration of hybrid RAG document layers and luminous vector retrieval nodes',
    accentHex: '#0D9488',
    tintBg: '#F0FDFA',
    shortMetric: '11/11 Retrieval · 53/53 Tests',
  },
  'turbofan-rul': {
    src: turbofanImg,
    alt: 'Scientific cutaway illustration of an aerospace turbofan engine with predictive telemetry streams',
    accentHex: '#2563EB',
    tintBg: '#EFF6FF',
    shortMetric: '11–13 Cycle RMSE · 0.89 Coverage',
  },
  'guardian-sentinel': {
    src: guardianImg,
    alt: 'Minimalist 3D visualization of an AI network defense shield filtering data packet streams',
    accentHex: '#7C3AED',
    tintBg: '#F5F3FF',
    shortMetric: '78 Flow Features · 3-Model Consensus',
  },
  'barracuda-delisting': {
    src: barracudaImg,
    alt: 'Isometric illustration of automated cloud server nodes and IP reputation routing pathways',
    accentHex: '#0284C7',
    tintBg: '#F0F9FF',
    shortMetric: 'Playwright · SQLite Automation',
  },
  thoraxlens: {
    src: thoraxlensImg,
    alt: 'Explainable medical AI thoracic wireframe with soft violet and teal Grad-CAM attribution contours',
    accentHex: '#6366F1',
    tintBg: '#EEF2FF',
    shortMetric: 'DenseNet-121 · Grad-CAM XAI',
  },
};
