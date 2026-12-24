import type { CandidateResume, JobRequirements } from '../src/types.ts';

export const FICTIONAL_JOB_REQUIREMENTS: JobRequirements = {
  id: 'JOB-MLE-2026-01',
  title: 'Entry-Level Machine Learning Engineer',
  department: 'Applied Intelligence Platform',
  location: 'Hybrid — Bengaluru / Remote',
  employmentType: 'Full-Time',
  experienceLevel: '0–2 Years (including internships & applied research)',
  summary:
    'Join our Applied Intelligence team to build, evaluate, deploy, and monitor machine learning models for document intelligence, search ranking, and predictive analytics. You will collaborate with software engineers and product analysts to take prototypes into reliable production APIs.',
  responsibilities: [
    'Design, train, and evaluate supervised and NLP models using Python, scikit-learn, and PyTorch or TensorFlow.',
    'Clean, validate, and engineer features from structured and unstructured datasets using Pandas, NumPy, and SQL.',
    'Package trained models behind reproducible REST APIs (FastAPI or Flask) using Docker and Git.',
    'Track experiments, prevent data leakage, and report offline evaluation metrics clearly to stakeholders.',
    'Assist in deploying and monitoring models on cloud infrastructure (AWS, GCP, or Azure).',
  ],
  requiredSkills: [
    'Python',
    'Machine Learning Fundamentals',
    'PyTorch or TensorFlow',
    'scikit-learn',
    'Pandas & NumPy',
    'SQL',
    'Git & Software Engineering Practices',
    'Model Evaluation & Metrics',
  ],
  preferredSkills: [
    'FastAPI or Flask',
    'Docker',
    'AWS / GCP / Azure ML',
    'NLP / Transformers',
    'CI/CD & Experiment Tracking (MLflow / Weights & Biases)',
  ],
  educationRequirements: [
    "Bachelor's degree in Computer Science, Data Science, Machine Learning, Mathematics, Statistics, or closely related quantitative discipline.",
    "Coursework or equivalent demonstrated mastery in linear algebra, probability, statistics, and algorithms.",
  ],
  experienceRequirements: [
    '0–2 years of relevant ML engineering, data science, or software engineering experience.',
    'At least one internship, capstone, or end-to-end applied ML project demonstrating data preparation, modeling, and evaluation.',
  ],
  certificationPreferences: [
    'Recognized cloud or ML engineering certifications (e.g., AWS Certified Machine Learning, Google Cloud ML Engineer, TensorFlow Developer, or DeepLearning.AI Specialization).',
  ],
  scoringRubric: [
    {
      key: 'technicalSkills',
      label: 'Technical Skills Match',
      maxPoints: 35,
      description:
        'Verified coverage of Python, ML frameworks (PyTorch/TensorFlow, scikit-learn), data tooling (Pandas, NumPy, SQL), Git, and model evaluation metrics.',
    },
    {
      key: 'relevantExperience',
      label: 'Relevant Experience',
      maxPoints: 25,
      description:
        'Direct hands-on ML, data science, or production software engineering internships, roles, or assistantships with measurable outcomes.',
    },
    {
      key: 'education',
      label: 'Education & Qualifications',
      maxPoints: 15,
      description:
        'Degree relevance in CS/DS/Math/Stats, foundational coursework in linear algebra, probability, statistics, and algorithms.',
    },
    {
      key: 'projects',
      label: 'Projects & Practical Experience',
      maxPoints: 15,
      description:
        'End-to-end practical ML builds showing dataset handling, model training, rigorous evaluation, API serving, or containerization.',
    },
    {
      key: 'certifications',
      label: 'Job-Related Certifications',
      maxPoints: 10,
      description:
        'Verified, job-relevant machine learning, deep learning, or cloud platform certifications.',
    },
  ],
  isFictionalDemo: true,
};

