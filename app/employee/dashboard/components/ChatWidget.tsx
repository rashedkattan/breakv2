'use client'

import { useState, useEffect, useRef } from 'react'
import { useChatPolling } from '@/app/hooks/useChatPolling'
import { useSoundNotification } from '@/app/hooks/useSoundNotification'

interface ChatWidgetProps {
    username: string
    fullName: string
}

export default function ChatWidget({ username, fullName }: ChatWidgetProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [messageInput, setMessageInput] = useState('')
    const [isSending, setIsSending] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)
    const { playNotification } = useSoundNotification()

    const { messages, loading, hasNewMessages, markAsRead, sendMessage } = useChatPolling({
        username,
        pollingInterval: 1000, // 1 second for instant responses
        enabled: true
    })

    // Scroll to bottom when messages change
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
        }
    }, [messages])

    // Play notification sound when new messages arrive (only if chat is closed)
    useEffect(() => {
        if (hasNewMessages && !isOpen) {
            playNotification()
        }
    }, [hasNewMessages, isOpen, playNotification])

    // Mark messages as read when opening chat
    useEffect(() => {
        if (isOpen && hasNewMessages) {
            markAsRead()
        }
    }, [isOpen, hasNewMessages, markAsRead])

    const handleSendMessage = async () => {
        if (!messageInput.trim() || isSending) return;

        setIsSending(true);
        const success = await sendMessage(messageInput.trim(), fullName, 'employee', 'admin');

        if (success) {
            setMessageInput('');
            window.toast && window.toast('Message sent!', { type: 'success' });
        } else {
            window.toast && window.toast('Failed to send message. Please try again.', { type: 'error' });
        }
        setIsSending(false);
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSendMessage()
        }
    }

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp)
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    return (
        <>
            {/* Floating Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 z-50 bg-primary-600 hover:bg-primary-700 text-white rounded-full p-4 shadow-lg transition-all duration-200 hover:scale-110"
                aria-label={isOpen ? "Close chat" : "Open chat"}
                tabIndex={0}
                onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') setIsOpen(!isOpen);
                }}
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>

                {/* Unread Badge */}
                {hasNewMessages && !isOpen && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center" aria-label="Unread messages">
                        !
                    </span>
                )}
            </button>

            {/* Chat Panel */}
            {isOpen && (
                <div className="fixed bottom-24 right-6 z-50 w-96 h-[500px] bg-white dark:bg-neutral-900 rounded-lg shadow-2xl flex flex-col overflow-hidden border border-neutral-200 dark:border-neutral-700" role="dialog" aria-modal="true" aria-label="Chat panel">
                    {/* Header */}
                    <div className="bg-primary-600 text-white px-4 py-3 flex items-center justify-between">
                        <div>
                            <h3 className="font-semibold">Chat with Admin</h3>
                            <p className="text-xs text-primary-100">Online</p>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-white hover:text-primary-100 transition-colors"
                            aria-label="Close chat"
                            tabIndex={0}
                            onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') setIsOpen(false);
                            }}
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50 dark:bg-neutral-800">
                        {loading ? (
                            <div className="flex items-center justify-center h-full">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                            </div>
                        ) : messages.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-center">
                                <div>
                                    <svg className="w-12 h-12 text-neutral-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                    </svg>
                                    <p className="text-neutral-500 text-sm">No messages yet</p>
                                    <p className="text-neutral-400 text-xs mt-1">Send a message to start chatting</p>
                                </div>
                            </div>
                        ) : (
                            <>
                                {messages.map((msg) => {
                                    const isOwnMessage = msg.sender === username
                                    return (
                                        <div
                                            key={msg.id}
                                            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div className={`max-w-[75%] ${isOwnMessage ? '' : 'space-y-1'}`}>
                                                {!isOwnMessage && (
                                                    <div className="text-xs text-neutral-500 font-medium px-1">Admin</div>
                                                )}
                                                <div
                                                    className={`rounded-lg px-3 py-2 ${isOwnMessage
                                                        ? 'bg-primary-600 text-white'
                                                        : 'bg-white text-neutral-900 border border-neutral-200'
                                                        }`}
                                                >
                                                    <p className="text-sm break-words">{msg.message}</p>
                                                    <p className={`text-xs mt-1 ${isOwnMessage ? 'text-primary-100' : 'text-neutral-400'}`}>
                                                        {formatTime(msg.timestamp)}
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

                    {/* Input Area */}
                    <div className="border-t border-neutral-200 dark:border-neutral-700 p-4 bg-white dark:bg-neutral-900">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Type a message..."
                                className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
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
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
