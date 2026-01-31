class RoomManager {
    constructor() {
        this.rooms = new Map()
    }

    createRoom(host, gladiator, roomName) {
        const roomId = `room-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`

        const room = {
            id: roomId,
            name: roomName || `${host.name}'s Arena`,
            host: host.id,
            players: [{
                id: host.id,
                name: host.name,
                gladiator: gladiator,
                ready: false
            }],
            status: 'waiting', // waiting, full, battling, finished
            createdAt: Date.now()
        }

        this.rooms.set(roomId, room)
        return room
    }

    joinRoom(roomId, player, gladiator) {
        const room = this.rooms.get(roomId)

        if (!room) {
            return { success: false, message: 'Room not found' }
        }

        if (room.status !== 'waiting') {
            return { success: false, message: 'Room is not available' }
        }

        if (room.players.length >= 2) {
            return { success: false, message: 'Room is full' }
        }

        if (room.players.find(p => p.id === player.id)) {
            return { success: false, message: 'Already in this room' }
        }

        room.players.push({
            id: player.id,
            name: player.name,
            gladiator: gladiator,
            ready: false
        })

        if (room.players.length === 2) {
            room.status = 'full'
        }

        return { success: true, room }
    }

    leaveRoom(roomId, playerId) {
        const room = this.rooms.get(roomId)
        if (!room) return

        room.players = room.players.filter(p => p.id !== playerId)

        if (room.players.length === 0) {
            this.rooms.delete(roomId)
        } else {
            room.status = 'waiting'
            // Transfer host if needed
            if (room.host === playerId && room.players.length > 0) {
                room.host = room.players[0].id
            }
        }
    }

    setPlayerReady(roomId, playerId) {
        const room = this.rooms.get(roomId)
        if (!room) return null

        const player = room.players.find(p => p.id === playerId)
        if (player) {
            player.ready = true
        }

        return room
    }

    getRoom(roomId) {
        return this.rooms.get(roomId)
    }

    getRoomList() {
        const list = []
        this.rooms.forEach((room) => {
            if (room.status === 'waiting' || room.status === 'full') {
                list.push({
                    id: room.id,
                    name: room.name,
                    hostName: room.players[0]?.name || 'Unknown',
                    playerCount: room.players.length,
                    status: room.status
                })
            }
        })
        return list
    }

    removePlayer(playerId) {
        this.rooms.forEach((room, roomId) => {
            if (room.players.find(p => p.id === playerId)) {
                this.leaveRoom(roomId, playerId)
            }
        })
    }

    deleteRoom(roomId) {
        this.rooms.delete(roomId)
    }
}

module.exports = RoomManager
