# 🌾 AlphaCrop AI

> **AI-powered crop recommendation platform for Indian agriculture**

AlphaCrop AI helps farmers answer one critical question: _Which crop should I grow this season for the best balance of yield, profit, and risk?_

It combines GPS location, live weather intelligence, soil signals, market pricing, and ML/LLM inference to deliver ranked crop recommendations — with risk alerts, profitability estimates, and actionable advisories.

---

## ✨ Features

- 📍 **Auto location detection** — GPS-based with IP fallback
- 🌦️ **Live weather + forecast** — powered by OpenWeatherMap
- 🌱 **Soil intelligence** — manual input or auto-fetch via SoilGrids
- 🤖 **AI recommendations** — Groq/Ollama LLM + scikit-learn ML pipeline
- 💰 **Profitability estimates** — market-price-aware earnings projection
- ⚠️ **Risk alerts** — forecast-driven warnings (drought, flood, pest)
- 📊 **Analytics dashboard** — seasonal trends, crop frequency, risk distribution
- 🗂️ **Recommendation history** — per-user Firestore-backed persistence
- 🔒 **Secure auth** — Firebase Authentication with protected routes

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Farmer] --> UI[Next.js Dashboard]
    UI --> API[Next.js API Routes]
    API --> AUTH[Firebase Auth]
    API --> DB[(Firestore)]
    API --> WX[Weather Service]
    API --> SOIL[Soil Service]
    API --> MARKET[Market Service]
    API --> LLM[Groq / Ollama]
    API --> ML[FastAPI ML Service]
    ML --> MODEL[(Trained Models)]
    API --> RESP[Recommendation Payload]
    RESP --> UI
```

The app runs on a **split execution model**:

| Layer                    | Technology                    | Role                              |
| ------------------------ | ----------------------------- | --------------------------------- |
| Frontend + Orchestration | Next.js 14 App Router         | UI, routing, API composition      |
| AI Inference             | Groq / Ollama                 | LLM-backed recommendation path    |
| ML Inference             | Python FastAPI + scikit-learn | Deterministic structured pipeline |
| Auth + Database          | Firebase Auth + Firestore     | Session management, persistence   |
| Styling                  | Tailwind CSS                  | Mobile-first responsive UI        |

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+
- Firebase project (Auth + Firestore enabled)
- API keys: OpenWeatherMap, Groq (or local Ollama)

### 1. Clone the repository

```bash
git clone https://github.com/JayeshJadhav28/alphacrop-ai.git
cd AlphaCrop_AI
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Configure environment variables

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_APP_NAME=AlphaCrop AI
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Firebase (client)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Firebase (admin — server only)
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=

# External APIs
NEXT_PUBLIC_OPENWEATHER_API_KEY=
OPENWEATHER_API_KEY=

# ML service
ML_SERVICE_URL=http://localhost:8000
ML_SECRET_HEADER_KEY=

# LLM
GROQ_API_KEY=
LLM_PROVIDER=groq          # or "ollama"
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=mistral
```

### 4. Set up and start the ML service

```bash
cd ml-service
pip install -r requirements.txt
python train.py                           # generates model artifacts
uvicorn main:app --reload --port 8000
```

Create `ml-service/.env`:

```env
ENV=development
PORT=8000
SECRET_HEADER_KEY=
ALLOWED_ORIGINS=http://localhost:3000
```

### 5. Start the Next.js app

```bash
cd ..
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Repository Structure

```text
AlphaCrop_AI/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── dashboard/page.tsx          # Recommendation workspace
│   ├── history/page.tsx            # Past recommendations
│   ├── analytics/page.tsx          # Aggregated insights
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── profile/page.tsx
│   └── api/
│       ├── ai-recommend/route.ts   # LLM-backed recommendation (primary)
│       ├── recommend/route.ts      # Deterministic ML pipeline
│       ├── weather/route.ts
│       ├── soil/route.ts
│       ├── market/route.ts
│       ├── location/route.ts
│       ├── history/route.ts
│       ├── analytics/route.ts
│       └── user/route.ts
├── components/
│   ├── dashboard/                  # CropRecommendationCard, RiskAlertPanel,
│   │                               # SoilHealthMeter, WeatherForecastChart, …
│   ├── ui/                         # Button, Card, Alert, Spinner, Badge
│   └── auth/AuthProvider.tsx
├── hooks/
│   ├── useLocation.ts
│   ├── useWeather.ts
│   └── useRecommendations.ts
├── lib/
│   ├── firebase/                   # Config, admin, auth helpers, Firestore CRUD
│   ├── services/                   # weatherService, soilService, marketService, mlService
│   └── utils/                      # featureBuilder.ts, riskAnalyzer.ts
├── ml-service/
│   ├── main.py                     # FastAPI entrypoint
│   ├── predict.py                  # Inference logic
│   ├── train.py                    # Training script
│   ├── data/                       # crop_recommendation.csv, market_prices.csv
│   └── models/                     # Serialized .pkl artifacts
├── tests/
├── types/
└── middleware.ts                   # Route protection
```

