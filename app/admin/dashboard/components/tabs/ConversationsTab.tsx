'use client'

import { useState, useEffect, useRef } from 'react'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'

interface Conversation {
    username: string
    fullName: string
    lastMessage: string
    lastTimestamp: string
}

interface ChatMessage {
    id: string
    sender: string
    senderName: string
    role: 'admin' | 'employee'
    message: string
    timestamp: string
}

export default function ConversationsTab() {
    const [conversations, setConversations] = useState<Conversation[]>([])
    const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null)
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [messageInput, setMessageInput] = useState('')
    const [loading, setLoading] = useState(true)
    const [isSending, setIsSending] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const { playNotification } = useSoundNotification()
    const lastMessageCountRef = useRef<number>(0)

    // Fetch conversations list
    useEffect(() => {
        fetchConversations()
        const interval = setInterval(fetchConversations, 1000) // 1 second for instant updates
        return () => clearInterval(interval)
    }, [])

    // Fetch messages for selected employee
    useEffect(() => {
        if (selectedEmployee) {
            fetchMessages(selectedEmployee)
            const interval = setInterval(() => fetchMessages(selectedEmployee), 1000) // 1 second for instant updates
            return () => clearInterval(interval)
        }
    }, [selectedEmployee])

    // Auto-scroll to bottom
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
        }
    }, [messages])

    // Play notification sound when new messages arrive
    useEffect(() => {
        if (messages.length > lastMessageCountRef.current && lastMessageCountRef.current > 0) {
            playNotification()
        }
        lastMessageCountRef.current = messages.length
    }, [messages.length, playNotification])

    const fetchConversations = async () => {
        try {
            const response = await fetch('/api/chat/conversations')
            if (response.ok) {
                const data = await response.json()
                setConversations(data.conversations || [])
            }
            setLoading(false)
        } catch (error) {
            console.error('Error fetching conversations:', error)
            setLoading(false)
        }
    }

    const fetchMessages = async (username: string) => {
        try {
            const response = await fetch(`/api/chat/messages?username=${username}`)
            if (response.ok) {
                const data = await response.json()
                setMessages(data.messages || [])
            }
        } catch (error) {
            console.error('Error fetching messages:', error)
        }
    }

    const handleSendMessage = async () => {
        if (!messageInput.trim() || !selectedEmployee || isSending) return

        setIsSending(true)
        try {
            const response = await fetch('/api/chat/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sender: 'admin',
                    senderName: 'Admin',
                    recipient: selectedEmployee,
                    role: 'admin',
                    message: messageInput.trim()
                })
            })

            if (response.ok) {
                setMessageInput('')
                await fetchMessages(selectedEmployee)
            }
        } catch (error) {
            console.error('Error sending message:', error)
        }
        setIsSending(false)
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendMessage()
        }
    }

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffMins = Math.floor(diffMs / 60000)

        if (diffMins < 1) return 'Just now'
        if (diffMins < 60) return `${diffMins}m ago`

        const diffHours = Math.floor(diffMins / 60)
        if (diffHours < 24) return `${diffHours}h ago`

        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }

    const formatMessageTime = (timestamp: string) => {
        const date = new Date(timestamp)
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-50">Employee Messages</h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">Private conversations with employees</p>
            </div>

            {/* Two-column layout */}
            <div className="grid grid-cols-3 gap-6 h-[600px]">
                {/* Left: Conversations List */}
                <div className="col-span-1 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden flex flex-col">
                    <div className="bg-neutral-50 dark:bg-neutral-900/50 px-4 py-3 border-b border-neutral-200 dark:border-neutral-700">
                        <h3 className="font-semibold text-neutral-900 dark:text-neutral-50">Conversations</h3>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{conversations.length} total</p>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {conversations.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-center p-4">
                                <div>
                                    <svg className="w-12 h-12 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                    </svg>
                                    <p className="text-neutral-500 dark:text-neutral-400 text-sm">No conversations yet</p>
                                </div>
                            </div>
                        ) : (
                            conversations.map((conv) => (
                                <button
                                    key={conv.username}
                                    onClick={() => setSelectedEmployee(conv.username)}
                                    className={`w-full text-left px-4 py-3 border-b border-neutral-100 dark:border-neutral-700 transition-colors ${selectedEmployee === conv.username
                                        ? 'bg-primary-50 dark:bg-primary-900/30 border-l-4 border-l-primary-600'
                                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-700/50'
                                        }`}
                                >
                                    <div className="flex justify-between items-start mb-1">
                                        <div className="font-medium text-neutral-900 dark:text-neutral-50">{conv.fullName}</div>
                                        <div className="text-xs text-neutral-400 dark:text-neutral-500">{formatTime(conv.lastTimestamp)}</div>
                                    </div>
                                    <div className="text-xs text-neutral-500 dark:text-neutral-400">@{conv.username}</div>
                                    <div className="text-sm text-neutral-600 dark:text-neutral-300 mt-1 truncate">{conv.lastMessage}</div>
                                </button>
                            ))
                        )}
                    </div>
                </div>

                {/* Right: Message View */}
                <div className="col-span-2 bg-white dark:bg-neutral-800 rounded-lg border border-neutral-200 dark:border-neutral-700 overflow-hidden flex flex-col">
                    {selectedEmployee ? (
                        <>
                            {/* Header */}
                            <div className="bg-primary-600 text-white px-4 py-3 border-b border-primary-700 dark:border-primary-800">
                                <div className="font-semibold text-white">
                                    {conversations.find(c => c.username === selectedEmployee)?.fullName || selectedEmployee}
                                </div>
                                <div className="text-xs text-primary-100">@{selectedEmployee}</div>
                            </div>

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50 dark:bg-neutral-900/50">
                                {messages.length === 0 ? (
                                    <div className="flex items-center justify-center h-full text-center">
                                        <div>
                                            <p className="text-neutral-500 dark:text-neutral-400 text-sm">No messages yet</p>
                                            <p className="text-neutral-400 dark:text-neutral-500 text-xs mt-1">Start the conversation</p>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {messages.map((msg) => {
                                            const isAdmin = msg.role === 'admin'
                                            return (
                                                <div
                                                    key={msg.id}
                                                    className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div className={`max-w-[75%] ${!isAdmin ? 'space-y-1' : ''}`}>
                                                        {!isAdmin && (
                                                            <div className="text-xs text-neutral-500 dark:text-neutral-400 font-medium px-1">
                                                                {msg.senderName}
                                                            </div>
                                                        )}
                                                        <div
                                                            className={`rounded-lg px-3 py-2 ${isAdmin
                                                                ? 'bg-primary-600 text-white'
                                                                : 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-50 border border-neutral-200 dark:border-neutral-600'
                                                                }`}
                                                        >
                                                            <p className="text-sm break-words">{msg.message}</p>
                                                            <p className={`text-xs mt-1 ${isAdmin ? 'text-primary-100' : 'text-neutral-400 dark:text-neutral-500'}`}>
                                                                {formatMessageTime(msg.timestamp)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                        <div ref={messagesEndRef} />
                                    </>
                                )}
                            </div>

                            {/* Input */}
                            <div className="border-t border-neutral-200 dark:border-neutral-700 p-4 bg-white dark:bg-neutral-800">
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={messageInput}
                                        onChange={(e) => setMessageInput(e.target.value)}
                                        onKeyPress={handleKeyPress}
                                        placeholder="Type a message..."
                                        className="flex-1 px-3 py-2 border border-neutral-300 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm dark:bg-neutral-900 dark:text-neutral-50"
                                        disabled={isSending}
                                    />
                                    <button
                                        onClick={handleSendMessage}
                                        disabled={!messageInput.trim() || isSending}
                                        className="bg-primary-600 hover:bg-primary-700 disabled:bg-neutral-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-1"
                                    >
                                        {isSending ? (
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        ) : (
                                            <>
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                </svg>
                                                Send
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center justify-center h-full text-center">
                            <div>
                                <svg className="w-16 h-16 text-neutral-300 dark:text-neutral-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <p className="text-neutral-500 dark:text-neutral-400 text-lg font-medium">Select a conversation</p>
                                <p className="text-neutral-400 dark:text-neutral-500 text-sm mt-1">Choose an employee from the list to view messages</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
