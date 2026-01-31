import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Plus, LogIn, ArrowLeft, Swords, Wifi, WifiOff, Crown } from 'lucide-react'
import useSocket from './hooks/useSocket'

// Fighter Card for multiplayer battles
function MPFighterCard({ playerData, isLeft, isAttacking, hp, damage }) {
    const maxHp = playerData?.gladiator?.stats?.hp || 100
    const currentHp = hp ?? maxHp
    const attackOffset = isLeft ? 50 : -50

    return (
        <motion.div
            className={`fighter-card card card-glow ${damage > 0 ? 'damaged' : ''}`}
            animate={{ x: isAttacking ? attackOffset : 0, scale: isAttacking ? 1.1 : 1 }}
        >
            <div className="fighter-avatar">⚔️</div>
            <h3>{playerData?.gladiator?.name || 'Unknown'}</h3>
            <p className="player-name">👤 {playerData?.name || 'Player'}</p>
            <AnimatePresence>
                {damage > 0 && (
                    <motion.div
                        className="damage-number"
                        initial={{ opacity: 1, y: 0 }}
                        animate={{ opacity: 0, y: -50 }}
                    >
                        -{damage}
                    </motion.div>
                )}
            </AnimatePresence>
            <div className="hp-section">
                <div className="hp-bar">
                    <motion.div
                        className="hp-bar-fill"
                        animate={{ width: `${(currentHp / maxHp) * 100}%` }}
                    />
                </div>
                <span>{currentHp} / {maxHp} HP</span>
            </div>
        </motion.div>
    )
}

