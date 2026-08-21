const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

// MODIFICAÇÃO: Usando um Map para guardar o ID e o Nome do usuário na sala
let usersInRoom = new Map();

io.on('connection', (socket) => {
    console.log(`🟢 Usuário conectado: ${socket.id}`);

    // --- CHAT ---
    socket.on('chat message', (msg) => {
        io.emit('chat message', msg);
    });

    // --- WEBRTC & SALA ---
    socket.on('join-room', (username) => {
        socket.join('main-room');
        usersInRoom.set(socket.id, username);
        
        // Manda a lista atualizada de nomes para TODO MUNDO na sala
        io.to('main-room').emit('update-user-list', Array.from(usersInRoom.entries()).map(([id, name]) => ({ id, name })));
        
        // Avisa aos outros que alguém entrou (com o nome correto)
        socket.to('main-room').emit('user-connected', { id: socket.id, name: username });
        
        // Manda para o novato os IDs de quem já está lá
        const others = Array.from(usersInRoom.keys()).filter(id => id !== socket.id);
        socket.emit('existing-users', others);
    });

    // Eventos de Sinalização de Vídeo
    socket.on('webrtc-offer', (data) => {
        socket.to(data.target).emit('webrtc-offer', { caller: socket.id, sdp: data.sdp, callerName: usersInRoom.get(socket.id) });
    });

    socket.on('webrtc-answer', (data) => {
        socket.to(data.target).emit('webrtc-answer', { caller: socket.id, sdp: data.sdp });
    });

    socket.on('webrtc-ice', (data) => {
        socket.to(data.target).emit('webrtc-ice', { caller: socket.id, candidate: data.candidate });
    });

    socket.on('stop-sharing', () => {
        socket.to('main-room').emit('user-stopped-sharing', socket.id);
    });

    socket.on('disconnect', () => {
        console.log(`🔴 Usuário saiu: ${socket.id}`);
        usersInRoom.delete(socket.id);
        
        io.to('main-room').emit('update-user-list', Array.from(usersInRoom.entries()).map(([id, name]) => ({ id, name })));
        socket.to('main-room').emit('user-disconnected', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`✅ Servidor rodando! Acesse: http://localhost:${PORT}`);
});