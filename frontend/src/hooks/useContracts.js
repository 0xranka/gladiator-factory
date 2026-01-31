import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import {
    ARENA_ABI,
    GLADIATOR_NFT_ABI,
    CONTRACT_ADDRESSES,
    BattleStatus,
    ActionType
} from '../contracts';

/**
 * Custom hook for interacting with Arena and GladiatorNFT contracts
 */
export function useContracts(signer, provider, networkName = 'local') {
    const [arenaContract, setArenaContract] = useState(null);
    const [nftContract, setNftContract] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    // Initialize contracts when signer is available
    useEffect(() => {
        if (signer || provider) {
            initContracts();
        }
    }, [signer, provider, networkName]);

    const initContracts = () => {
        try {
            const addresses = CONTRACT_ADDRESSES[networkName] || CONTRACT_ADDRESSES.local;
            const signerOrProvider = signer || provider;

            console.log(`Initializing contracts for network: ${networkName}`, {
                arena: addresses.arena,
                nft: addresses.gladiatorNFT,
                hasSigner: !!signer,
                hasProvider: !!provider
            });

            if (addresses.arena) {
                const arena = new ethers.Contract(addresses.arena, ARENA_ABI, signerOrProvider);
                setArenaContract(arena);
            } else {
                console.warn('Arena address missing for network:', networkName);
            }

            if (addresses.gladiatorNFT) {
                const nft = new ethers.Contract(addresses.gladiatorNFT, GLADIATOR_NFT_ABI, signerOrProvider);
                setNftContract(nft);
            } else {
                console.warn('GladiatorNFT address missing for network:', networkName);
            }
        } catch (err) {
            console.error('Error initializing contracts:', err);
            setError(err.message);
        }
    };

    // ========== GladiatorNFT Functions ==========

    /**
     * Mint a new gladiator with custom stats
     */
    const mintGladiator = async (hp, attack, defense, speed, strategyHash, uri = '') => {
        if (!nftContract || !signer) {
            console.error('Contract or signer missing during mint attempt', { hasNft: !!nftContract, hasSigner: !!signer });
            throw new Error('Contract not initialized. Please refresh and reconnect wallet.');
        }

        setIsLoading(true);
        setError(null);

        try {
            const address = await signer.getAddress();
            console.log('Sending mint transaction...', { address, hp, attack, defense, speed });

            // MANUAL GAS LIMIT to prevent "Failed to create provider" / estimation errors
            const tx = await nftContract.mintGladiator(
                address, hp, attack, defense, speed, strategyHash, uri,
                { gasLimit: 500000 }
            );

            console.log('Transaction sent:', tx.hash);
            const receipt = await tx.wait();
            console.log('Transaction confirmed:', receipt.hash);

            // Get the token ID from the event
            const event = receipt.logs.find(log => {
                try {
                    const parsed = nftContract.interface.parseLog(log);
                    return parsed.name === 'GladiatorCreated';
                } catch { return false; }
            });

            if (event) {
                const parsed = nftContract.interface.parseLog(event);
                return parsed.args.tokenId;
            }

            return null;
        } catch (err) {
            console.error('Minting failed:', err);
            let errorMessage = err.message;
            if (err.code === -32603 || (err.error && err.error.code === -32603) || errorMessage.includes('Failed to create provider')) {
                errorMessage = "Monad RPC Error: The provider failed to respond. Please refresh the page or try a different wallet.";
            } else if (err.action === "estimateGas") {
                errorMessage = "Gas estimation failed. The transaction might revert.";
            }
            setError(errorMessage);
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Quick mint with random stats
     */
    const quickMintGladiator = async (strategyHash, uri = '') => {
        if (!nftContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            const address = await signer.getAddress();
            const tx = await nftContract.quickMint(address, strategyHash, uri);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => {
                try {
                    const parsed = nftContract.interface.parseLog(log);
                    return parsed.name === 'GladiatorCreated';
                } catch { return false; }
            });

            if (event) {
                const parsed = nftContract.interface.parseLog(event);
                return {
                    tokenId: parsed.args.tokenId,
                    hp: parsed.args.hp,
                    attack: parsed.args.attack,
                    defense: parsed.args.defense,
                    speed: parsed.args.speed
                };
            }

            return null;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Get gladiator stats
     */
    const getGladiatorStats = async (tokenId) => {
        if (!nftContract) throw new Error('Contract not initialized');

        try {
            const stats = await nftContract.getGladiatorStats(tokenId);
            return {
                hp: Number(stats.hp),
                attack: Number(stats.attack),
                defense: Number(stats.defense),
                speed: Number(stats.speed),
                strategyHash: stats.strategyHash,
                wins: Number(stats.wins),
                losses: Number(stats.losses),
                createdAt: Number(stats.createdAt)
            };
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    /**
     * Get all gladiators owned by an address
     */
    const getOwnedGladiators = async (ownerAddress) => {
        if (!nftContract) throw new Error('Contract not initialized');

        try {
            const tokenIds = await nftContract.getOwnedGladiators(ownerAddress);
            const gladiators = await Promise.all(
                tokenIds.map(async (id) => {
                    const stats = await getGladiatorStats(id);
                    return { id: Number(id), ...stats };
                })
            );
            return gladiators;
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    // ========== Arena Functions ==========

    /**
     * Create a new battle
     */
    const createBattle = async (gladiatorId, stakeAmount) => {
        if (!arenaContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            // Basic gasLimit for Monad
            const tx = await arenaContract.createBattle(gladiatorId, {
                value: ethers.parseEther(stakeAmount.toString()),
                gasLimit: 500000
            });
            console.log("Create Battle TX Sent:", tx.hash);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => {
                try {
                    const parsed = arenaContract.interface.parseLog(log);
                    return parsed.name === 'BattleCreated';
                } catch { return false; }
            });

            if (event) {
                const parsed = arenaContract.interface.parseLog(event);
                return Number(parsed.args.battleId);
            }

            return null;
        } catch (err) {
            console.error('Create battle failed:', err);
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Join an existing battle
     */
    const joinBattle = async (battleId, gladiatorId, stakeAmount) => {
        if (!arenaContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            // Basic gasLimit for Monad
            const tx = await arenaContract.joinBattle(battleId, gladiatorId, {
                value: ethers.parseEther(stakeAmount.toString()),
                gasLimit: 500000
            });
            console.log("Join Battle TX Sent:", tx.hash);
            await tx.wait();
            return true;
        } catch (err) {
            console.error('Join battle failed:', err);
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Execute auto-battle (for demo)
     */
    const autoBattle = async (battleId) => {
        if (!arenaContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            // Basic gasLimit for Monad
            const tx = await arenaContract.autoBattle(battleId, { gasLimit: 800000 });
            console.log("AutoBattle TX Sent:", tx.hash);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => {
                try {
                    const parsed = arenaContract.interface.parseLog(log);
                    return parsed.name === 'BattleFinished';
                } catch { return false; }
            });

            if (event) {
                const parsed = arenaContract.interface.parseLog(event);
                return {
                    winner: parsed.args.winner,
                    prize: ethers.formatEther(parsed.args.prize)
                };
            }

            return null;
        } catch (err) {
            console.error('Auto battle failed deep trace:', {
                battleId,
                error: err,
                data: err.data,
                reason: err.reason
            });
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Get battle details
     */
    const getBattle = async (battleId) => {
        if (!arenaContract) throw new Error('Contract not initialized');

        try {
            const battle = await arenaContract.getBattle(battleId);
            return {
                id: Number(battle.id),
                player1: battle.player1,
                player2: battle.player2,
                gladiator1: Number(battle.gladiator1),
                gladiator2: Number(battle.gladiator2),
                stake: ethers.formatEther(battle.stake),
                hp1: Number(battle.hp1),
                hp2: Number(battle.hp2),
                currentTurn: Number(battle.currentTurn),
                winner: battle.winner,
                status: Number(battle.status),
                createdAt: Number(battle.createdAt),
                finishedAt: Number(battle.finishedAt)
            };
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    /**
     * Get all open battles
     */
    const getOpenBattles = async () => {
        if (!arenaContract) throw new Error('Contract not initialized');

        try {
            const battleIds = await arenaContract.getOpenBattles();
            const battles = await Promise.all(
                battleIds.map(id => getBattle(id))
            );
            return battles;
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    /**
     * Get player battle history
     */
    const getPlayerBattles = async (playerAddress) => {
        if (!arenaContract) throw new Error('Contract not initialized');

        try {
            const battleIds = await arenaContract.getPlayerBattles(playerAddress);
            const battles = await Promise.all(
                battleIds.map(id => getBattle(id))
            );
            return battles;
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    /**
     * Get player stats
     */
    const getPlayerStats = async (playerAddress) => {
        if (!arenaContract) throw new Error('Contract not initialized');

        try {
            const [wins, earnings] = await Promise.all([
                arenaContract.playerWins(playerAddress),
                arenaContract.playerEarnings(playerAddress)
            ]);

            return {
                wins: Number(wins),
                earnings: ethers.formatEther(earnings)
            };
        } catch (err) {
            setError(err.message);
            throw err;
        }
    };

    /**
     * Cancel a waiting battle
     */
    const cancelBattle = async (battleId) => {
        if (!arenaContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            const tx = await arenaContract.cancelBattle(battleId);
            await tx.wait();
            return true;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    /**
     * Execute a move in the battle
     */
    const executeTurn = async (battleId, action) => {
        if (!arenaContract || !signer) throw new Error('Contract not initialized');

        setIsLoading(true);
        setError(null);

        try {
            const tx = await arenaContract.executeTurn(battleId, action, { gasLimit: 500000 });
            await tx.wait();
            return true;
        } catch (err) {
            console.error('Execute turn failed:', err);
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    return {
        arenaContract,
        nftContract,
        isLoading,
        error,

        // NFT functions
        mintGladiator,
        quickMintGladiator,
        getGladiatorStats,
        getOwnedGladiators,

        // Arena functions
        createBattle,
        joinBattle,
        autoBattle,
        getBattle,
        getOpenBattles,
        getPlayerBattles,
        getPlayerStats,
        cancelBattle,
        executeTurn
    };

}

export default useContracts;
