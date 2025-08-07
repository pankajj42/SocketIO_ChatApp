import { Server } from "socket.io";
import express from "express";
import { v4 as generateUUID } from "uuid";

const app = express();

const PORT = process.env.PORT || 3003;

const httpServer = app.listen(PORT, () => {
	console.log(`Server is now listening to PORT ${PORT}`);
});

const io = new Server(httpServer, {
	cors: {
		origin: "*",
	},
});

const roomsMap = new Map();

io.on("connection", (socket) => {
	console.log(`User ${socket.id} connected`);

	const updateCount = (roomId) => {
		io.to(roomId).emit("update_count", {
			size: roomsMap.get(roomId).size,
		});
	};
	// handling a user joining a room
	socket.on("user_join_room", (data) => {
		const { roomId, username } = data || {};
		if (!roomsMap.has(roomId)) {
			roomsMap.set(roomId, new Set());
			console.log(`Room ${roomId} created`);
		}
		if (roomsMap.get(roomId).has(username)) {
			socket.emit("joined_room", {
				error: `Username ${username} is already in room ${roomId}`,
			});
			return;
		}

		roomsMap.get(roomId).add(username);
		socket.join(roomId);
		socket.emit("joined_room", {
			error: null,
		});

		socket.to(roomId).emit("message", {
			id: generateUUID(),
			username,
			text: `${username} has joined the room`,
			type: "notif",
		});

		console.log(`${username} has joined the room ${roomId}`);
		updateCount(roomId);
	});

	//handling a user leaving a room
	socket.on("user_left_room", ({ username, roomId }) => {
		roomsMap.get(roomId)?.delete(username);
		socket.leave(roomId);
		if (roomsMap.get(roomId)?.size === 0) {
			roomsMap.delete(roomId);
			console.log(`Room ${roomId} deleted`);
			return;
		}
		socket.to(roomId).emit("message", {
			id: generateUUID(),
			username,
			text: `${username} has left the room`,
			type: "notif",
		});
		console.log(`${username} has left the room ${roomId}`);
		updateCount(roomId);
	});

	// broadcast the message to everyone in the room
	socket.on("send_message", ({ username, roomId, text }) => {
		io.to(roomId).emit("message", {
			id: generateUUID(),
			username,
			text,
			type: "message",
		});
	});

	//handling activity detection
	socket.on("user_typing", ({ username, roomId }) => {
		socket.to(roomId).emit("user_typing", username);
	});

	// handling room size update
	socket.on("update_count", ({ roomId }) => {
		updateCount(roomId);
	});
});
