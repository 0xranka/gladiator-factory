const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Gladiator Factory", function () {
    let gladiatorNFT;
    let arena;
    let owner;
    let player1;
    let player2;

    beforeEach(async function () {
        [owner, player1, player2] = await ethers.getSigners();

        // Deploy GladiatorNFT
        const GladiatorNFT = await ethers.getContractFactory("GladiatorNFT");
        gladiatorNFT = await GladiatorNFT.deploy();
        await gladiatorNFT.waitForDeployment();

        // Deploy Arena
        const Arena = await ethers.getContractFactory("Arena");
        arena = await Arena.deploy(await gladiatorNFT.getAddress());
        await arena.waitForDeployment();
    });

    describe("GladiatorNFT", function () {
        it("Should mint a gladiator with correct stats", async function () {
            const strategyHash = ethers.keccak256(ethers.toUtf8Bytes("aggressive"));

            await gladiatorNFT.mintGladiator(
                player1.address,
                80,  // hp
                25,  // attack
                15,  // defense
                7,   // speed
                strategyHash,
                "ipfs://test"
            );

            const stats = await gladiatorNFT.getGladiatorStats(0);
            expect(stats.hp).to.equal(80n);
            expect(stats.attack).to.equal(25n);
            expect(stats.defense).to.equal(15n);
            expect(stats.speed).to.equal(7n);
        });

        it("Should quick mint with random stats", async function () {
            const strategyHash = ethers.keccak256(ethers.toUtf8Bytes("balanced"));

            await gladiatorNFT.quickMint(player1.address, strategyHash, "ipfs://test");

            const stats = await gladiatorNFT.getGladiatorStats(0);
            expect(stats.hp).to.be.gte(50n);
            expect(stats.hp).to.be.lte(100n);
            expect(stats.attack).to.be.gte(10n);
            expect(stats.attack).to.be.lte(30n);
        });

        it("Should track owned gladiators", async function () {
            const strategyHash = ethers.keccak256(ethers.toUtf8Bytes("test"));

            await gladiatorNFT.quickMint(player1.address, strategyHash, "");
            await gladiatorNFT.quickMint(player1.address, strategyHash, "");
            await gladiatorNFT.quickMint(player2.address, strategyHash, "");

            const player1Gladiators = await gladiatorNFT.getOwnedGladiators(player1.address);
            expect(player1Gladiators.length).to.equal(2);

            const player2Gladiators = await gladiatorNFT.getOwnedGladiators(player2.address);
            expect(player2Gladiators.length).to.equal(1);
        });
    });

    describe("Arena", function () {
        let gladiator1Id;
        let gladiator2Id;

        beforeEach(async function () {
            const strategyHash = ethers.keccak256(ethers.toUtf8Bytes("test"));

            // Mint gladiators for both players
            await gladiatorNFT.mintGladiator(
                player1.address, 80, 25, 15, 7, strategyHash, ""
            );
            gladiator1Id = 0;

            await gladiatorNFT.mintGladiator(
                player2.address, 90, 20, 18, 5, strategyHash, ""
            );
            gladiator2Id = 1;
        });

        it("Should create a battle", async function () {
            const stakeAmount = ethers.parseEther("0.1");

            await arena.connect(player1).createBattle(gladiator1Id, { value: stakeAmount });

            const battle = await arena.getBattle(0);
            expect(battle.player1).to.equal(player1.address);
            expect(battle.stake).to.equal(stakeAmount);
            expect(battle.status).to.equal(0n); // WAITING
        });

        it("Should allow player2 to join battle", async function () {
            const stakeAmount = ethers.parseEther("0.1");

            await arena.connect(player1).createBattle(gladiator1Id, { value: stakeAmount });
            await arena.connect(player2).joinBattle(0, gladiator2Id, { value: stakeAmount });

            const battle = await arena.getBattle(0);
            expect(battle.player2).to.equal(player2.address);
            expect(battle.status).to.equal(1n); // ACTIVE
        });

        it("Should complete auto-battle and determine winner", async function () {
            const stakeAmount = ethers.parseEther("0.1");

            await arena.connect(player1).createBattle(gladiator1Id, { value: stakeAmount });
            await arena.connect(player2).joinBattle(0, gladiator2Id, { value: stakeAmount });

            // Run auto-battle
            await arena.autoBattle(0);

            const battle = await arena.getBattle(0);
            expect(battle.status).to.equal(2n); // FINISHED
            expect(battle.winner).to.be.oneOf([player1.address, player2.address]);
        });

        it("Should allow cancellation of waiting battle", async function () {
            const stakeAmount = ethers.parseEther("0.1");

            const balanceBefore = await ethers.provider.getBalance(player1.address);

            await arena.connect(player1).createBattle(gladiator1Id, { value: stakeAmount });
            await arena.connect(player1).cancelBattle(0);

            const battle = await arena.getBattle(0);
            expect(battle.status).to.equal(3n); // CANCELLED
        });

        it("Should track player wins and earnings", async function () {
            const stakeAmount = ethers.parseEther("0.1");

            await arena.connect(player1).createBattle(gladiator1Id, { value: stakeAmount });
            await arena.connect(player2).joinBattle(0, gladiator2Id, { value: stakeAmount });
            await arena.autoBattle(0);

            const battle = await arena.getBattle(0);
            const winner = battle.winner;

            const wins = await arena.playerWins(winner);
            expect(wins).to.equal(1n);
        });
    });

    describe("Integration", function () {
        it("Should run complete battle flow", async function () {
            const strategyHash = ethers.keccak256(ethers.toUtf8Bytes("test"));
            const stakeAmount = ethers.parseEther("0.1");

            // 1. Mint gladiators
            await gladiatorNFT.mintGladiator(
                player1.address, 80, 25, 15, 7, strategyHash, ""
            );
            await gladiatorNFT.mintGladiator(
                player2.address, 90, 20, 18, 5, strategyHash, ""
            );

            // 2. Create battle
            await arena.connect(player1).createBattle(0, { value: stakeAmount });

            // 3. Join battle
            await arena.connect(player2).joinBattle(0, 1, { value: stakeAmount });

            // 4. Run auto-battle
            await arena.autoBattle(0);

            // 5. Check results
            const battle = await arena.getBattle(0);
            expect(battle.status).to.equal(2n); // FINISHED

            // 6. Check gladiator win/loss records
            const stats1 = await gladiatorNFT.getGladiatorStats(0);
            const stats2 = await gladiatorNFT.getGladiatorStats(1);

            expect(stats1.wins + stats1.losses).to.equal(1n);
            expect(stats2.wins + stats2.losses).to.equal(1n);
        });
    });
});