export default function MultiplayerLobby({ gladiators, onBack }) {
    const {
        isConnected,
        rooms,
        currentRoom,
        lobbyPlayerCount,
        battleState,
        error,
        joinLobby,
        createRoom,
        joinRoom,
        leaveRoom,
        setReady,
        clearError
    } = useSocket()

    const [playerName, setPlayerName] = useState('')
    const [selectedGladiator, setSelectedGladiator] = useState(null)
    const [roomName, setRoomName] = useState('')
    const [inLobby, setInLobby] = useState(false)
    const [p1Hp, setP1Hp] = useState(100)
    const [p2Hp, setP2Hp] = useState(100)
    const [lastDamage, setLastDamage] = useState({ p1: 0, p2: 0 })
    const [isAttacking, setIsAttacking] = useState({ p1: false, p2: false })

    // Handle battle turns
    useEffect(() => {
        if (battleState?.lastAction) {
            const action = battleState.lastAction

            if (action.isG1Attacking) {
                setIsAttacking({ p1: true, p2: false })
                setTimeout(() => {
                    setP2Hp(action.defenderHp)
                    setLastDamage({ p1: 0, p2: action.damage })
                    setIsAttacking({ p1: false, p2: false })
                }, 300)
            } else {
                setIsAttacking({ p1: false, p2: true })
                setTimeout(() => {
                    setP1Hp(action.defenderHp)
                    setLastDamage({ p1: action.damage, p2: 0 })
                    setIsAttacking({ p1: false, p2: false })
                }, 300)
            }

            setTimeout(() => setLastDamage({ p1: 0, p2: 0 }), 600)
        }
    }, [battleState?.lastAction])

    // Reset HP when battle starts
    useEffect(() => {
        if (battleState?.status === 'fighting' && battleState.player1 && battleState.player2) {
            setP1Hp(battleState.player1.gladiator?.stats?.hp || 100)
            setP2Hp(battleState.player2.gladiator?.stats?.hp || 100)
        }
    }, [battleState?.status])

    const handleJoinLobby = () => {
        if (playerName && selectedGladiator) {
            joinLobby(playerName, selectedGladiator)
            setInLobby(true)
        }
    }

    const handleCreateRoom = () => {
        if (selectedGladiator) {
            createRoom(selectedGladiator, roomName || `${playerName}'s Arena`)
        }
    }

    const handleJoinRoom = (roomId) => {
        if (selectedGladiator) {
            joinRoom(roomId, selectedGladiator)
        }
    }

    // Not connected yet
    if (!isConnected) {
        return (
            <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mp-header">
                    <button className="btn btn-outline" onClick={onBack}>
                        <ArrowLeft size={18} /> Geri
                    </button>
                    <h2><Users size={24} /> Multiplayer Arena</h2>
                </div>

                <div className="connection-status disconnected">
                    <WifiOff size={48} />
                    <h3>Sunucuya Bağlanılıyor...</h3>
                    <p>Server'ın çalıştığından emin olun: <code>node server/server.js</code></p>
                    {error && <div className="error-message">{error}</div>}
                </div>
            </motion.div>
        )
    }

    // In a battle
    if (currentRoom && battleState?.status === 'fighting') {
        return (
            <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mp-header">
                    <h2><Swords size={24} /> ⚔️ BATTLE IN PROGRESS</h2>
                </div>

                <div className="battle-arena-mp">
                    <div className="fighters-display">
                        <MPFighterCard
                            playerData={battleState.player1}
                            isLeft={true}
                            isAttacking={isAttacking.p1}
                            hp={p1Hp}
                            damage={lastDamage.p1}
                        />
                        <div className="vs-banner">💥</div>
                        <MPFighterCard
                            playerData={battleState.player2}
                            isLeft={false}
                            isAttacking={isAttacking.p2}
                            hp={p2Hp}
                            damage={lastDamage.p2}
                        />
                    </div>

                    <div className="battle-info">
                        <span>Turn: {battleState.currentTurn}</span>
                    </div>
                </div>
            </motion.div>
        )
    }

    // Battle finished
    if (currentRoom && battleState?.status === 'finished') {
        return (
            <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mp-header">
                    <h2><Trophy size={24} /> Savaş Bitti!</h2>
                </div>

                <div className="battle-result">
                    <div className="winner-banner team1-winner">
                        🏆 KAZANAN: {battleState.winner?.name}
                    </div>
                    <p>Kalan HP: {battleState.winner?.remainingHp}</p>

                    <button className="btn btn-primary" onClick={() => {
                        leaveRoom()
                        setInLobby(true)
                    }}>
                        Lobiye Dön
                    </button>
                </div>
            </motion.div>
        )
    }

    // Waiting in room
    if (currentRoom) {
        return (
            <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mp-header">
                    <button className="btn btn-outline" onClick={leaveRoom}>
                        <ArrowLeft size={18} /> Odadan Çık
                    </button>
                    <h2><Swords size={24} /> {currentRoom.name}</h2>
                </div>

                {battleState?.status === 'countdown' && (
                    <motion.div
                        className="countdown-overlay"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                    >
                        <h2>⚔️ SAVAŞ BAŞLIYOR!</h2>
                        <p>Hazırlanın...</p>
                    </motion.div>
                )}

                <div className="room-view">
                    <div className="room-players">
                        {currentRoom.players.map((player, i) => (
                            <div key={player.id} className={`room-player ${player.ready ? 'ready' : ''}`}>
                                <div className="player-slot">
                                    <span className="player-number">{i + 1}</span>
                                    <div className="player-info">
                                        <h4>{player.name} {player.id === currentRoom.host && <Crown size={14} />}</h4>
                                        <p>⚔️ {player.gladiator?.name || 'Unknown'}</p>
                                    </div>
                                    {player.ready && <span className="ready-badge">HAZIR</span>}
                                </div>
                            </div>
                        ))}

                        {currentRoom.players.length < 2 && (
                            <div className="room-player waiting">
                                <div className="player-slot">
                                    <span className="player-number">2</span>
                                    <div className="player-info">
                                        <h4>Rakip Bekleniyor...</h4>
                                        <div className="spinner-small" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {currentRoom.players.length === 2 && (
                        <p className="auto-start-notice">Savaş otomatik olarak başlayacak...</p>
                    )}
                </div>
            </motion.div>
        )
    }

    // Not in lobby yet - character selection
    if (!inLobby) {
        return (
            <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mp-header">
                    <button className="btn btn-outline" onClick={onBack}>
                        <ArrowLeft size={18} /> Geri
                    </button>
                    <h2><Users size={24} /> Multiplayer Arena</h2>
                    <div className="connection-badge connected">
                        <Wifi size={14} /> Bağlı
                    </div>
                </div>

                <div className="lobby-setup">
                    <h3>Karakter Seç</h3>

                    <input
                        type="text"
                        className="input"
                        placeholder="Oyuncu adınız..."
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                    />

                    <div className="gladiator-select-grid">
                        {gladiators.map((g, i) => (
                            <motion.div
                                key={i}
                                className={`gladiator-option card ${selectedGladiator === g ? 'selected' : ''}`}
                                onClick={() => setSelectedGladiator(g)}
                                whileHover={{ scale: 1.02 }}
                            >
                                <span className="gladiator-emoji">⚔️</span>
                                <span>{g.name}</span>
                                <small>HP: {g.stats?.hp} ATK: {g.stats?.attack}</small>
                            </motion.div>
                        ))}
                    </div>

                    {gladiators.length === 0 && (
                        <p className="empty-state">Önce bir gladyatör oluşturun!</p>
                    )}

                    <button
                        className="btn btn-primary btn-lg"
                        onClick={handleJoinLobby}
                        disabled={!playerName || !selectedGladiator}
                    >
                        <LogIn size={20} /> Lobiye Gir
                    </button>
                </div>
            </motion.div>
        )
    }

    // In lobby - room list
    return (
        <motion.div className="multiplayer-panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="mp-header">
                <button className="btn btn-outline" onClick={() => setInLobby(false)}>
                    <ArrowLeft size={18} /> Geri
                </button>
                <h2><Users size={24} /> Lobi</h2>
                <div className="lobby-stats">
                    <span><Users size={14} /> {lobbyPlayerCount} oyuncu online</span>
                </div>
            </div>

            {error && (
                <div className="error-message" onClick={clearError}>
                    {error} (tıkla kapatmak için)
                </div>
            )}

            <div className="create-room-section">
                <input
                    type="text"
                    className="input"
                    placeholder="Oda adı (opsiyonel)"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleCreateRoom}>
                    <Plus size={18} /> Oda Oluştur
                </button>
            </div>

            <div className="room-list">
                <h3>Açık Odalar</h3>

                {rooms.length === 0 ? (
                    <div className="empty-state">
                        <p>Henüz açık oda yok. İlk odayı sen oluştur!</p>
                    </div>
                ) : (
                    <div className="rooms-grid">
                        {rooms.map((room) => (
                            <motion.div
                                key={room.id}
                                className="room-card card"
                                whileHover={{ scale: 1.02 }}
                            >
                                <div className="room-info">
                                    <h4>{room.name}</h4>
                                    <p>Host: {room.hostName}</p>
                                    <span className={`room-status ${room.status}`}>
                                        {room.status === 'waiting' ? '🟢 Bekliyor' : '🔴 Dolu'}
                                    </span>
                                </div>
                                <button
                                    className="btn btn-secondary"
                                    onClick={() => handleJoinRoom(room.id)}
                                    disabled={room.status !== 'waiting'}
                                >
                                    <LogIn size={16} /> Katıl
                                </button>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    )
}
