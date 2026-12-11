# GENIUS HGMA (Hive Global Mind Archive)

> **"Ask Once. Get The Perfect Answer. Text + Voice."**  
> **Domain:** `geniusHgma.ai` | **Architecture:** Offline-First AI Brain Engine & Multi-Tenant Developer API

---

## 🎨 Brand & Visual Identity

GENIUS HGMA is engineered with a high-contrast, dark-mode-first interface designed for low eye strain and high signal clarity:

* **Primary Canvas:** Deep Obsidian Slate (`#0B0F19`)
* **Primary Typography:** Crisp Off-White (`#F8FAFC`)
* **Primary Accent / Action:** Electric Teal (`#00F5D4`)
* **Secondary Accent / Highlights:** Bioluminescent Ochre (`#F59E0B`)

---

## 🏗️ Core Architecture & Engineering Principles

* **Zero-Trust Security:** All sensitive API credentials and synthesis keys are strictly isolated inside Cloudflare Worker environment variables—zero exposure on the client side.
* **Event-Driven Pub-Sub Bus:** Decoupled internal messaging handles network state detection, offline queue caching, and automatic retry logic without blocking the UI thread.
* **Atomic Firestore Transactions:** All credit deductions and storage updates execute inside atomic transactions to eliminate race conditions under concurrent requests.
* **Multi-Modal Voice Engine:** Supports distinct synthesis profiles (**Adam**, **Eva**, and **Junior**) tuned for natural cadence and emotional realism.

---

## 📁 Repository File Architecture (32 Files Total)

The codebase enforces strict separation between domain knowledge, UI rendering, generation engines, and core infrastructure:

| Layer | Count | File Type | Purpose & Responsibilities |
| :--- | :---: | :---: | :--- |
| **Knowledge Base** | 23 | `.json` | Split domain knowledge branches enabling fast, localized, offline-first querying without loading a monolithic payload. |
| **User Interface** | 2 | `.html` | Primary application portal (`index.html`) and developer/admin console (`developer.html`). |
| **Styling & Theme** | 2 | `.css` | Core Obsidian/Teal/Ochre design system and responsive layout stylesheets. |
| **AI Generation** | 2 | `.py` | Backend synthesis, inference, and data-processing generation modules. |
| **Core Logic & Bus** | 3 | `.js` | Client-side router, Pub-Sub event bus, and custom authentication/session manager. |

---

## 📊 Multi-Tenant Quotas & Resource Ceilings

Resource consumption is strictly enforced at both the parent (Developer) and child (End-User) tiers:

| Tier | Storage Ceiling | Credit Allocation | Enforcement Mechanism |
| :--- | :---: | :---: | :--- |
| **Developer (Parent)** | `2 GB` | `10,000 Credits` | Hard database ceiling & Worker gateway validation |
| **End-User (Child)** | `20 MB` | `500 Credits / month` | Atomic Firestore transaction checks per request |

---

## 🚀 Initialization Status

* [x] Brand Identity & Color System Locked
* [x] 32-File Decoupled Architecture Defined
* [x] Storage & Credit Quota Ceilings Locked
* [x] GitHub Repository (`GENIUS-HGMA`) & `README.md` Initialized
* [ ] Core HTML/CSS Interface Scaffold
* [ ] Pub-Sub Event Bus & Router Implementation
* [ ] 23 JSON Domain Knowledge Branches
* [ ] Cloudflare Worker & Firestore Atomic Rules Deployment
