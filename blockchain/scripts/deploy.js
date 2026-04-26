const { ethers, artifacts: hreArtifacts } = require("hardhat");
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying VotingSystem contract to Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  const VotingSystem = await ethers.getContractFactory("VotingSystem");
  const votingSystem = await VotingSystem.deploy();
  await votingSystem.waitForDeployment();

  const contractAddress = await votingSystem.getAddress();
  console.log("VotingSystem deployed to:", contractAddress);

  // Save ABI and address for frontend
  const artifact = await hre.artifacts.readArtifact("VotingSystem");
  const deploymentInfo = {
    address: contractAddress,
    abi: artifact.abi,
    network: "sepolia",
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
  };

  const outputDir = path.join(__dirname, "../deployment");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(
    path.join(outputDir, "VotingSystem.json"),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Also copy to frontend
  const frontendDir = path.join(__dirname, "../../frontend/src/utils");
  if (fs.existsSync(frontendDir)) {
    fs.writeFileSync(
      path.join(frontendDir, "contractABI.json"),
      JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("ABI copied to frontend/src/utils/contractABI.json");
  }

  console.log("\n=== DEPLOYMENT COMPLETE ===");
  console.log("Contract Address:", contractAddress);
  console.log("Add this to frontend/.env:");
  console.log(`VITE_CONTRACT_ADDRESS=${contractAddress}`);
  console.log("===========================\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
