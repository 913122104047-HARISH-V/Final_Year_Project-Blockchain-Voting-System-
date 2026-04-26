import { ethers } from "ethers";
import contractData from "./contractABI.json";

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || contractData?.address || "";
export const CONTRACT_ABI = contractData?.abi || [];

/**
 * Get ethers provider (MetaMask)
 */
export const getProvider = () => {
  if (!window.ethereum) throw new Error("MetaMask not installed. Please install MetaMask.");
  return new ethers.BrowserProvider(window.ethereum);
};

/**
 * Connect MetaMask and return signer + address
 */
export const connectWallet = async () => {
  const provider = getProvider();
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();

  // Verify Sepolia network
  const network = await provider.getNetwork();
  if (network.chainId !== 11155111n) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }],
      });
    } catch {
      throw new Error("Please switch MetaMask to Sepolia Testnet.");
    }
  }

  return { provider, signer, address };
};

/**
 * Get contract instance
 */
export const getContract = async (withSigner = false) => {
  const provider = getProvider();
  if (withSigner) {
    const signer = await provider.getSigner();
    return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
  }
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
};

/**
 * Cast a vote on blockchain
 */
export const castVoteOnChain = async (electionOnChainId, candidateOnChainId) => {
  const contract = await getContract(true);
  const tx = await contract.castVote(electionOnChainId, candidateOnChainId);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, receipt };
};

/**
 * Get all candidates for an election from blockchain
 */
export const getCandidatesFromChain = async (electionOnChainId) => {
  const contract = await getContract();
  const result = await contract.getAllCandidates(electionOnChainId);
  const [ids, names, parties, constituencies, voteCounts] = result;
  return ids.map((id, i) => ({
    onChainId: id.toString(),
    name: names[i],
    party: parties[i],
    constituencyId: constituencies[i].toString(),
    voteCount: Number(voteCounts[i]),
  }));
};

/**
 * Check if wallet has voted
 */
export const checkHasVotedOnChain = async (electionOnChainId, walletAddress) => {
  const contract = await getContract();
  return contract.checkHasVoted(electionOnChainId, walletAddress);
};

/**
 * Create election on blockchain (admin)
 */
export const createElectionOnChain = async (title, stateId, startTime, endTime) => {
  const contract = await getContract(true);
  const tx = await contract.createElection(
    title,
    stateId,
    Math.floor(startTime / 1000),
    Math.floor(endTime / 1000)
  );
  const receipt = await tx.wait();
  // Parse event log to get on_chain_id
  const event = receipt.logs.find((log) => {
    try {
      const parsed = contract.interface.parseLog(log);
      return parsed?.name === "ElectionCreated";
    } catch { return false; }
  });
  const parsed = contract.interface.parseLog(event);
  return { txHash: receipt.hash, onChainId: parsed.args[0].toString() };
};

/**
 * Add candidate on blockchain (admin)
 */
export const addCandidateOnChain = async (electionOnChainId, name, party, constituencyId) => {
  const contract = await getContract(true);
  const tx = await contract.addCandidate(electionOnChainId, name, party, constituencyId);
  const receipt = await tx.wait();
  const event = receipt.logs.find((log) => {
    try {
      const parsed = contract.interface.parseLog(log);
      return parsed?.name === "CandidateAdded";
    } catch { return false; }
  });
  const parsed = contract.interface.parseLog(event);
  return { txHash: receipt.hash, onChainId: parsed.args[1].toString() };
};

/**
 * End election on blockchain (admin)
 */
export const endElectionOnChain = async (electionOnChainId) => {
  const contract = await getContract(true);
  const tx = await contract.endElection(electionOnChainId);
  return tx.wait();
};

export const formatAddress = (addr) =>
  addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";
