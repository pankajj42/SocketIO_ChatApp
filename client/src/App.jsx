import JoinChatForm from "./components/JoinChatForm/JoinChatForm";
import ChatWindow from "./components/ChatWindow/ChatWindow";
import { useEffect, useState } from "react";
import io from "socket.io-client";

//Initializing the connection
const socket = io("http://localhost:3003");

function App() {
	const [isInRoom, setIsInRoom] = useState(false);
	const [username, setUsername] = useState("");
	const [roomId, setRoomId] = useState("");
	const [error, setError] = useState("");

	useEffect(() => {
		socket.on("connect", () => {
			console.log("Socket connection has been established");
		});

		// server notifying that the user has joined the room
		// or set the error if the username is already taken in the room
		let timer;
		socket.on("joined_room", ({ error }) => {
			if (error) {
				setError(error);
				timer = setTimeout(() => {
					setError("");
				}, 3000);
				setUsername("");
				setIsInRoom(false);
			} else {
				setIsInRoom(true);
			}
		});

		// Cleanup function to remove listeners
		return () => {
			socket.off("connect");
			socket.off("joined_room");
			clearTimeout(timer);
		};
	}, []);

	const handleJoinRoom = (info) => {
		socket.emit("user_join_room", info);
	};

	return (
		<div>
			{isInRoom ? (
				<ChatWindow
					username={username}
					roomId={roomId}
					socket={socket}
				/>
			) : (
				<JoinChatForm
					onJoin={handleJoinRoom}
					setUsername={setUsername}
					setRoomId={setRoomId}
					username={username}
					roomId={roomId}
					error={error}
				/>
			)}
		</div>
	);
}

export default App;
