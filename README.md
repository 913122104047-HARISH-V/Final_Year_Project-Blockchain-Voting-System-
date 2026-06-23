# 🗳️ Blockchain-Based Voting System

A secure, decentralized e-voting platform with multi-factor authentication built on Ethereum. Voters authenticate using password, email OTP, and face recognition before casting their vote on a smart contract — ensuring tamper-proof, transparent elections.

---

## ✨ Features

- 🔐 **3-Factor Authentication** — Password + Email OTP + Face Recognition (DeepFace)
- ⛓️ **On-Chain Voting** — Each wallet can vote exactly once, enforced by smart contract
- 🪪 **MetaMask Integration** — Voters connect their Ethereum wallet to cast votes
- 📊 **Live Results** — Real-time vote count from blockchain state
- 👤 **Admin Panel** — Add candidates, open/close election, view results
- 🧠 **Face Verification Service** — Python microservice using DeepFace library
- 🔒 **JWT Auth** — Secure session management between frontend and backend

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Smart Contract | Solidity, Hardhat, Sepolia Testnet |
| Wallet | MetaMask, ethers.js |
| Frontend | React (Vite), JavaScript, CSS |
| Backend | Node.js, Express.js, JWT |
| Database | MongoDB Atlas, Mongoose |
| Face Recognition | Python, DeepFace, Flask |
| Deployment | Vercel (frontend) · Render (backend + face service) |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Voter Flow                         │
│                                                         │
│  1. Register/Login  →  Password Auth (Node.js/JWT)      │
│  2. Email OTP       →  OTP verification (Nodemailer)    │
│  3. Face Scan       →  Python DeepFace microservice     │
│  4. Connect Wallet  →  MetaMask + ethers.js             │
│  5. Cast Vote       →  Solidity Smart Contract          │
│  6. View Results    →  Live from blockchain state       │
└─────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
Blockchain-Voting-System/
├── blockchain/            # Solidity smart contracts
│   ├── contracts/
│   │   └── Voting.sol
│   ├── scripts/
│   │   └── deploy.js
│   └── hardhat.config.js
├── frontend/              # React (Vite)
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── utils/         # ethers.js helpers
│   │   └── App.jsx
│   └── package.json
├── backend/               # Node.js + Express API
│   ├── routes/
│   ├── models/
│   ├── middleware/
│   └── server.js
├── face_service/          # Python face recognition
│   ├── app.py             # Flask API
│   └── requirements.txt
└── .gitignore
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js >= 16
- Python >= 3.8
- MongoDB Atlas account
- MetaMask browser extension
- Sepolia testnet ETH (from a faucet)

### 1. Clone the repository

```bash
git clone https://github.com/913122104047-HARISH-V/Final_Year_Project-Blockchain-Voting-System-.git
cd Final_Year_Project-Blockchain-Voting-System-
```

### 2. Smart Contract deployment

```bash
cd blockchain
npm install
```

Create `blockchain/.env`:
```
SEPOLIA_RPC_URL=your_alchemy_or_infura_sepolia_url
PRIVATE_KEY=your_metamask_wallet_private_key
```

```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network sepolia
```

Copy the deployed contract address — you'll need it in the frontend.

### 3. Face Recognition Service (Python)

```bash
cd face_service
pip install -r requirements.txt
python app.py
```

Runs at `http://localhost:5001`

### 4. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env`:
```
PORT=5000
MONGODB_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
EMAIL_USER=your_gmail
EMAIL_PASS=your_gmail_app_password
FACE_SERVICE_URL=http://localhost:5001
```

```bash
npm start
```

### 5. Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:
```
VITE_API_URL=http://localhost:5000/api
VITE_CONTRACT_ADDRESS=your_deployed_contract_address
```

```bash
npm run dev
```

App runs at `http://localhost:5173`

---

## 🔑 How It Works

1. **Register** — User creates account with email and uploads a face photo
2. **Login** — Enter password → receive email OTP → pass face scan
3. **Connect Wallet** — MetaMask pops up to link Ethereum wallet
4. **Vote** — Select candidate and submit; transaction sent to smart contract
5. **Results** — Anyone can view live vote counts directly from the blockchain

---

## 📜 Smart Contract

`Voting.sol` — Key functions:

```solidity
function addCandidate(string memory name) public onlyAdmin
function castVote(uint candidateId) public hasNotVoted
function getResults() public view returns (Candidate[] memory)
```

- `onlyAdmin` modifier restricts election management to the deployer
- `hasNotVoted` prevents double voting per wallet address
- All votes permanently stored on-chain — immutable and transparent

---

## 👨‍💻 Author

**Harish V** — Final Year CSE, VCET  
[GitHub](https://github.com/913122104047-HARISH-V) · [LinkedIn](https://linkedin.com/in/harish-v-a19137265)
