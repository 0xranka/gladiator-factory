const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')
const RoomManager = require('./roomManager')
const BattleEngine = require('./battleEngine')

const app = express()
app.use(cors())

const server = http.createServer(app)
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", "http://localhost:3000"],
        methods: ["GET", "POST"]
    }
})

const roomManager = new RoomManager()
const battleEngine = new BattleEngine()

// Store connected players
const players = new Map()

io.on('connection', (socket) => {
    console.log(`🎮 Player connected: ${socket.id}`)

    // Player joins lobby
    socket.on('join-lobby', (playerData) => {
        players.set(socket.id, {
            id: socket.id,
            name: playerData.name || `Player-${socket.id.slice(0, 4)}`,
            gladiator: playerData.gladiator
        })

        // Send room list to player
        socket.emit('room-list', roomManager.getRoomList())

        // Broadcast updated player count
        io.emit('lobby-update', { playerCount: players.size })
        console.log(`👋 ${players.get(socket.id).name} joined lobby`)
    })

    // Create a new room
    socket.on('create-room', (data) => {
        const player = players.get(socket.id)
        if (!player) return

        const room = roomManager.createRoom(player, data.gladiator, data.roomName)
        socket.join(room.id)

        socket.emit('room-created', room)
        io.emit('room-list', roomManager.getRoomList())
        console.log(`🏠 Room "${room.name}" created by ${player.name}`)
    })

    // Join existing room
    socket.on('join-room', (data) => {
        const player = players.get(socket.id)
        if (!player) return

        const result = roomManager.joinRoom(data.roomId, player, data.gladiator)

        if (result.success) {
            socket.join(data.roomId)
            socket.emit('room-joined', result.room)

            // Notify host
            io.to(data.roomId).emit('player-joined', {
                player: player,
                gladiator: data.gladiator
            })

            // Update room list for everyone
            io.emit('room-list', roomManager.getRoomList())

            // If room is full, start battle countdown
            if (result.room.players.length === 2) {
                io.to(data.roomId).emit('room-full', result.room)

                // Start battle after 3 seconds
                setTimeout(() => {
                    startBattle(data.roomId)
                }, 3000)
            }
        } else {
            socket.emit('join-error', { message: result.message })
        }
    })

    // Leave room
    socket.on('leave-room', (roomId) => {
        const player = players.get(socket.id)
        if (!player) return

        roomManager.leaveRoom(roomId, socket.id)
        socket.leave(roomId)

        io.to(roomId).emit('player-left', { playerId: socket.id })
        io.emit('room-list', roomManager.getRoomList())
    })

    // Player ready
    socket.on('player-ready', (roomId) => {
        const room = roomManager.setPlayerReady(roomId, socket.id)
        if (room) {
            io.to(roomId).emit('room-update', room)

            // Check if both players are ready
            if (room.players.every(p => p.ready)) {
                startBattle(roomId)
            }
        }
    })

    // Disconnect
    socket.on('disconnect', () => {
        const player = players.get(socket.id)
        if (player) {
            console.log(`👋 ${player.name} disconnected`)

            // Leave all rooms
            roomManager.removePlayer(socket.id)
            io.emit('room-list', roomManager.getRoomList())
        }
        players.delete(socket.id)
        io.emit('lobby-update', { playerCount: players.size })
    })
})

// Battle logic
async function startBattle(roomId) {
    const room = roomManager.getRoom(roomId)
    if (!room || room.players.length !== 2) return

    console.log(`⚔️ Battle starting in room: ${room.name}`)

    io.to(roomId).emit('battle-start', {
        player1: room.players[0],
        player2: room.players[1]
    })

    // Run battle simulation
    const battleResult = await battleEngine.simulateBattle(
        room.players[0].gladiator,
        room.players[1].gladiator,
        (turnData) => {
            // Send each turn to both players
            io.to(roomId).emit('battle-turn', turnData)
        }
    )

    // Send final result
    io.to(roomId).emit('battle-end', {
        winner: battleResult.winner,
        loser: battleResult.loser,
        turns: battleResult.turns
    })

    // Clean up room after battle
    setTimeout(() => {
        roomManager.deleteRoom(roomId)
        io.emit('room-list', roomManager.getRoomList())
    }, 10000)
}

const PORT = process.env.PORT || 3001

server.listen(PORT, () => {
    console.log(`
  🏟️  Gladiator Factory Server
  ============================
  🌐 Server running on port ${PORT}
  📡 Socket.io ready for connections
  ⚔️  Waiting for gladiators...
  `)
})
