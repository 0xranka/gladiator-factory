import { useState, useEffect, useCallback } from 'react'
import { io } from 'socket.io-client'

const SOCKET_URL = 'http://localhost:3001'

export default function useSocket() {
    const [socket, setSocket] = useState(null)
    const [isConnected, setIsConnected] = useState(false)
    const [rooms, setRooms] = useState([])
    const [currentRoom, setCurrentRoom] = useState(null)
    const [lobbyPlayerCount, setLobbyPlayerCount] = useState(0)
    const [battleState, setBattleState] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        const newSocket = io(SOCKET_URL, {
            transports: ['websocket', 'polling']
        })

        newSocket.on('connect', () => {
            console.log('🔌 Connected to server')
            setIsConnected(true)
            setError(null)
        })

        newSocket.on('disconnect', () => {
            console.log('🔌 Disconnected from server')
            setIsConnected(false)
        })

        newSocket.on('connect_error', (err) => {
            console.error('Connection error:', err)
            setError('Server bağlantısı kurulamadı. Server çalışıyor mu?')
            setIsConnected(false)
        })

        // Room events
        newSocket.on('room-list', (roomList) => {
            setRooms(roomList)
        })

        newSocket.on('room-created', (room) => {
            setCurrentRoom(room)
        })

        newSocket.on('room-joined', (room) => {
            setCurrentRoom(room)
        })

        newSocket.on('room-update', (room) => {
            setCurrentRoom(room)
        })

        newSocket.on('player-joined', (data) => {
            console.log('Player joined:', data)
            setCurrentRoom(prev => prev ? { ...prev, players: [...prev.players, { ...data.player, gladiator: data.gladiator }] } : null)
        })

        newSocket.on('player-left', (data) => {
            console.log('Player left:', data.playerId)
            setCurrentRoom(prev => prev ? { ...prev, players: prev.players.filter(p => p.id !== data.playerId) } : null)
        })

        newSocket.on('room-full', (room) => {
            setCurrentRoom(room)
            setBattleState({ status: 'countdown', message: 'Rakip bulundu! Savaş başlıyor...' })
        })

        newSocket.on('lobby-update', (data) => {
            setLobbyPlayerCount(data.playerCount)
        })

        newSocket.on('join-error', (data) => {
            setError(data.message)
        })

        // Battle events
        newSocket.on('battle-start', (data) => {
            console.log('⚔️ Battle starting!', data)
            setBattleState({
                status: 'fighting',
                player1: data.player1,
                player2: data.player2,
                currentTurn: 0
            })
        })

        newSocket.on('battle-turn', (turnData) => {
            console.log('⚔️ Turn:', turnData)
            setBattleState(prev => ({
                ...prev,
                status: 'fighting',
                currentTurn: turnData.turn,
                lastAction: turnData
            }))
        })

        newSocket.on('battle-end', (result) => {
            console.log('🏆 Battle ended!', result)
            setBattleState(prev => ({
                ...prev,
                status: 'finished',
                winner: result.winner,
                loser: result.loser
            }))
        })

        setSocket(newSocket)

        return () => {
            newSocket.disconnect()
        }
    }, [])

    const joinLobby = useCallback((playerName, gladiator) => {
        if (socket) {
            socket.emit('join-lobby', { name: playerName, gladiator })
        }
    }, [socket])

    const createRoom = useCallback((gladiator, roomName) => {
        if (socket) {
            socket.emit('create-room', { gladiator, roomName })
        }
    }, [socket])

    const joinRoom = useCallback((roomId, gladiator) => {
        if (socket) {
            socket.emit('join-room', { roomId, gladiator })
        }
    }, [socket])

    const leaveRoom = useCallback(() => {
        if (socket && currentRoom) {
            socket.emit('leave-room', currentRoom.id)
            setCurrentRoom(null)
            setBattleState(null)
        }
    }, [socket, currentRoom])

    const setReady = useCallback(() => {
        if (socket && currentRoom) {
            socket.emit('player-ready', currentRoom.id)
        }
    }, [socket, currentRoom])

    return {
        socket,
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
        clearError: () => setError(null)
    }
}
