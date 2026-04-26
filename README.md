# Blockchain-Based Voting System

A secure, transparent, decentralized voting platform using Solidity smart contracts on Sepolia Testnet, Node.js backend, React frontend, and MongoDB Atlas.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Blockchain | Solidity · Hardhat · Sepolia Testnet · ethers.js |
| Wallet | MetaMask |
| Backend | Node.js · Express · MongoDB Atlas · DeepFace (face recognition) |
| Frontend | React (Vite) · Tailwind CSS · Axios |
| Auth | JWT · OTP (email) · Face Recognition |
| Hosting | Vercel (frontend) · Render (backend) |

---

## Project Structure

```
blockchain-voting/
├── backend/          # Node.js + Express API
├── frontend/         # React (Vite) app
├── blockchain/       # Hardhat smart contracts
└── README.md
```

---

## Quick Start

### 1. Prerequisites
- Node.js >= 18
- Python 3.8+ (for DeepFace)
- MongoDB Atlas account
- MetaMask browser extension
- Infura or Alchemy account (Sepolia RPC)

### 2. Environment Setup

**Backend** — create `backend/.env`:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FRONTEND_URL=http://localhost:5173
FACE_SERVICE_URL=http://localhost:8000
```

**Blockchain** — create `blockchain/.env`:
```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
PRIVATE_KEY=your_metamask_private_key_without_0x
ETHERSCAN_API_KEY=optional_for_verification
```

**Frontend** — create `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_CONTRACT_ADDRESS=deployed_contract_address
```

### 3. Install Dependencies
```bash
# Backend
cd backend && npm install

# Frontend
cd frontend && npm install

# Blockchain
cd blockchain && npm install
```

### 4. Deploy Smart Contract
```bash
cd blockchain
npx hardhat compile
npx hardhat run scripts/deploy.js --network sepolia
# Copy the deployed contract address into frontend/.env
```

### 5. Run Backend
```bash
cd backend
npm run dev
```

### 6. Run Frontend
```bash
cd frontend
npm run dev
```

### 7. Initialize Admin (First Time Only)
- Visit `http://localhost:5173/setup-admin`
- Fill in admin name, email, password, upload photo
- This route is disabled after first admin is created

---

## Workflow

1. **Admin** logs in → OTP → face verify → connects MetaMask
2. **Admin** creates states, constituencies, voters
3. **Admin** creates election, adds parties & candidates, starts election
4. **Voter** logs in → OTP → face verify → connects MetaMask
5. **Voter** selects candidate → MetaMask popup → on-chain vote
6. Election ends (auto or manual) → results computed from blockchain → published

---

## Security Features

- Multi-factor auth: Password + OTP + Face Recognition
- Face embeddings stored as vectors (not raw images)
- Votes stored immutably on Ethereum blockchain
- VOTE_TRACKING prevents double voting
- Wallet binding ensures one-wallet-one-voter
- JWT tokens with expiry for all sessions

---

## Database Collections

- `states` · `constituencies` · `admins` · `voters`
- `wallet_bindings` · `elections` · `election_constituencies`
- `parties` · `candidates` · `vote_tracking` · `verification_logs`

---

## Smart Contract

The `VotingSystem.sol` contract handles:
- Election creation (admin only)
- Candidate registration
- Vote casting (one vote per wallet per election)
- Vote count retrieval

---

## Deployment

**Frontend → Vercel**
```bash
cd frontend && npm run build
# Deploy dist/ to Vercel
```

**Backend → Render**
- Connect GitHub repo to Render
- Set environment variables in Render dashboard
- Deploy as Web Service with `npm start`
