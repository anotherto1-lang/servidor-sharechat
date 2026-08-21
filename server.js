const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");

// A SOLUÇÃO: Liberando o CORS para o Electron (arquivos .exe) conseguir conectar!
const io = new Server(server, {
  cors: {
    origin: "*", // O "*" significa que permite conexão de qualquer lugar
    methods: ["GET", "POST"]
  }
});

let users = [];

io.on('connection', (socket) => {
  
  socket.on('join-room', (name) => {
    const user = { id: socket.id, name: name };
    users.push(user);
    io.emit('update-users', users);
  });

  socket.on('chat-message', (data) => {
    io.emit('chat-message', data);
  });

  // Sinalização de Vídeo (WebRTC)
  socket.on('start-share', () => {
    socket.broadcast.emit('user-started-share', socket.id);
  });

  socket.on('stop-share', () => {
    socket.broadcast.emit('user-stopped-share', socket.id);
  });

  socket.on('offer', (data) => {
    socket.to(data.target).emit('offer', { sender: socket.id, offer: data.offer });
  });

  socket.on('answer', (data) => {
    socket.to(data.target).emit('answer', { sender: socket.id, answer: data.answer });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.target).emit('ice-candidate', { sender: socket.id, candidate: data.candidate });
  });

  socket.on('disconnect', () => {
    users = users.filter(u => u.id !== socket.id);
    io.emit('update-users', users);
    socket.broadcast.emit('user-stopped-share', socket.id); // Para o vídeo se o cara fechar o app
  });
});

// Usa a porta do Render ou 3000 por padrão
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
