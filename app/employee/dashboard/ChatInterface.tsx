import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'

interface Message {
    id: string
    sender: string
    senderName: string
    role: 'admin' | 'employee'
    message: string
    timestamp: string
}

interface ChatInterfaceProps {
    username: string
    fullName: string
}

export default function ChatInterface({ username, fullName }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [newMessage, setNewMessage] = useState('')
    const [loading, setLoading] = useState(true)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Fetch messages
    const fetchMessages = async () => {
        try {
            const response = await fetch(`/api/chat/messages?username=${username}`)
            if (response.ok) {
                const data = await response.json()
                setMessages(data.messages || [])
            }
        } catch (error) {
            console.error('Failed to fetch messages:', error)
        } finally {
            setLoading(false)
        }
    }

    // Auto-scroll to bottom
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        fetchMessages()
        // Poll for new messages every 2 seconds
        const interval = setInterval(fetchMessages, 2000)
        return () => clearInterval(interval)
    }, [username])

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newMessage.trim()) return

        const messageText = newMessage.trim()
        setNewMessage('') // Clear input immediately for better UX

        try {
            const response = await fetch('/api/chat/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sender: username,
                    senderName: fullName,
                    role: 'employee',
                    message: messageText,
                }),
            })

            if (!response.ok) {
                toast.error('Failed to send message')
                setNewMessage(messageText) // Restore message on error
                return
            }

            // Immediately fetch to show the sent message
            await fetchMessages()
        } catch (error) {
            toast.error('Failed to send message')
            setNewMessage(messageText) // Restore message on error
        }
    }

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp)
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        })
    }

    return (
        <>
            <div className="flex-1 p-4 overflow-y-auto bg-neutral-50">
                {loading ? (
                    <div className="flex justify-center items-center h-full">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                    </div>
                ) : messages.length === 0 ? (
                    <p className="text-center text-neutral-500 mt-8">No messages yet. Say hello to the admin!</p>
                ) : (
                    <div className="space-y-3">
                        {messages.map((msg) => {
                            const isEmployee = msg.role === 'employee'
                            return (
                                <div
                                    key={msg.id}
                                    className={`flex ${isEmployee ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[75%] rounded-lg p-3 ${isEmployee
                                                ? 'bg-primary-600 text-white'
                                                : 'bg-white text-neutral-900 border border-neutral-200'
                                            }`}
                                    >
                                        <p className="text-sm font-medium mb-1">
                                            {isEmployee ? 'You' : msg.senderName}
                                        </p>
                                        <p className="text-sm break-words">{msg.message}</p>
                                        <p
                                            className={`text-xs mt-1 ${isEmployee ? 'text-primary-100' : 'text-neutral-500'
                                                }`}
                                        >
                                            {formatTime(msg.timestamp)}
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>
            <form onSubmit={handleSendMessage} className="p-4 border-t border-neutral-200 bg-white">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="input flex-1"
                        maxLength={500}
                    />
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={!newMessage.trim()}
                    >
                        Send
                    </button>
                </div>
            </form>
        </>
    )
}
