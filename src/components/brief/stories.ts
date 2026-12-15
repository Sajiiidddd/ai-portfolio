import { F1_LIVE, GH, INSTALL } from '@/components/ship/data';

/** The paper I presented at ICT4SD 2026. */
export const PAPER = 'https://drive.google.com/file/d/1w342xDIS8TA1plpcMys6CfAS76Y7Wj38/view?usp=sharing';

/** The long version of each project: how it started, what I made, how it works, what came of it, and the evidence. Every fact here is also on the projects page. */
export interface Story { id: string; name: string; when: string; kind: string; parts: [string, string][]; stats?: [string, string][]; video?: string; poster?: string; stack: string[]; links: [string, string][]; code?: string }

export const STORIES: Story[] = [
  {
    id: 'zenius', name: 'Zenius', when: '2026', kind: 'AppZen · in production',
    parts: [
      ['Where it started', 'AppZen’s customers are finance teams all over the world, and their questions come to Global Support. The answers were in the documentation, spread across many pages.'],
      ['What I built', 'Zenius, a support chatbot. I took it from an empty repo to production on Kubernetes during my internship.'],
      ['How it works', 'Three kinds of search look for the answer at once: one finds pages with a similar meaning, one finds the exact words, and one follows the links between pages. Pages found by more than one search move to the front, and Claude writes the answer from the best of them.'],
      ['What came out', 'Every answer cites the pages it came from. Making it do that cut made-up answers by almost half.'],
    ],
    stats: [['Fewer made-up answers', 'almost half'], ['Kinds of search', '3']],
    stack: ['GraphRAG', 'FAISS', 'Claude on Bedrock', 'Kubernetes'],
    links: [],
  },
  {
    id: 'samiksha', name: 'SAMIKSHA', when: '2025', kind: 'Tata Motors · patented',
    parts: [
      ['Where it started', 'Every vehicle at Tata Motors has a bill of materials: a spreadsheet of 60,000 to 70,000 parts. Finding what differs between two variants took engineers hours, sometimes days.'],
      ['What I built', 'SAMIKSHA, a tool that compares two of these lists and shows every part that differs. It is patented (CIP 20251027 TML 15884).'],
      ['How it works', 'A tree-traversal pipeline cuts about 10¹⁵ raw comparisons down to two or three lakh per pair. It is connected to SAP and runs on Azure behind FastAPI.'],
      ['What came out', 'A comparison now takes one to two minutes, with every difference found across more than 20 vehicle configurations. Five departments use it, and it is projected to save 10,40,000 hours of work a year. Three more tools I built are in use by the engineering change and finance teams.'],
    ],
    stats: [['Time per comparison', '1–2 min'], ['Departments using it', '5'], ['Configurations checked', '20+']],
    stack: ['NLP', 'Python', 'FastAPI', 'SAP', 'Azure'],
    links: [],
  },
  {
    id: 'zendesk', name: 'Zendesk MCP Server', when: '2026', kind: 'Open source',
    parts: [
      ['Where it started', 'I wanted Claude to work inside Zendesk: read tickets, update them, run macros. There was no official connector.'],
      ['What I built', 'An open-source MCP server with 60+ tools across tickets, users, macros, triggers, SLAs and the Help Center, plus a 17-tool sibling server for documentation teams. It is MIT licensed and installs with one command.'],
      ['How it works', 'One pooled HTTP client serves every request. When Zendesk says slow down, it waits as long as it is told and retries up to five times, and it pauses on its own every 100 or so calls so several agents can share one rate limit. Long lists are fetched eight pages at a time.'],
      ['What came out', 'Every tool returns structured results with a count of what it found and how many calls it made. A tool call never crashes; it reports what went wrong instead.'],
    ],
    stats: [['Tools', '60+'], ['Docs server tools', '17']],
    stack: ['Python', 'MCP', 'httpx', 'asyncio', 'Zendesk API'],
    links: [['See the code', `${GH}zendesk-mcp`], ['Docs server', `${GH}zendesk-mcp-docs`]],
    code: INSTALL,
  },
  {
    id: 'f1', name: 'F1 Strategy OS', when: '2026', kind: 'Machine learning · live',
    parts: [
      ['Where it started', 'A race changes every lap: tyres wear, it rains, the safety car comes out. I wanted to see who will finish where, while the race is still going.'],
      ['What I built', 'A prediction engine and a live dashboard. Pick a race and a lap, add rain or a hotter track if you like, and it predicts every driver’s finishing position.'],
      ['How it works', 'A small Transformer, trained on five years of race telemetry from FastF1 and tuned with Optuna, answers in under 45 ms on a CPU. The dashboard asks it through the Gradio API, and Gemini writes a debrief that accounts for chaos like safety cars.'],
      ['What came out', 'It calls the podium right about 92% of the time, and shows how far each prediction was from what really happened.'],
    ],
    stats: [['Podiums called right', '~92%'], ['Slowest prediction', '45 ms'], ['Seasons of data', '5']],
    poster: '/images/f1_png.png',
    stack: ['PyTorch', 'Transformer', 'FastF1', 'Optuna', 'Next.js', 'Gemini'],
    links: [['Open the live dashboard', F1_LIVE], ['See the code', `${GH}F1-Prediction`], ['The model', 'https://huggingface.co/spaces/Susjid/F1-Neural-Strategist-API']],
  },
  {
    id: 'picasso', name: 'Picasso', when: '2025', kind: 'Generative art',
    parts: [
      ['Where it started', 'Feelings are hard to put into words. I wanted something that could take them as they come, written, spoken or on a face, and give them back as a picture.'],
      ['What I built', 'Picasso reads the emotion, measures how pleasant, intense and in control it is, paints it with Stable Diffusion XL, and writes a short reading of the painting.'],
      ['How it works', 'A BERT model fine-tuned on GoEmotions, with Sentence-BERT, picks out several emotions at once. It learned from GoEmotions, EmpatheticDialogues and DailyDialog, and scores feelings with the NRC-VAD lexicon. Those scores become the prompt for the painting.'],
      ['What came out', 'A different painting for every feeling, with words to go with it. The painter in this film acts out four of them.'],
    ],
    video: '/videos/Picasso.mp4', poster: '/images/image2.jpg',
    stack: ['BERT', 'Sentence-BERT', 'NRC-VAD', 'Stable Diffusion XL', 'PyTorch'],
    links: [['See the code', `${GH}emotion-to-art`]],
  },
  {
    id: 'fashion', name: 'Fashion Visual Search', when: '2025', kind: 'Computer vision',
    parts: [
      ['Where it started', 'You see a shirt you like and have no idea what it is called. Words are a poor way to search for clothes.'],
      ['What I built', 'A search that starts from a photo. Upload a picture of a garment, or paste a link to one, and it lists the products that look most like it.'],
      ['How it works', 'A neural network turns each garment into a list of numbers that describes how it looks. PCA shrinks that list, and FAISS finds the closest ones in the whole catalogue, fast enough to feel instant.'],
      ['What came out', 'A ranked list of similar products with their pictures and details, in real time, built to keep working as the catalogue grows.'],
    ],
    video: '/videos/fashion_visual.mp4', poster: '/images/fashion_visual_upscaled.jpg',
    stack: ['CNN features', 'PCA', 'FAISS', 'Python'],
    links: [['See the code', `${GH}fashion-visual-search`]],
  },
  {
    id: 'lipnet', name: 'LipNet', when: '2024', kind: 'Deep learning',
    parts: [
      ['Where it started', 'People read lips when they cannot hear. I wanted to know if a network could do it from silent video alone, whole sentences at a time.'],
      ['What I built', 'A rebuild of the LipNet paper, with my own improvements, trained on the GRID corpus.'],
      ['How it works', 'It watches 100 by 50 pixel crops of the mouth. 3D convolutions read how the lips move over time, two-way GRUs follow the sentence, and CTC turns that into words. It also trained on flipped clips, clips with frames dropped, and single words cut out of sentences.'],
      ['What came out', 'It read 90% of sentences right across 1,001 clips. Saliency maps show where it looked, and confusion matrices show which mouth shapes it mixes up.'],
    ],
    stats: [['Sentences read right', '90%'], ['Clips tested', '1,001']],
    video: '/videos/lipnet.mp4', poster: '/images/lipnet_upscaled.jpg',
    stack: ['TensorFlow', 'OpenCV', 'Conv3D', 'Bi-GRU', 'CTC'],
    links: [['GitHub', GH]],
  },
  {
    id: 'stocks', name: 'Stock Forecasting', when: '2024', kind: 'Time series',
    parts: [
      ['Where it started', 'Classic forecasting says a price settles back towards its average. Machine learning says it can see more than that. I wanted to know which one is right about Indian stocks.'],
      ['What I built', 'A head-to-head test: ARIMA against XGBoost, on the same major Indian stocks over the same dates.'],
      ['How it works', 'Historical prices and volumes come from Yahoo Finance. ARIMA is tuned the classic way, by reading its ACF and PACF charts. XGBoost gets the recent past as features: lagged prices and rolling averages. Dask handles the data.'],
      ['What came out', 'RMSE, MAE and MAPE for every stock, and a forecast chart for each. XGBoost beat ARIMA.'],
    ],
    video: '/videos/stock_market.mp4', poster: '/images/stock_market.jpg',
    stack: ['ARIMA', 'XGBoost', 'statsmodels', 'Dask', 'yfinance'],
    links: [['See the code', `${GH}-Stock-Analysis-using-ARIMA-and-XGBOOST`]],
  },
  {
    id: 'sentiment', name: 'Sentiment Analysis', when: '2024', kind: 'NLP pipeline',
    parts: [
      ['Where it started', 'Judging the tone of an article, and how hard it is to read, works by hand for a few articles and not for hundreds. I wanted a list of links to come back as numbers.'],
      ['What I built', 'A pipeline that takes an Excel file of article links, reads every article, and writes back a report. Word lists can be swapped in to change how it scores.'],
      ['How it works', 'BeautifulSoup pulls the text out of each page. With stopwords filtered out, NLTK and TextBlob score how positive or negative it is and how subjective. The Fog Index and the share of complex words measure how hard it is to read.'],
      ['What came out', 'An Excel report with polarity, subjectivity, word counts, the Fog Index and the share of complex words for every article.'],
    ],
    video: '/videos/sent_analysis.mp4', poster: '/images/sentimental_analysis.jpg',
    stack: ['Python', 'BeautifulSoup', 'NLTK', 'TextBlob', 'openpyxl'],
    links: [['See the code', `${GH}Sentimental-Analysis`]],
  },
  {
    id: 'medlink', name: 'MedLink', when: '2024', kind: 'Smart India Hackathon',
    parts: [
      ['Where it started', 'In many hospitals, records live in separate places: the front desk, the doctor’s room, each department. Finding one takes too long, and copying it causes mistakes.'],
      ['What I built', 'MedLink, a hospital management system for the Smart India Hackathon. Patients, doctors and departments work in one secure system, and each person sees only what their role allows.'],
      ['How it works', 'PHP 8 and MySQL, in modules. Appointments, patient history and department analytics live in one place, and DOMPDF writes medical reports as PDFs automatically.'],
      ['What came out', 'Finding a record became 40% faster, data errors dropped 30%, and spotting trends got 25% better.'],
    ],
    stats: [['Faster record lookups', '40%'], ['Fewer data errors', '30%'], ['Better trend analysis', '25%']],
    video: '/videos/hms.mp4', poster: '/images/hms.png',
    stack: ['PHP 8', 'MySQL', 'DOMPDF'],
    links: [['GitHub', GH]],
  },
  {
    id: 'invaders', name: 'Space Invaders', when: '2023', kind: 'Where it began',
    parts: [
      ['Where it started', 'Before any of the above, I wanted to make a game that I could actually play.'],
      ['What I built', 'Space Invaders, in Python with Pygame. The first thing I ever built.'],
      ['How it works', 'One main loop. The player, the enemies and the lasers are each their own class; it reads the keyboard, draws every frame, and checks what hit what.'],
      ['What came out', 'Exploding ships, flashing lasers, a rising score and the odd game over. It is why I kept building. The game in this film is a tribute to it.'],
    ],
    video: '/videos/space_invaders.mp4', poster: '/images/space_invaders.jpg',
    stack: ['Python', 'Pygame'],
    links: [['GitHub', GH]],
  },
  {
    id: 'research', name: 'MCP Deep Researcher', when: '2026', kind: 'Research paper · ICT4SD 2026',
    parts: [
      ['Where it started', 'Research means reading a lot of papers. A chatbot will answer questions about them, but it makes things up and can’t say where an answer came from.'],
      ['What I built', 'MCP Deep Researcher, my final-year project: a research assistant that finds the papers, reasons over what it found, and says where each answer came from.'],
      ['How it works', 'It uses retrieval-augmented generation with an adaptive similarity threshold: how strict it is about relevance depends on the question, so a vague question doesn’t bring in noise and a precise one still gets enough. Retrieval, storage, indexing and inference are separate parts, each one swappable and tested on its own.'],
      ['What came out', 'It won my university’s Best Final-Year Project award. I presented the paper at ICT4SD 2026, and it is accepted for Springer’s LNNS series. The software is registered with the Copyright Office, India.'],
    ],
    stats: [['Oral presentation', 'ICT4SD 2026'], ['Accepted for', 'Springer LNNS'], ['Award', 'Best Final-Year Project']],
    stack: ['MCP', 'RAG'],
    links: [['Read the paper', PAPER], ['The copyright certificate', 'https://drive.google.com/file/d/14X3GgGR-M2S9L_bZa6pvInhv9OtNQsUc/view?usp=drive_link']],
  },
];

