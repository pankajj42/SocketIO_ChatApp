import { useEffect, useRef, useState } from "react";
import styles from "./ChatWindow.module.css";
import { getFormattedTime } from "../../utils";

const ChatWindow = ({ username, roomId, socket }) => {
	const [currentMessage, setCurrentMessage] = useState("");
	const [messages, setMessages] = useState([]);
	const [activityMsg, setActivityMsg] = useState("");
	const isInitialized = useRef(false);
	const typingTimerRef = useRef();
	const messagesEndRef = useRef(null);
	const [count, setCount] = useState(0);

	const appendMessages = (msg) => {
		setMessages((prevMessages) => [...prevMessages, msg]);
	};

	useEffect(() => {
		// Scroll to the bottom of the chat messages
		if (messagesEndRef.current) {
			messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
		}
	}, [messages]);

	useEffect(() => {
		// Welcome message
		if (!isInitialized.current) {
			appendMessages({
				id: "0",
				type: "notif",
				text: `You have joined the room ${roomId}`,
				time: getFormattedTime(),
			});
			isInitialized.current = true;
		}

		// receiving messages from the server
		socket.on("message", ({ id, username, text, type }) =>
			appendMessages({
				id,
				username,
				text,
				type,
				time: getFormattedTime(),
			})
		);

		// notifying server that the current user left
		const handleBeforeUnload = (event) => {
			socket.emit("user_left_room", { username, roomId });
		};
		window.addEventListener("beforeunload", handleBeforeUnload);

		// handling user typing activity
		socket.on("user_typing", (username) => {
			setActivityMsg(`${username} is typing...`);
			clearTimeout(typingTimerRef.current);
			typingTimerRef.current = setTimeout(() => setActivityMsg(""), 2000);
		});

		socket.on("update_count", ({ size }) => {
			setCount(size);
		});

		socket.emit("update_count", { roomId });

		// cleanup function to remove listeners
		return () => {
			socket.off("message");
			window.removeEventListener("beforeunload", handleBeforeUnload);
			socket.off("user_typing");
			clearTimeout(typingTimerRef.current);
			socket.off("update_count");
		};
	}, [username, roomId, socket]);

	const handleSendMessage = (e) => {
		e.preventDefault();
		socket.emit("send_message", {
			username,
			roomId,
			text: currentMessage,
		});
		setCurrentMessage("");
	};

	const handleInputChange = (e) => {
		const value = e.target.value;
		setCurrentMessage(value);
		socket.emit("user_typing", { username, roomId });
	};

	return (
		<div className={styles.chatContainer}>
			<div className={styles.chatHeader}>
				<h2>
					Room {roomId} ({count} members)
				</h2>
				<p>
					Welcome, <span>{username}</span>
				</p>
			</div>
			<div className={styles.chatMessages}>
				{messages.map((message) => {
					if (message.type == "notif") {
						return (
							<div key={message.id} className={styles.notif}>
								<div>{message.text}</div>
								<div className={styles.time}>
									{message.time}
								</div>
							</div>
						);
					} else {
						return (
							<div
								key={message.id}
								className={`${styles.chatMessage} ${
									message.username === username
										? styles.myMessage
										: styles.otherMessage
								}`}
							>
								<div className={styles.messageText}>
									<span className={styles.messageName}>
										{message.username}
									</span>
									<br />
									<span>{message.text}</span>
								</div>
								<div className={styles.time}>
									{message.time}
								</div>
							</div>
						);
					}
				})}
				<div ref={messagesEndRef} />
			</div>
			<div className={styles.activityText}>{activityMsg}</div>
			<form onSubmit={handleSendMessage} className={styles.messageForm}>
				<input
					type="text"
					placeholder="Type your message..."
					value={currentMessage}
					onChange={handleInputChange}
					className={styles.messageInput}
					required
				/>
				<button type="submit" className={styles.sendButton}>
					Send
				</button>
			</form>
		</div>
	);
};

export default ChatWindow;
