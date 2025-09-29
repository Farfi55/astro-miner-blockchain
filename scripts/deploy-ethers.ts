// scripts/deploy-ethers.ts
import { ethers, NonceManager } from "ethers";
import * as dotenv from "dotenv";
import shipArtifact from "../artifacts/contracts/ShipNFT.sol/ShipNFT.json"; // requires "resolveJsonModule": true
import marketplaceArtifact from "../artifacts/contracts/ShipMarketplace.sol/ShipMarketplace.json";

dotenv.config({ quiet: true });

async function main() {
	const rpcUrl =
		process.env.RPC_URL ??
		process.env.SEPOLIA_RPC_URL ??
		"http://127.0.0.1:8545"; // localhost fallback

	const privateKey = process.env.PRIVATE_KEY;
	if (!privateKey) {
		throw new Error("Missing PRIVATE_KEY in .env");
	}

	const provider = new ethers.JsonRpcProvider(rpcUrl);
	const wallet = new ethers.Wallet(privateKey, provider);
	const managedWallet = new NonceManager(wallet);

	const network = await provider.getNetwork();
	console.log(`Deployer: ${wallet.address}`);
	console.log(`Network: chainId=${network.chainId} name=${network.name}`);

	// --- Deploy ShipNFT ---
	const { abi: shipAbi, bytecode: shipBytecode } = shipArtifact as {
		abi: object[];
		bytecode: string;
	};
	const shipFactory = new ethers.ContractFactory(shipAbi, shipBytecode, managedWallet);

	const ship = await shipFactory.deploy();
	console.log("ShipNFT deploy tx:", ship.deploymentTransaction()?.hash);

	await ship.waitForDeployment();
	const shipAddress = await ship.getAddress();
	console.log("✅ ShipNFT deployed at:", shipAddress);

	// --- Deploy ShipMarketplace ---
	const { abi: marketAbi, bytecode: marketBytecode } = marketplaceArtifact as {
		abi: object[];
		bytecode: string;
	};
	const marketFactory = new ethers.ContractFactory(marketAbi, marketBytecode, managedWallet);

	// Marketplace constructor expects ShipNFT contract address
	const marketplace = await marketFactory.deploy(shipAddress);
	console.log("ShipMarketplace deploy tx:", marketplace.deploymentTransaction()?.hash);

	await marketplace.waitForDeployment();
	const marketplaceAddress = await marketplace.getAddress();
	console.log("✅ ShipMarketplace deployed at:", marketplaceAddress);

	console.log("\nDeployment complete:");
	console.log(`SHIP_CONTRACT=${shipAddress}`);
	console.log(`MARKETPLACE_CONTRACT=${marketplaceAddress}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
