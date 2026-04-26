#!/bin/bash
# BlockVote — Quick Start Script
# Run this from the project root: chmod +x start.sh && ./start.sh

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   BlockVote — Blockchain Voting      ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Check .env files
if [ ! -f backend/.env ]; then
  echo "⚠  backend/.env not found — copying from .env.example"
  cp backend/.env.example backend/.env
  echo "   ✏  Edit backend/.env with your MongoDB URI, email credentials, etc."
fi

if [ ! -f frontend/.env ]; then
  echo "⚠  frontend/.env not found — copying from .env.example"
  cp frontend/.env.example frontend/.env
  echo "   ✏  Edit frontend/.env with VITE_CONTRACT_ADDRESS after deploying the contract"
fi

if [ ! -f blockchain/.env ]; then
  echo "⚠  blockchain/.env not found — copying from .env.example"
  cp blockchain/.env.example blockchain/.env
  echo "   ✏  Edit blockchain/.env with your Sepolia RPC URL and private key"
fi

echo ""
echo "📦 Installing backend dependencies..."
cd backend && npm install --silent && cd ..

echo "📦 Installing frontend dependencies..."
cd frontend && npm install --silent && cd ..

echo "📦 Installing blockchain dependencies..."
cd blockchain && npm install --silent && cd ..

echo ""
echo "✅ Dependencies installed."
echo ""
echo "Next steps:"
echo "  1. Fill in your .env files (backend, frontend, blockchain)"
echo "  2. Start the face service:"
echo "     cd face_service && pip install -r requirements.txt"
echo "     uvicorn main:app --port 8000"
echo ""
echo "  3. Deploy the smart contract:"
echo "     cd blockchain && npx hardhat run scripts/deploy.js --network sepolia"
echo "     (Copy the address into frontend/.env as VITE_CONTRACT_ADDRESS)"
echo ""
echo "  4. Start the backend:   cd backend && npm run dev"
echo "  5. Start the frontend:  cd frontend && npm run dev"
echo ""
echo "  6. Visit http://localhost:5173/setup-admin to create the first admin"
echo ""
