# Dukaan Saathi (दुकान साथी)

> **Voice-First Smart Kirana Store Management Application**  
> *Empowering local Indian retailers with conversational voice transactions, digital credit ledgers (Udhaar Khata), inventory tracking, and 100% private offline-first persistence.*

[![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Dexie.js](https://img.shields.io/badge/Dexie_IndexedDB-4.4-18BFFF)](https://dexie.com/)
[![Docker](https://img.shields.io/badge/Docker-Node_22_Alpine-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-81_Passing-success)](#automated-testing-suite)
[![Oxlint](https://img.shields.io/badge/Lint-0_Errors_0_Warnings-success)](https://oxc.rs/)
[![Zero Backend](https://img.shields.io/badge/Architecture-100%25_Client--Side-brightgreen)](#zero-backend--privacy-architecture)

---

## Overview

Local kirana (grocery) shopkeepers in India operate in high-velocity retail environments. Typing item names, quantities, and prices on a keyboard or touchscreen slows down service and creates long customer queues.

**Dukaan Saathi** bridges this gap by enabling shopkeepers to **speak naturally** in their own language—Hindi, Hinglish, Indian English, or Marathi. The application understands conversational kirana phrasing, extracts structured business parameters, validates financial consistency, and saves records into a high-performance local database with zero cloud delay.

### Key Highlights
- **100% Local-First & Zero Backend**: Operates entirely in the browser using IndexedDB. No external database, paid NLP services, cloud subscriptions, or API secrets are needed.
- **Multilingual Voice Understanding**: Accurately classifies 12 distinct business intents across Hindi, Hinglish, English, and Marathi.
- **Double-Confirmation Safety**: Displays a clear preview card for explicit user approval before mutating financial balances, preventing accidental entries.
- **Dual-Database Isolation**: Strict separation between real shop data (`liveDb`) and presentation sample records (`demoDb`). Demo operations never corrupt live records.

---

## System Architecture

```mermaid
graph TD
    subgraph "Input Layer"
        Mic["Microphone (Web Speech API)"] --> VoiceModal[VoiceInteractionModal]
        Keyboard["Manual Keyboard Fallback"] --> VoiceModal
    end

    subgraph "Command Intelligence Layer"
        VoiceModal --> Parser[commandParser.js]
        Parser --> Extractor[entityExtractor.js]
        Parser --> Validator[commandValidator.js]
        Validator --> Preview[CommandConfirmation.jsx]
    end

    subgraph "Execution & Safety Layer"
        Preview -- "Explicit Confirm" --> ShopCtx[ShopContext]
        Preview -- "Cancel / Abort" --> SafeCancel["Zero Database Side-Effects"]
        ShopCtx --> BizLogic[businessLogic.js]
        ShopCtx --> DBRepo["src/db/repositories/"]
    end

    subgraph "Isolated Storage Layer (IndexedDB via Dexie)"
        DBRepo --> ActiveRouter{Active Mode?}
        ActiveRouter -- "Live Mode" --> LiveDB[("DukaanSaathiDB (liveDb)")]
        ActiveRouter -- "Demo Mode" --> DemoDB[("DukaanSaathiDB_Demo (demoDb)")]
        LiveDB --> ReactiveUI["Reactive UI & Dashboard (Auto-Refreshed)"]
        DemoDB --> ReactiveUI
        ReactiveUI --> AudioAck["Spoken Audio Feedback (useSpeechSynthesis)"]
    end
```

---

## Core Features

### 1. Conversational Voice Engine
- **Web Speech API**: Uses browser-native speech recognition without sending audio to third-party paid APIs.
- **Languages Supported**:
  - Hindi (`hi-IN`) — Default
  - Indian English (`en-IN`)
  - Marathi (`mr-IN`)
  - Hinglish (phonetic Hindi mixed with English keywords)
- **Audio Feedback**: Synthesizes natural spoken confirmations and clarification questions back to the shopkeeper.
- **Manual Editing & Fallback**: Real-time transcript editing and full text-input fallback for noisy shop environments or unsupported browsers.

### 2. Natural Language Command Intelligence (12 Intents)
The pure JavaScript parser recognizes and extracts transactions across 12 distinct intents:
1. `SALE_RECORD`: e.g., *"Aaj 500 rupaye ki sale hui"* / *"Record cash sale of 450"*.
2. `EXPENSE_RECORD`: e.g., *"Bijli ka bill 500 kharcha hua"*.
3. `UDHAAR_ADD`: e.g., *"Ramesh ne 200 rupaye udhaar liye"*.
4. `UDHAAR_REPAYMENT`: e.g., *"Suresh ne 300 rupaye wapas kiye"*.
5. `INVENTORY_ADD`: e.g., *"Chawal ke 10 packet aaye hain"*.
6. `INVENTORY_REMOVE`: e.g., *"2 packet doodh kharab ho gaya"*.
7. `SALES_QUERY`: e.g., *"Aaj kitni sale hui?"* / *"What is today's total sales?"*.
8. `PROFIT_QUERY`: e.g., *"Aaj kitna nafa hua?"* / *"What is today's estimated margin?"*.
9. `EXPENSE_QUERY`: e.g., *"Aaj kitna kharcha hua?"*.
10. `UDHAAR_QUERY`: e.g., *"Kiska udhaar baaki hai?"*.
11. `INVENTORY_QUERY`: e.g., *"Sugar stock mein hai kya?"*.
12. `UNKNOWN`: Safely prompts the user when phrasing is ambiguous or non-business.

### 3. POS Billing & Udhaar Khata (Credit Ledger)
- **Flexible Settlement**: Supports Cash, UPI, and Udhaar (credit) payments.
- **Accurate Retail Accounting**:
  - Udhaar sales increment total store sales while leaving cash/UPI drawer collections unchanged.
  - Credit repayments reduce customer debt and increment cash collections, **never** inflating sales revenue.
- **Overpayment Guard**: Blocks repayments that exceed a customer's outstanding balance.

### 4. Inventory Tracking & Protection
- Categorized kirana catalog with Indian units (kg, packet, bori, litre).
- Minimum stock alerts for critical essentials.
- **Negative Stock Prevention**: Strictly rejects deductions exceeding available on-hand stock.

### 5. Live Dashboard & Metrics
- Today's Sales (broken down into Cash & UPI collections).
- Today's Expenses.
- Estimated Net Operating Result ($$\text{Sales} - \text{Expenses}$$).
- Total Outstanding Udhaar and active customer accounts.
- Live recent transactions stream with timestamped audit records.

---

## Zero-Backend & Privacy Architecture

Dukaan Saathi guarantees complete commercial privacy for retailers:
- **No Remote Servers**: Financial numbers and customer ledger names never leave the retailer's machine.
- **Offline Capable**: Works without active internet after initial page load.
- **IndexedDB via Dexie.js**: ACID-compliant, persistent client-side storage that survives browser refreshes and device restarts.

---

## Dual-Database Isolation (Demo vs Live)

To allow safe presentations and demonstrations without polluting real business records:

| Capability | Live Mode (`liveDb`) | Demo Mode (`demoDb`) |
|---|---|---|
| **Database Name** | `DukaanSaathiDB` | `DukaanSaathiDB_Demo` |
| **Initial State** | ₹0 sales, ₹0 expenses, 0 customer debt, 0 stock | Realistic sample sales, expenses, customers, and stock |
| **Isolation** | Completely protected from demo mutations | Mutates only inside the demo sandbox |
| **Switching** | Click **"Load Demo Data"** to present | Click **"Real Shop"** to instantly return to live records |
| **Reset Behavior** | Real records are **NEVER** wiped | Click **"Reset Demo"** to wipe demoDb; liveDb stays 100% intact |

---

## Financial Scenarios (A through H) Verification

The application is thoroughly verified against standard kirana retail scenarios:

```
[Fresh Store] Starts at ₹0 Sales, ₹0 Expenses, ₹0 Udhaar, ₹0 Collections
    │
    ├─► Scenario A: Cash Sale ₹500
    │     Total Sales = ₹500 | Cash Collections = ₹500 | UPI = ₹0
    │
    ├─► Scenario B: UPI Sale ₹300
    │     Total Sales = ₹800 | Cash Collections = ₹500 | UPI Collections = ₹300
    │
    ├─► Scenario C: Udhaar Sale ₹200 for Ramesh
    │     Total Sales = ₹1,000 | Ramesh Debt = ₹200 | Collections Unchanged (Cash ₹500, UPI ₹300)
    │
    ├─► Scenario D: Udhaar Repayment ₹100 from Ramesh
    │     Total Sales = ₹1,000 (No Double Count) | Ramesh Debt = ₹100 | Cash Collections = ₹600
    │
    ├─► Scenario E: Store Expense ₹150 (Electricity)
    │     Total Expenses = ₹150 | Estimated Net Result = ₹850 (₹1,000 - ₹150)
    │
    ├─► Scenario F: Stock Movement & Protection
    │     Add 10 kg rice, remove 2 kg -> 8 kg. Attempting to remove 10 kg -> REJECTED (Insufficient Stock)
    │
    ├─► Scenario G: Cancellation Before Confirmation
    │     Voice parsed -> User clicks Cancel -> ZERO database mutations occur
    │
    └─► Scenario H: Persistence Across Reconnect
          Close connection & reopen -> All records, balances, and customers persist intact
```

---

## Quickstart & Local Setup

### Prerequisites
- **Node.js**: v22.x or later recommended
- **npm**: v10.x or later
- **Docker & Docker Compose**: (Optional, for containerized workflows)

### 1. Standard Node.js Setup

```bash
# Clone the repository
git clone https://github.com/<username>/dukaan-saathi.git
cd dukaan-saathi

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in Google Chrome or Microsoft Edge.

### 2. Docker Setup

Run the containerized environment with hot-reloading on Node 22 Alpine:

```bash
# Start container
docker compose up --build

# Run in detached mode
docker compose up -d --build

# View logs
docker compose logs -f app

# Stop container
docker compose down
```

---

## Production Deployment

### Static Hosting on Vercel
The repository includes a ready-to-deploy [`vercel.json`](./vercel.json) configured with SPA rewrites:

```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

#### Deploy in One Click:
1. Push the code to a GitHub repository.
2. Import the project into [Vercel](https://vercel.com/).
3. Framework Preset: **Vite**.
4. Build Command: `npm run build`.
5. Output Directory: `dist`.
6. Environment Variables: **None required** (100% client-side application).

---

## Automated Testing Suite

Dukaan Saathi includes **81 automated test cases** across 5 suites:

```bash
# Run all automated tests
npm test

# Run linter
npm run lint

# Production build verification
npm run build
```

### Test Suite Breakdown
| Test Suite | File | Count | Scope |
|---|---|:---:|---|
| **Database Isolation** | `databaseIsolation.test.js` | 7 | Multi-database isolation, live preservation, demo clearing |
| **Financial Scenarios** | `financialScenarios.test.js` | 12 | Scenarios A through H, repayment caps, stock limits |
| **Business Logic Engine** | `businessLogic.test.js` | 12 | Collections math, net operating result, entity uniqueness |
| **Command Intelligence** | `commandIntelligence.test.js` | 44 | Multilingual intent parsing, verbal numbers, Indic postpositions |
| **Voice Engine Services** | `voiceEngine.test.js` | 9 | Speech recognition, synthesis voices, permission denial handling |

---

## Browser Support & Voice Realities

| Browser | Speech Recognition (Mic Input) | Speech Synthesis (Spoken Output) | IndexedDB Storage | Fallback Available |
|---|:---:|:---:|:---:|:---:|
| **Google Chrome** (Desktop & Android) | Full Native Support | Full Native Support | Full Native Support | N/A |
| **Microsoft Edge** | Full Native Support | Full Native Support | Full Native Support | N/A |
| **Brave** | Supported (Shields off for Mic) | Supported | Supported | Full Manual Text Input |
| **Safari** (macOS & iOS) | Limited | Supported | Full Native Support | Full Manual Text Input |
| **Mozilla Firefox** | Disabled by default in browser | Supported | Full Native Support | Full Manual Text Input |

> [!NOTE]
> Microphone access requires a secure origin (`https://` in production or `http://localhost` during development). If speech recognition is unsupported or permissions are denied, Dukaan Saathi displays an intuitive keyboard input and editable transcript textarea.

---

## Project Structure

```
dukaan-saathi/
├── .dockerignore
├── .env.example
├── .gitignore
├── .oxlintrc.json
├── Dockerfile
├── docker-compose.yml
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── common/        # MetricCard, MicButton, Modal, StatCard
│   │   ├── layout/        # AppLayout, DesktopHeader, MobileNav
│   │   └── voice/         # VoiceInteractionModal, CommandConfirmation
│   ├── context/           # ShopContext, useShop
│   ├── data/              # Initial Kirana catalog templates
│   ├── db/
│   │   ├── database.js    # Dexie instance, liveDb & demoDb management
│   │   ├── schema.js      # IndexedDB schemas & indexes
│   │   └── repositories/  # Atomic transaction repositories (sales, udhaar, inventory)
│   ├── hooks/             # useSpeechRecognition, useSpeechSynthesis, useCommandProcessor
│   ├── pages/             # HomePage, SalesPage, UdhaarPage, InventoryPage, HistoryPage
│   └── services/          # businessLogic.js, commandParser.js, entityExtractor.js, speechService.js
└── tests/                 # 81 automated tests (Node test runner + fake-indexeddb)
```

---

## License

Distributed under the **MIT License**. See `LICENSE` for more information.
