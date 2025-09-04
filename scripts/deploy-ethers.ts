// scripts/deploy-ethers.ts
import { ethers } from "ethers";
import * as dotenv from "dotenv";
import artifact from "../artifacts/contracts/ShipNFT.sol/ShipNFT.json"; // requires "resolveJsonModule": true in tsconfig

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

	const network = await provider.getNetwork();
	console.log(`Deployer: ${wallet.address}`);
	console.log(`Network: chainId=${network.chainId} name=${network.name}`);

	const { abi, bytecode } = artifact as { abi: object[]; bytecode: string };
	const factory = new ethers.ContractFactory(abi, bytecode, wallet);

	const contract = await factory.deploy(); // ShipNFT has no constructor args
	console.log("Deploy tx:", contract.deploymentTransaction()?.hash);

	await contract.waitForDeployment();
	console.log("ShipNFT contract deployed at:", await contract.getAddress());
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