export const FICTIONAL_CANDIDATES: CandidateResume[] = [
  {
    id: 'CAND-001',
    label: 'Candidate A',
    displayName: 'Rahul Mehta',
    targetHeadline: 'ML Engineering Graduate · Python, PyTorch & NLP Systems',
    location: 'Pune, India',
    profileSummary:
      'Strong Python and machine learning fundamentals backed by a 6-month ML engineering internship, deployed FastAPI/Docker projects, and cloud ML certification.',
    isFictionalDemo: true,
    resumeText: `RAHUL MEHTA
Candidate ID: CAND-001
Location: Pune, India | Fictional Demonstration Resume

SUMMARY
Entry-level Machine Learning Engineer with hands-on experience designing, training, and deploying NLP and tabular ML pipelines in Python, PyTorch, and scikit-learn. Passionate about reproducible experimentation and clean API delivery.

EDUCATION
B.Tech in Computer Science and Engineering — National Institute of Technology (2022–2026)
- GPA: 8.7 / 10.0
- Relevant Coursework: Machine Learning, Deep Learning, Natural Language Processing, Linear Algebra, Probability & Statistics, Database Management Systems (SQL), Data Structures & Algorithms.

TECHNICAL SKILLS
- Languages: Python (3+ years), SQL (PostgreSQL, SQLite), Bash
- ML & Data: PyTorch, scikit-learn, Pandas, NumPy, Hugging Face Transformers, MLflow, SHAP
- Engineering & Cloud: FastAPI, Docker, Git, GitHub Actions, AWS (S3, SageMaker, EC2)
- Evaluation: Precision/Recall, F1-score, ROC-AUC, cross-validation, error analysis

EXPERIENCE
Machine Learning Engineering Intern — Northstar Document Labs (Jan 2026 – Jun 2026)
- "Developed end-to-end invoice classification and entity extraction pipelines using Python, PyTorch, and Hugging Face Transformers across 48,000 labeled documents."
- "Engineered SQL feature extraction queries and Pandas validation checks that reduced missing-field preprocessing errors by 22%."
- "Evaluated candidate models using stratified k-fold cross-validation, macro F1-score, and confusion matrix error analysis, improving minority-class F1 from 0.71 to 0.84."
- "Containerized the winning inference model behind a FastAPI REST endpoint using Docker and tracked hyperparameters in MLflow."

Software Engineering Summer Intern — CivicGrid Analytics (May 2025 – Jul 2025)
- "Built automated ETL scripts in Python and PostgreSQL to clean daily sensor logs and publish summary tables for analytics dashboards."
- "Collaborated via Git pull requests with unit tests in pytest covering data schema validation."

PROJECTS
Support Ticket Triage & Routing Engine
- "Fine-tuned a DistilBERT multi-class classifier in PyTorch with scikit-learn TF-IDF baseline comparison, achieving 0.89 macro F1 on a 12,000-ticket benchmark."
- "Deployed with FastAPI, Docker, and GitHub Actions CI pipeline running automated model inference tests."

Real-Time Credit Risk Scoring API
- "Trained gradient boosted trees in scikit-learn on imbalanced tabular data using SMOTE and calibrated probability outputs via ROC-AUC and Brier score."
- "Added SHAP explainability endpoints and documented feature-drift monitoring checks."

CERTIFICATIONS
- AWS Certified Machine Learning – Specialty (Issued 2026)
- DeepLearning.AI Machine Learning Specialization (Completed 2025)`,
  },
  {
    id: 'CAND-002',
    label: 'Candidate B',
    displayName: 'Elena Rostova',
    targetHeadline: 'Backend Software Engineer · Java, Spring Boot & Microservices',
    location: 'Warsaw, Poland',
    profileSummary:
      'Experienced Java and backend software engineer with strong SQL, Docker, Git, and cloud deployment skills, but limited hands-on machine learning modeling experience.',
    isFictionalDemo: true,
    resumeText: `ELENA ROSTOVA
Candidate ID: CAND-002
Location: Warsaw, Poland | Fictional Demonstration Resume

SUMMARY
Software Engineer with 2 years of production experience building high-throughput Java microservices, REST APIs, and PostgreSQL databases. Actively transitioning toward machine learning engineering through foundational coursework.

EDUCATION
B.Sc. in Software Engineering — Warsaw Technical University (2020–2024)
- GPA: 3.6 / 4.0
- Relevant Coursework: Object-Oriented Programming, Distributed Systems, Databases & SQL, Algorithms, Introductory Statistics, Linear Algebra.

TECHNICAL SKILLS
- Languages: Java 21, SQL (PostgreSQL, MySQL), TypeScript, basic Python
- Backend & Cloud: Spring Boot, Docker, Kubernetes, Git, GitHub Actions, AWS (EC2, RDS, S3), REST APIs
- Data & ML Exposure: Basic NumPy and Pandas scripting, introductory scikit-learn regression notebook

EXPERIENCE
Software Engineer — LedgerFlow Systems (Jul 2024 – Present)
- "Architected and maintained Java Spring Boot microservices processing 1.2 million daily payment webhook events with 99.95% uptime."
- "Optimized complex PostgreSQL queries and indexing strategies, lowering p95 API latency from 420ms to 145ms."
- "Built CI/CD deployment workflows with Docker, GitHub Actions, and automated integration tests across staging and production."

Junior Backend Developer Intern — Harborline Retail Tech (Jun 2023 – Dec 2023)
- "Implemented inventory synchronization REST endpoints in Java and maintained version-controlled schema migrations using Git and Flyway."
- "Authored a basic Python script using Pandas to aggregate weekly CSV settlement exports for the finance team."

PROJECTS
Distributed Task Queue & Rate Limiter
- "Engineered a fault-tolerant job scheduler in Java and Redis with exponential backoff retries, Prometheus metrics, and Docker Compose orchestration."

House Price Exploratory Notebook
- "Completed a starter Python notebook using Pandas and scikit-learn LinearRegression to explore housing prices on a public Kaggle dataset."
- "Reported basic RMSE without cross-validation, hyperparameter tuning, or API deployment."

CERTIFICATIONS
- Oracle Certified Professional: Java SE 17 Developer (Issued 2024)
- Coursera: Machine Learning Crash Overview (Audit Certificate, 2026)`,
  },
  {
    id: 'CAND-003',
    label: 'Candidate C',
    displayName: 'Marcus Vance',
    targetHeadline: 'M.S. Data Science Researcher · Deep Learning & Statistical Theory',
    location: 'Toronto, Canada',
    profileSummary:
      'Strong theoretical and academic machine learning knowledge in deep learning and transformers, supported by Python and PyTorch research, with fewer production engineering or deployed software projects.',
    isFictionalDemo: true,
    resumeText: `MARCUS VANCE
Candidate ID: CAND-003
Location: Toronto, Canada | Fictional Demonstration Resume

SUMMARY
Master's graduate in Data Science specializing in representation learning, probabilistic modeling, and transformer architectures. Experienced in conducting controlled ML experiments and statistical evaluation in academic research environments.

EDUCATION
M.Sc. in Data Science — University of Metro Toronto (2024–2026)
- GPA: 3.92 / 4.0
- Thesis: "Low-Resource Attention Calibration for Domain-Shifted Clinical Text Classification"
- Relevant Coursework: Statistical Machine Learning, Deep Learning Theory, Bayesian Inference, Optimization, Linear Algebra, Natural Language Processing.

B.Sc. in Computer Science — Northern Lakes University (2020–2024)
- GPA: 3.7 / 4.0

TECHNICAL SKILLS
- Languages: Python, R, SQL (basic queries)
- ML & Data: PyTorch, scikit-learn, Pandas, NumPy, SciPy, Hugging Face Datasets, Matplotlib
- Research & Evaluation: Hypothesis testing, ablation studies, calibration curves, cross-validation, ROC-AUC, F1, perplexity
- Tooling: Git (basic notebooks), Jupyter, LaTeX (no production Docker, FastAPI, or cloud deployment listed)

EXPERIENCE
Graduate Research Assistant — Applied NLP Lab (Sep 2024 – May 2026)
- "Implemented custom transformer attention variants in Python and PyTorch and ran 120+ ablation experiments evaluating calibration error under domain shift."
- "Analyzed statistical significance of F1-score and Brier score improvements across five benchmark datasets using paired bootstrap testing."
- "Co-authored a workshop paper documenting data preprocessing pipelines built with Pandas and NumPy."

Teaching Assistant, Probability & Machine Learning (Jan 2025 – Dec 2025)
- "Led weekly lab recitations covering gradient descent, regularization, logistic regression, and scikit-learn evaluation pitfalls for 85 undergraduates."

PROJECTS
Calibrated Clinical Text Classifier (Research Prototype)
- "Built an offline Jupyter notebook pipeline in PyTorch and NumPy comparing temperature scaling and focal loss on imbalanced text splits."
- "Achieved strong offline AUROC (0.91), though the model remains notebook-only without REST API packaging, Docker containerization, or cloud hosting."

Synthetic Time-Series Anomaly Simulation
- "Studied autoencoder reconstruction error thresholds in Python using SciPy and Pandas for simulated sensor drift scenarios."

CERTIFICATIONS
- DeepLearning.AI Deep Learning Specialization (Completed 2025)`,
  },
  {
    id: 'CAND-004',
    label: 'Candidate D',
    displayName: 'Priya Nair',
    targetHeadline: 'Early-Career ML Builder · Python, TensorFlow, FastAPI & Docker',
    location: 'Austin, USA',
    profileSummary:
      'Strong practical technical toolkit including Python, TensorFlow, scikit-learn, SQL, FastAPI, and Docker with complete deployed portfolio projects, but very limited formal work experience.',
    isFictionalDemo: true,
    resumeText: `PRIYA NAIR
Candidate ID: CAND-004
Location: Austin, USA | Fictional Demonstration Resume

SUMMARY
Hands-on Computer Science graduate with practical full-stack ML project experience using Python, TensorFlow, scikit-learn, SQL, FastAPI, and Docker. Eager to bring strong implementation habits to a first full-time machine learning role.

EDUCATION
B.S. in Computer Science — Lone Star State University (2022–2026)
- GPA: 3.45 / 4.0
- Relevant Coursework: Machine Learning, Software Engineering, Database Systems (SQL), Linear Algebra, Probability, Web APIs.

TECHNICAL SKILLS
- Languages: Python, SQL (SQLite, PostgreSQL), JavaScript
- ML & Data: TensorFlow, Keras, scikit-learn, Pandas, NumPy, OpenCV
- Engineering: FastAPI, Flask, Docker, Git, GitHub Actions, basic GCP Cloud Run
- Evaluation: Confusion matrices, precision/recall, F1-score, train/validation/test splitting

EXPERIENCE
Data Shadowing Extern (6 Weeks) — BrightPath Logistics (Jul 2025 – Aug 2025)
- "Shadowed the analytics team for six weeks and documented existing SQL reporting queries in PostgreSQL."
- "Assisted with cleaning a small delivery-delay CSV dataset in Pandas and drafting exploratory summary charts."

Campus Peer Coding Tutor (Part-Time) — CS Learning Center (Sep 2024 – May 2026)
- "Guided first-year students on Python fundamentals, Git version control basics, and debugging assignments."

PROJECTS
Crop Disease Image Classifier & Web API
- "Trained a MobileNetV2 transfer-learning classifier in Python and TensorFlow across 18,000 plant leaf images, reaching 92.4% validation accuracy."
- "Served predictions through a FastAPI endpoint packaged inside Docker and deployed to a free-tier GCP Cloud Run sandbox."

Customer Churn Prediction Pipeline
- "Built a reproducible scikit-learn pipeline with ColumnTransformer, RandomForestClassifier, and stratified validation evaluating recall and ROC-AUC."
- "Stored training features in SQLite and queried cohort retention summaries using SQL joins and window functions."

News Headline Summarizer & Sentiment Microservice
- "Wrapped a pretrained transformer sentiment model behind a Flask API with basic unit tests, structured JSON responses, and GitHub Actions linting."

CERTIFICATIONS
- TensorFlow Developer Certificate Preparation Track (Certificate of Completion, 2026)
- Google Cloud Skills Boost: Deploying ML Models with Cloud Run (2025)`,
  },
  {
    id: 'CAND-005',
    label: 'Candidate E',
    displayName: 'Daniel Okafor',
    targetHeadline: 'Mathematics & Statistics Graduate · Quantitative Analysis & Modeling',
    location: 'London, UK',
    profileSummary:
      'Strong academic foundation in mathematics, statistics, and high GPA research work, but missing several required technical ML engineering skills such as PyTorch/TensorFlow, scikit-learn production use, Git workflows, Docker, and cloud ML.',
    isFictionalDemo: true,
    resumeText: `DANIEL OKAFOR
Candidate ID: CAND-005
Location: London, UK | Fictional Demonstration Resume

SUMMARY
High-achieving Mathematics and Statistics graduate with rigorous training in probability theory, linear algebra, and classical statistical inference. Seeking an analytical or entry-level quantitative role while beginning self-study in modern machine learning tooling.

EDUCATION
B.Sc. (Hons) in Mathematics and Statistics — Thames Valley University (2022–2026)
- First-Class Honours | GPA: 3.95 / 4.0 | Dean's List (All 4 Years)
- Relevant Coursework: Real Analysis, Linear Algebra, Probability Theory, Stochastic Processes, Generalized Linear Models, Statistical Computing in R, Econometrics.

TECHNICAL SKILLS
- Languages: R, MATLAB, Excel/VBA, introductory Python (basic loops and plotting)
- Statistics: Hypothesis testing, ANOVA, linear/logistic regression in R, time-series forecasting (ARIMA)
- Data Tools: Microsoft Excel, Tableau, SPSS (no SQL database engineering, PyTorch, TensorFlow, scikit-learn, Docker, FastAPI, or cloud platforms listed)

EXPERIENCE
Undergraduate Statistical Research Assistant — Department of Mathematics (Jun 2025 – Sep 2025)
- "Constructed generalized linear regression models in R to examine regional rainfall variability across 30 years of meteorological records."
- "Wrote diagnostic checks for multicollinearity, residual normality, and p-value adjustments for a faculty working paper."

Quantitative Tutoring Fellow — University Maths Society (Oct 2024 – May 2026)
- "Hosted weekly problem-solving sessions on calculus, linear algebra, and probability distributions for 40+ undergraduate students."

PROJECTS
Macroeconomic Inflation Forecasting Study
- "Fitted ARIMA and seasonal exponential smoothing models in R and MATLAB to quarterly consumer price index series and reported MAE and RMSE."
- "Produced a 28-page written report analyzing forecast confidence intervals and structural break assumptions."

Sports Attendance Regression Report
- "Used Excel and R to study weather and ticket pricing effects on stadium attendance across three historical seasons."

CERTIFICATIONS
- Royal Statistical Society Graduate Statistician Track (Eligible / Pending Application)
- Corporate Finance Institute: Advanced Excel Modeling (2025)`,
  },
];

export const TOOL_PROVIDER_INFO = {
  mode: 'mock_demonstration' as const,
  label: 'Demonstration Mock Tool Provider',
  description:
    'External ATS/HRIS tools are not connected in this sandbox. HireLens AI invokes real, clearly labeled server-side mock implementations of get_job_requirements(), read_resume(id), and save_score(id, score, evidence) backed by atomic JSON persistence. Swap server/tools.ts with your production ATS/MCP client to connect live systems.',
  tools: ['get_job_requirements', 'read_resume', 'save_score'] as const,
};