---

## 🔄 How It Works

### AI-backed path (primary)

```mermaid
sequenceDiagram
    participant User
    participant UI as Dashboard
    participant API as /api/ai-recommend
    participant LLM as Groq / Ollama
    participant DB as Firestore

    User->>UI: Open dashboard
    UI->>UI: Resolve location + weather
    User->>UI: Submit soil & season
    UI->>API: POST /api/ai-recommend
    API->>LLM: Prompt with farmer context
    LLM-->>API: Structured recommendation JSON
    API->>DB: Save (if authenticated)
    API-->>UI: Recommendation payload
    UI-->>User: Crop cards, risk, profit, advisories
```

### Deterministic ML path (available)

```mermaid
flowchart TD
    A[Dashboard submit] --> B[Fetch weather]
    B --> C[Fetch or default soil]
    C --> D[Build 7-feature vector]
    D --> E[POST FastAPI /predict]
    E --> F[Top crop predictions]
    F --> G[Yield + market enrichment]
    G --> H[Risk analysis]
    H --> I[Save to Firestore]
    I --> J[Render dashboard]
```

### ML feature vector

```ts
{
  N:           soil.N,
  P:           soil.P,
  K:           soil.K,
  temperature: weather.current.temperature,
  humidity:    weather.current.humidity,
  ph:          soil.ph,
  rainfall:    weather.current.rainfall + sum(forecast.rainfall)
}
```

---

## 🗄️ Firebase Data Model

| Collection                | Key                                                    | Description                  |
| ------------------------- | ------------------------------------------------------ | ---------------------------- |
| `users/{userId}`          | uid, name, phone, defaultLocation                      | Farmer profile               |
| `recommendations/{recId}` | userId, timestamp, topCrops, riskAlerts, profitability | Full recommendation snapshot |
| `weatherCache/{lat_lon}`  | —                                                      | 30-min TTL weather cache     |
| `soilCache/{lat_lon}`     | —                                                      | 24-hr TTL soil cache         |

---

## 🧪 Testing

```bash
npm test        # Run all Jest tests
npm run lint    # ESLint check
```

Coverage targets include `recommend`, `weather`, `CropCard`, `featureBuilder`, `riskAnalyzer`, and history/analytics routes.

---

## 📦 Deployment

| Component                 | Platform                  |
| ------------------------- | ------------------------- |
| Next.js web app           | Vercel                    |
| Firebase Auth + Firestore | Firebase                  |
| FastAPI ML service        | Render / Railway / Fly.io |

```mermaid
flowchart TD
    G[GitHub] --> V[Vercel — Next.js]
    G --> R[Render — FastAPI]
    V --> FB[(Firebase)]
    V --> R
```

> ⚠️ Never commit `.env` files or Firebase service account JSON. All secrets stay out of version control.

---

## 🛣️ Roadmap

- [x] MVP — auth, location, weather, soil, recommendation, history
- [ ] Yield prediction endpoint (ML regression)
- [ ] Advanced analytics and explainability
- [ ] Plant disease detection via image ML
- [ ] PWA / offline-first support
- [ ] Multilingual voice assistant
- [ ] WhatsApp alert integration
- [ ] Government scheme mapping

---

## 🔒 Security

- Firebase Admin credentials are **server-only** — never exposed to the client bundle
- All API payloads validated with **Zod** schemas
- ML service access gated by a **shared secret header**
- Firestore rules enforce **per-user data isolation**
- CORS allow-listing on the ML service

---

## 📄 License

This project is intended as a hackathon MVP and academic prototype. Before production rollout, validate agronomic assumptions and recommendation quality with domain experts and local agricultural datasets.

---

<p align="center">Built for Indian farmers 🇮🇳 · Powered by AI · Open for contribution</p>
