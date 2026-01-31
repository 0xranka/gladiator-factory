const hre = require("hardhat");

async function main() {
    console.log("🏟️  Deploying Gladiator Factory contracts...\n");

    // Deploy GladiatorNFT first
    console.log("📦 Deploying GladiatorNFT...");
    const GladiatorNFT = await hre.ethers.getContractFactory("GladiatorNFT");
    const gladiatorNFT = await GladiatorNFT.deploy();
    await gladiatorNFT.waitForDeployment();
    const gladiatorNFTAddress = await gladiatorNFT.getAddress();
    console.log(`✅ GladiatorNFT deployed to: ${gladiatorNFTAddress}`);

    // Deploy Arena with GladiatorNFT address
    console.log("\n📦 Deploying Arena...");
    const Arena = await hre.ethers.getContractFactory("Arena");
    const arena = await Arena.deploy(gladiatorNFTAddress);
    await arena.waitForDeployment();
    const arenaAddress = await arena.getAddress();
    console.log(`✅ Arena deployed to: ${arenaAddress}`);

    console.log("\n🎉 Deployment complete!");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`GladiatorNFT: ${gladiatorNFTAddress}`);
    console.log(`Arena:        ${arenaAddress}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    // Save addresses to a file for frontend
    const fs = require("fs");
    const addresses = {
        gladiatorNFT: gladiatorNFTAddress,
        arena: arenaAddress,
        network: hre.network.name,
        deployedAt: new Date().toISOString()
    };

    fs.writeFileSync(
        "./deployed-addresses.json",
        JSON.stringify(addresses, null, 2)
    );
    console.log("\n📝 Addresses saved to deployed-addresses.json");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