/** Everything I work with, grouped as on the toolkit page, and the certificates that back it up. */
export const TOOLKIT: [string, string[]][] = [
  ['Retrieval and RAG', ['GraphRAG', 'Hybrid RAG', 'Reciprocal Rank Fusion', 'FAISS', 'BM25', 'NetworkX', 'Sentence-BERT', 'Titan v2 Embeddings', 'Vector Search']],
  ['LLMs and generative AI', ['Claude (Anthropic)', 'OpenAI API', 'AWS Bedrock', 'MCP', 'Prompt Engineering', 'Prompt Caching', 'SSE / Streaming']],
  ['Machine learning', ['PyTorch', 'TensorFlow', 'Keras', 'HuggingFace', 'Transformers', 'CNN', 'RNN', 'Reinforcement Learning (basics)', 'Scikit-learn', 'XGBoost', 'OpenCV', 'NLTK', 'DeBERTa', 'RoBERTa', 'ARIMA', 'NumPy', 'Pandas', 'Matplotlib', 'Optuna']],
  ['Backend and APIs', ['FastAPI', 'Flask', 'Django', 'Node.js', 'Express.js', 'Socket.IO', 'Zendesk REST + ZAF', 'Slack API', 'JWT SSO', 'Jira', 'Postman']],
  ['Frontend', ['React', 'Next.js', 'Tailwind CSS', 'HTML5', 'CSS', 'Gradio', 'Mermaid.js']],
  ['Data and databases', ['PostgreSQL', 'pg_cron', 'MySQL', 'MongoDB', 'HDFS', 'ETL']],
  ['Cloud, DevOps and security', ['Docker', 'Docker Compose', 'AWS ECR', 'Kubernetes (EKS)', 'Argo CD', 'kubectl', 'Azure AI', 'Google Cloud', 'Git / CI-CD', 'Linux', 'Row-Level Security', 'helmet (CSP/HSTS)', 'HMAC', 'DOMPurify', 'CORS allowlist', 'SHA-256 integrity']],
  ['Languages', ['Python', 'TypeScript', 'JavaScript', 'SQL', 'Java', 'C++', 'C', 'R']],
];
export const LEARNING = ['RAGAS', 'Langfuse', 'pgvector', 'LangGraph', 'Reranker (Cross-Encoder)', 'Terraform', 'Helm'];
/** The words in "What I work with" that go by another name in the toolkit. */
export const ALIAS: Record<string, string[]> = { Postgres: ['PostgreSQL'], 'Claude on Bedrock': ['Claude (Anthropic)', 'AWS Bedrock'], Kubernetes: ['Kubernetes (EKS)'], Azure: ['Azure AI'], Transformer: ['Transformers'], 'Zendesk API': ['Zendesk REST + ZAF'], 'CNN features': ['CNN'], Conv3D: ['CNN'], 'Bi-GRU': ['RNN'] };
const names = (x: string) => ALIAS[x] ?? [x];
/** The projects that used a tool, whichever name it goes by. */
export const usedIn = (tool: string) => { const want = names(tool); return STORIES.filter((s) => s.stack.some((x) => x === tool || names(x).some((n) => want.includes(n)))); };
const drive = (id: string) => `https://drive.google.com/thumbnail?id=${id}&sz=w800`;
/** [title, who gave it, year, picture, where to check it] */
export const CERTS: [string, string, string, string, string][] = [
  ['Best Project Award', 'Ajeenkya D Y Patil University', '2026', drive('1mtZQvOqRTL7e9Am7pJgK0fT6ZWBwbA9N'), 'https://drive.google.com/file/d/1mtZQvOqRTL7e9Am7pJgK0fT6ZWBwbA9N/view?usp=sharing'],
  ['AI ML Deployment in ECM', 'Tata Motors (internship)', '2026', drive('1YVi1W5QjhipCZYsePPAFIJOKVV_bsKIl'), 'https://drive.google.com/file/d/1YVi1W5QjhipCZYsePPAFIJOKVV_bsKIl/view?usp=drive_link'],
  ['MCP Deep Researcher, copyright', 'Copyright Office, India', '2025', drive('14X3GgGR-M2S9L_bZa6pvInhv9OtNQsUc'), 'https://drive.google.com/file/d/14X3GgGR-M2S9L_bZa6pvInhv9OtNQsUc/view?usp=drive_link'],
  ['Deep Learning and Reinforcement Learning', 'Coursera · IBM', '2025', drive('1jXUjGPs8zccSDMZCDIfoqkFNkjcHAslr'), 'https://www.coursera.org/account/accomplishments/verify/N506B67VIV83'],
  ['Supervised Machine Learning: Regression', 'Coursera · IBM', '2025', drive('1T6JtJicErsP9QZc6kmV3W-d17GH2ytOQ'), 'https://www.coursera.org/account/accomplishments/verify/HGZHDMDX4OGF'],
  ['Exploratory Data Analysis for Machine Learning', 'Coursera · IBM', '2025', drive('1CHUIftpuFs1jHoqlFxoG060WEi9GVbL4'), 'https://www.coursera.org/account/accomplishments/verify/KOBB1HMRI7Q9'],
  ['Google Cloud Computing Foundations', 'Google Cloud · Credly', '2025', drive('128f-4Os-5VabSjMlxjTZ5RawDqvo02vT'), 'https://www.credly.com/badges/a332adad-f3eb-4b8a-90ce-c137c6484548/public_url'],
  ['J.P. Morgan Software Engineering', 'Forage virtual experience', '2024', '/images/Forage%20Certificate.jpg', 'https://forage-uploads-prod.s3.amazonaws.com/completion-certificates/J.P.%20Morgan/R5iK7HMxJGBgaSbvk_J.P.%20Morgan_ohdxxYhFy7YFhFY9n_1716726541894_completion_certificate.pdf'],
  ['Google Cloud Skills Boost', 'Google Cloud · Skills Boost', '2024 to now', '/images/gcsb1.png', 'https://www.credly.com/users/sajid-tamboli/badges/credly'],
  ['C++ For C Programmers, Part A', 'Coursera · UC Santa Cruz', '2023', drive('1uTaS3Vse1hN69_Na3kKOKRktamy872PV'), 'https://www.coursera.org/account/accomplishments/verify/5TZTB3DGD9RC'],
  ['C++ Basics: Selection and Iteration', 'Coursera · Codio', '2023', drive('1G6LviNmqM_UIMQLuT9A1FAE3HdLQckpR'), 'https://www.coursera.org/account/accomplishments/verify/6ZHJS4ZLUHUW'],
  ['C for Everyone, Part 2: Structured Programming', 'Coursera · UC Santa Cruz', '2023', drive('1N8zljaDYwyesAFYqMbwq8PLRX7BjO_Ix'), 'https://www.coursera.org/account/accomplishments/verify/FH42HNHEG9XG'],
  ['C for Everyone, Part 1: Programming Fundamentals', 'Coursera · UC Santa Cruz', '2023', drive('1ADIdV_SUI4N5IWrfEwFDYnH1xVG5YplJ'), 'https://www.coursera.org/account/accomplishments/verify/NQ86N86RSF6N'],
];
