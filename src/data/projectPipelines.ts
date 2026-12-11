/**
 * Verified architecture pipeline stages for Tarun's 5 flagship systems.
 * Strictly grounded in profile_report.json metrics, datasets, and tools.
 */

export interface PipelineStage {
  step: string;
  label: string;
  shortTag: string;
  accent: string;
  summary: string;
  verifiedDetail: string;
  tools: string[];
}

export const PROJECT_PIPELINES: Record<string, PipelineStage[]> = {
  'tyrion-2': [
    {
      step: '01',
      label: 'Document Chunking',
      shortTag: '500–1,500 chars',
      accent: '#FF9AD5',
      summary:
        'Ingests industrial manuals and technical documents using structured 500–1,500 character chunks with deterministic deduplication.',
      verifiedDetail: 'Zero duplicate IDs across 255 indexed document records.',
      tools: ['Python', 'Document Ingestion', 'Deterministic IDs'],
    },
    {
      step: '02',
      label: 'Dual Indexing',
      shortTag: '3,072-dim Dense',
      accent: '#A98BF7',
      summary:
        'Encodes semantic meaning with 3,072-dimensional Gemini embeddings stored in Pinecone alongside a CPU-based lexical BM25 index.',
      verifiedDetail: 'Dual dense + sparse representations preserve both exact technical terms and semantic intent.',
      tools: ['Gemini Embeddings', 'Pinecone', 'BM25'],
    },
    {
      step: '03',
      label: 'Hybrid RRF Fusion',
      shortTag: 'RRF k = 60',
      accent: '#2370E8',
      summary:
        'Combines vector hits from Pinecone and keyword matches from BM25 via Reciprocal Rank Fusion (k = 60) with relevance score thresholds.',
      verifiedDetail: 'Achieved 11/11 retrieval success on the 50-question evaluation across 10 documents (35/15 split).',
      tools: ['Reciprocal Rank Fusion', 'Hybrid Retrieval', 'Inline Citations'],
    },
    {
      step: '04',
      label: 'Abstention Guardrails',
      shortTag: '4/4 Abstentions',
      accent: '#22C98A',
      summary:
        'Enforces strict grounding checks so out-of-scope or unsupported queries trigger verified abstention instead of hallucinations.',
      verifiedDetail: '4/4 correct abstentions validated alongside 53/53 passing tests and 1,000-resample bootstrap analysis.',
      tools: ['Guardrails', 'Bootstrap Validation', 'Pytest'],
    },
    {
      step: '05',
      label: 'Cloud Deployment',
      shortTag: 'FastAPI + Docker',
      accent: '#D873B3',
      summary:
        'Serves grounded answers with inline citations from a Dockerized FastAPI backend on Render connected to Supabase PostgreSQL and a Streamlit UI.',
      verifiedDetail: 'Full-stack production deployment on Streamlit Community Cloud + Render + Supabase PostgreSQL.',
      tools: ['FastAPI', 'Docker', 'Supabase PostgreSQL', 'Streamlit'],
    },
  ],
  'turbofan-rul': [
    {
      step: '01',
      label: 'NASA C-MAPSS Telemetry',
      shortTag: '709+ Engines',
      accent: '#2370E8',
      summary:
        'Ingests multivariate run-to-failure turbofan telemetry across all 4 NASA C-MAPSS sub-datasets covering 21 operational sensors.',
      verifiedDetail: 'Strict engine-level train/test splitting prevents any temporal or fleet data leakage.',
      tools: ['NASA C-MAPSS', 'Pandas', 'NumPy'],
    },
    {
      step: '02',
      label: '6-Regime Normalization',
      shortTag: 'Silhouette Validated',
      accent: '#A98BF7',
      summary:
        'Clusters operating conditions into 6 distinct flight regimes and normalizes sensor trajectories per regime to isolate true degradation.',
      verifiedDetail: 'Regime clustering validated via silhouette score before extracting degradation features.',
      tools: ['Scikit-learn', 'Clustering', 'Feature Engineering'],
    },
    {
      step: '03',
      label: 'Tabular + Deep Ensemble',
      shortTag: '11–13 Cycle RMSE',
      accent: '#FF9AD5',
      summary:
        'Benchmarks XGBoost, HistGradientBoosting, LSTM, and CNN-LSTM-Attention architectures and selects optimal ensembles per dataset.',
      verifiedDetail: '11–13 cycle RMSE across all 4 datasets and 2–5 cycle error inside the critical 30-cycle failure window.',
      tools: ['XGBoost', 'HistGradientBoosting', 'LSTM', 'CNN-LSTM-Attention'],
    },
    {
      step: '04',
      label: 'Conformal Uncertainty',
      shortTag: '0.54 → 0.89 Cov.',
      accent: '#22C98A',
      summary:
        'Wraps point predictions in conformalized quantile regression intervals plus a risk-adjusted mode that penalizes unsafe late alerts.',
      verifiedDetail: 'Lifted empirical interval coverage from 0.54 to 0.89 and cut unsafe late predictions by 35%.',
      tools: ['Conformal Quantile Regression', 'SciPy', 'Statistical Validation'],
    },
    {
      step: '05',
      label: 'Fleet Health Inference',
      shortTag: 'FastAPI + UI',
      accent: '#D873B3',
      summary:
        'Exposes real-time remaining useful life forecasts and calibrated risk bands through a FastAPI inference service and Streamlit dashboard.',
      verifiedDetail: 'End-to-end fleet monitoring workflow ready for proactive maintenance scheduling.',
      tools: ['FastAPI', 'Streamlit', 'Python'],
    },
  ],
  'guardian-sentinel': [
    {
      step: '01',
      label: 'Flow Feature Ingestion',
      shortTag: '78 Flow Features',
      accent: '#2370E8',
      summary:
        'Processes CIC-IDS2017 network traffic records across 78 flow-level features with automated multi-class attack label normalization.',
      verifiedDetail: 'Covers multi-class attack vectors including DDoS, PortScan, and Infiltration.',
      tools: ['CIC-IDS2017', 'Pandas', 'Feature Normalization'],
    },
    {
      step: '02',
      label: 'DL Attack Classifier',
      shortTag: 'Multi-Class IDS',
      accent: '#A98BF7',
      summary:
        'Runs supervised deep learning classification to detect known intrusion signatures quickly across imbalanced traffic categories.',
      verifiedDetail: 'Handles multi-class network intrusion classification with automated label alignment.',
      tools: ['Deep Learning', 'PyTorch', 'Supervised Classification'],
    },
    {
      step: '03',
      label: 'Zero-Day Consensus',
      shortTag: '3-Model Voting',
      accent: '#FF9AD5',
      summary:
        'Flags unseen novel exploits via an unsupervised consensus voting engine combining three complementary anomaly detectors.',
      verifiedDetail: '3-model consensus architecture: Deep Autoencoder + Isolation Forest + One-Class SVM.',
      tools: ['Deep Autoencoder', 'Isolation Forest', 'One-Class SVM'],
    },
    {
      step: '04',
      label: 'SHAP Explainability',
      shortTag: 'Attribution + IP Rep',
      accent: '#22C98A',
      summary:
        'Attaches per-alert SHAP feature attributions alongside IP reputation tracking so analysts can audit why traffic was flagged.',
      verifiedDetail: 'Transparent security triage combining model attribution with historical IP reputation signals.',
      tools: ['SHAP', 'IP Reputation Tracking', 'Explainable AI'],
    },
    {
      step: '05',
      label: 'Tiered Containment',
      shortTag: 'Monitor → Block',
      accent: '#D873B3',
      summary:
        'Executes automated response playbooks scaled to severity so low-confidence events are watched while high-risk threats are stopped.',
      verifiedDetail: 'Automated three-tier IPS enforcement ladder: Monitor → Temp Ban → Block.',
      tools: ['Automated Playbooks', 'IPS Enforcement', 'Network Security'],
    },
  ],
  'barracuda-delisting': [
    {
      step: '01',
      label: 'IP Reputation Check',
      shortTag: 'Listing Detection',
      accent: '#2370E8',
      summary:
        'Inspects target IP addresses against blocklist status portals to detect active reputation listings reliably.',
      verifiedDetail: 'Automates repetitive manual IP reputation verification across monitored addresses.',
      tools: ['Python', 'IP Reputation Analysis'],
    },
    {
      step: '02',
      label: 'Playwright Automation',
      shortTag: 'Headless Browser',
      accent: '#FF9AD5',
      summary:
        'Drives structured browser workflows with Playwright to navigate verification steps and submit clean delisting requests.',
      verifiedDetail: 'Modular Playwright routines built for repeatable, fault-tolerant browser execution.',
      tools: ['Playwright', 'Browser Automation', 'Python'],
    },
    {
      step: '03',
      label: 'SQLite Status Ledger',
      shortTag: 'History Tracking',
      accent: '#22C98A',
      summary:
        'Persists IP listing states, inspection timestamps, and delisting request history inside a lightweight local SQLite database.',
      verifiedDetail: 'Structured relational history makes it simple to audit past blocklist incidents and recovery.',
      tools: ['SQLite', 'SQL', 'State Logging'],
    },
    {
      step: '04',
      label: 'Delisting Workflow',
      shortTag: 'Repeatable Ops',
      accent: '#A98BF7',
      summary:
        'Coordinates verification checks, history logging, and delisting submission into a cohesive backend automation pipeline.',
      verifiedDetail: 'Cleanly structured Python modules designed for dependable IP hygiene operations.',
      tools: ['Python', 'Automation', 'Backend Engineering'],
    },
  ],
  thoraxlens: [
    {
      step: '01',
      label: 'Radiograph Prep',
      shortTag: 'Image Pipeline',
      accent: '#2370E8',
      summary:
        'Normalizes and preprocesses chest X-ray radiographs into consistent tensor dimensions ready for convolutional feature extraction.',
      verifiedDetail: 'Clean medical image preprocessing routines tailored for thoracic radiograph analysis.',
      tools: ['OpenCV', 'PyTorch', 'Image Processing'],
    },
    {
      step: '02',
      label: 'DenseNet-121 Backbone',
      shortTag: 'Transfer Learning',
      accent: '#A98BF7',
      summary:
        'Leverages transfer learning on PyTorch DenseNet-121 to extract rich multi-scale spatial features across thoracic anatomy.',
      verifiedDetail: 'Dense connectivity preserves fine-grained radiographic texture signals across layers.',
      tools: ['PyTorch', 'DenseNet-121', 'CNN'],
    },
    {
      step: '03',
      label: 'Multi-Label Head',
      shortTag: 'Pathology Scoring',
      accent: '#FF9AD5',
      summary:
        'Outputs independent multi-label probability scores across thoracic findings so co-occurring conditions can be evaluated simultaneously.',
      verifiedDetail: 'Structured CNN evaluation workflow for multi-label medical imaging classification.',
      tools: ['Multi-label Classification', 'PyTorch', 'Model Evaluation'],
    },
    {
      step: '04',
      label: 'Grad-CAM Heatmaps',
      shortTag: 'Explainable Vision',
      accent: '#22C98A',
      summary:
        'Generates spatial Grad-CAM attribution maps overlaid on chest X-rays to highlight exact regions driving model predictions.',
      verifiedDetail: 'Visual interpretability makes model focus areas immediately inspectable alongside predictions.',
      tools: ['Grad-CAM', 'Explainable AI', 'Computer Vision'],
    },
  ],
};
