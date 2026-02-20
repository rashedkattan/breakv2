'use client'

import { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'

interface Message {
    id: string
    sender: string
    senderName: string
    role: 'admin' | 'employee'
    message: string
    timestamp: string
}

interface Conversation {
    username: string
    fullName: string
    lastMessage: string
    lastTimestamp: string
}

export default function ChatTab() {
    const { user } = useAuthStore()
    const [conversations, setConversations] = useState<Conversation[]>([])
    const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null)
    const [messages, setMessages] = useState<Message[]>([])
    const [newMessage, setNewMessage] = useState('')
    const [loading, setLoading] = useState(true)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Fetch conversations
    const fetchConversations = async () => {
        try {
            const response = await fetch('/api/chat/conversations')
            if (response.ok) {
                const data = await response.json()
                setConversations(data.conversations || [])
            }
        } catch (error) {
            console.error('Failed to fetch conversations:', error)
        }
    }

    // Fetch messages for selected employee
    const fetchMessages = async () => {
        if (!selectedEmployee) return

        try {
            const response = await fetch(`/api/chat/messages?username=${selectedEmployee}`)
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
        fetchConversations()
        // Poll for new conversations every 3 seconds
        const interval = setInterval(fetchConversations, 3000)
        return () => clearInterval(interval)
    }, [])

    useEffect(() => {
        if (selectedEmployee) {
            setLoading(true)
            fetchMessages()
            // Poll for new messages every 2 seconds when a conversation is selected
            const interval = setInterval(fetchMessages, 2000)
            return () => clearInterval(interval)
        }
    }, [selectedEmployee])

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newMessage.trim() || !selectedEmployee) return

        const messageText = newMessage.trim()
        setNewMessage('') // Clear input immediately for better UX

        try {
            const response = await fetch('/api/chat/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sender: 'admin',
                    senderName: user?.fullName || 'Admin',
                    role: 'admin',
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

    const getSelectedConversation = () => {
        return conversations.find(c => c.username === selectedEmployee)
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Chat</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Communicate with employees</p>
            </div>

            <div className="grid grid-cols-3 gap-6 h-[600px]">
                {/* Conversations List */}
                <div className="card p-0 overflow-hidden dark:bg-neutral-800 dark:border-neutral-700">
                    <div className="p-4 border-b border-neutral-200 dark:border-neutral-700 bg-primary-50 dark:bg-primary-900/20">
                        <h3 className="font-semibold text-neutral-900 dark:text-neutral-50">Conversations</h3>
                        <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">{conversations.length} active</p>
                    </div>
                    <div className="overflow-y-auto h-full">
                        {conversations.length === 0 ? (
                            <div className="text-center py-12 text-neutral-500 dark:text-neutral-400 text-sm">
                                No conversations yet
                            </div>
                        ) : (
                            <div className="divide-y divide-neutral-200 dark:divide-neutral-700">
                                {conversations.map((conv) => (
                                    <button
                                        key={conv.username}
                                        onClick={() => setSelectedEmployee(conv.username)}
                                        className={`w-full p-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors ${selectedEmployee === conv.username ? 'bg-primary-50 dark:bg-primary-900/30 border-l-4 border-primary-600' : ''
                                            }`}
                                    >
                                        <div className="font-medium text-neutral-900 dark:text-neutral-50">{conv.fullName}</div>
                                        <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">@{conv.username}</div>
                                        <div className="text-xs text-neutral-400 dark:text-neutral-500 mt-1 truncate">
                                            {conv.lastMessage}
                                        </div>
                                        <div className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">
                                            {formatTime(conv.lastTimestamp)}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Chat Messages */}
                <div className="card p-0 col-span-2 flex flex-col dark:bg-neutral-800 dark:border-neutral-700">
                    <div className="p-4 border-b border-neutral-200 dark:border-neutral-700 bg-primary-50 dark:bg-primary-900/20">
                        <h3 className="font-semibold text-neutral-900 dark:text-neutral-50">
                            {selectedEmployee ? getSelectedConversation()?.fullName || selectedEmployee : 'Select a conversation'}
                        </h3>
                        {selectedEmployee && (
                            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1">@{selectedEmployee}</p>
                        )}
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 bg-neutral-50 dark:bg-neutral-900/50">
                        {!selectedEmployee ? (
                            <div className="text-center py-12 text-neutral-500 dark:text-neutral-400 text-sm">
                                Select an employee to start chatting
                            </div>
                        ) : loading ? (
                            <div className="flex justify-center items-center h-full">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="text-center py-12 text-neutral-500 dark:text-neutral-400 text-sm">
                                No messages yet
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {messages.map((msg) => {
                                    const isAdmin = msg.role === 'admin'
                                    return (
                                        <div
                                            key={msg.id}
                                            className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div
                                                className={`max-w-[75%] rounded-lg p-3 ${isAdmin
                                                    ? 'bg-primary-600 text-white'
                                                    : 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-600'
                                                    }`}
                                            >
                                                <p className="text-sm font-medium mb-1">
                                                    {isAdmin ? 'You' : msg.senderName}
                                                </p>
                                                <p className="text-sm break-words">{msg.message}</p>
                                                <p
                                                    className={`text-xs mt-1 ${isAdmin ? 'text-primary-100' : 'text-neutral-500 dark:text-neutral-400'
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

                    {selectedEmployee && (
                        <form onSubmit={handleSendMessage} className="p-4 border-t border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800">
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
                    )}
                </div>
            </div>
        </div>
    )
}
