import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { MONAD_TESTNET } from '../contracts';

/**
 * Custom hook for wallet connection and management
 */
export function useWallet() {
    const [address, setAddress] = useState(null);
    const [balance, setBalance] = useState('0.00');
    const [chainId, setChainId] = useState(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);

    // Check if already connected on mount
    useEffect(() => {
        checkConnection();

        if (window.ethereum) {
            window.ethereum.on('accountsChanged', handleAccountsChanged);
            window.ethereum.on('chainChanged', handleChainChanged);

            return () => {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
                window.ethereum.removeListener('chainChanged', handleChainChanged);
            };
        }
    }, []);

    const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
            disconnect();
        } else {
            setAddress(accounts[0]);
            updateBalance(accounts[0]);
        }
    };

    const handleChainChanged = (chainId) => {
        setChainId(parseInt(chainId, 16));
        window.location.reload();
    };

    const getFreshProvider = useCallback(() => {
        // Support for Monad Wallet specifically, then fallback to window.ethereum
        const externalProvider = window.monad || window.ethereum;
        if (!externalProvider) return null;
        return new ethers.BrowserProvider(externalProvider);
    }, []);

    const checkConnection = async () => {
        const externalProvider = window.monad || window.ethereum;
        if (externalProvider) {
            try {
                const prov = getFreshProvider();
                const accounts = await prov.listAccounts();

                if (accounts.length > 0) {
                    const signer = await prov.getSigner();
                    const address = await signer.getAddress();
                    const network = await prov.getNetwork();

                    setProvider(prov);
                    setSigner(signer);
                    setAddress(address);
                    setChainId(Number(network.chainId));
                    await updateBalance(address, prov);
                }
            } catch (err) {
                console.error('Error checking connection:', err);
            }
        }
    };

    const updateBalance = useCallback(async (addr, prov) => {
        const activeProv = prov || provider;
        if (!activeProv || !addr) return;

        try {
            // Check if provider is still alive
            await activeProv.getNetwork();
            const balanceWei = await activeProv.getBalance(addr);
            const balanceEth = ethers.formatEther(balanceWei);
            setBalance(parseFloat(balanceEth).toFixed(4));
        } catch (err) {
            console.error('Error getting balance:', err);
            // Handle RPC stability issues (like the ones on Monad Testnet)
            if (err.code === -32603 || err.message.includes('provider') || err.message.includes('coalesce')) {
                console.warn('RPC instability detected, refreshing provider...');
                const freshProv = getFreshProvider();
                if (freshProv) setProvider(freshProv);
            }
        }
    }, [provider, getFreshProvider]);

    // Poll for balance updates
    useEffect(() => {
        if (!address || !provider) return;

        const interval = setInterval(() => {
            updateBalance(address, provider);
        }, 12000); // 12s

        return () => clearInterval(interval);
    }, [address, provider, updateBalance]);

    const connect = async () => {
        const externalProvider = window.monad || window.ethereum;
        if (!externalProvider) {
            setError('Please install a Web3 wallet (Monad Wallet recommended)');
            return false;
        }

        setIsConnecting(true);
        setError(null);

        try {
            await externalProvider.request({ method: 'eth_requestAccounts' });

            let prov = getFreshProvider();
            let network = await prov.getNetwork();

            if (Number(network.chainId) !== MONAD_TESTNET.chainId) {
                const switched = await switchToMonad();
                if (!switched) {
                    setIsConnecting(false);
                    setError('Switch to Monad Testnet to continue.');
                    return false;
                }
                // Re-get provider after network switch
                await new Promise(r => setTimeout(r, 1000));
                prov = getFreshProvider();
                network = await prov.getNetwork();
            }

            const signer = await prov.getSigner();
            const address = await signer.getAddress();

            setProvider(prov);
            setSigner(signer);
            setAddress(address);
            setChainId(Number(network.chainId));
            await updateBalance(address, prov);

            return true;
        } catch (err) {
            console.error('Connection error:', err);
            // Catch user rejection specifically to show a friendly message
            if (err.code === 4001 || err.message.includes('rejected')) {
                setError('Connection request rejected');
            } else {
                setError(err.message || 'Connection failed');
            }
            return false;
        } finally {
            setIsConnecting(false);
        }
    };

    const forceRefreshProvider = useCallback(async () => {
        console.warn('Force refreshing RPC provider...');
        const externalProvider = window.monad || window.ethereum;
        if (!externalProvider) return null;

        try {
            const newProv = new ethers.BrowserProvider(externalProvider);
            setProvider(newProv);

            // Re-sync signer if we have an address
            if (address) {
                const newSigner = await newProv.getSigner();
                setSigner(newSigner);
            }
            return newProv;
        } catch (err) {
            console.error('Failed to force refresh provider:', err);
            return null;
        }
    }, [address]);

    const disconnect = () => {
        setAddress(null);
        setBalance('0.00');
        setChainId(null);
        setProvider(null);
        setSigner(null);
    };

    const switchToMonad = async () => {
        const externalProvider = window.monad || window.ethereum;
        if (!externalProvider) return false;

        try {
            await externalProvider.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: MONAD_TESTNET.chainIdHex }]
            });
            return true;
        } catch (switchError) {
            // Chain not added, try to add it
            if (switchError.code === 4902) {
                try {
                    await externalProvider.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: MONAD_TESTNET.chainIdHex,
                            chainName: MONAD_TESTNET.chainName,
                            nativeCurrency: MONAD_TESTNET.nativeCurrency,
                            rpcUrls: MONAD_TESTNET.rpcUrls,
                            blockExplorerUrls: MONAD_TESTNET.blockExplorerUrls
                        }]
                    });
                    return true;
                } catch (addError) {
                    setError('Failed to add Monad network');
                    return false;
                }
            }
            setError('Failed to switch network');
            return false;
        }
    };

    const isMonadNetwork = chainId === MONAD_TESTNET.chainId;

    return {
        address,
        balance,
        chainId,
        isConnecting,
        error,
        provider,
        signer,
        isConnected: !!address,
        isMonadNetwork,
        connect,
        disconnect,
        switchToMonad,
        updateBalance: () => updateBalance(address)
    };
}

export default useWallet;
