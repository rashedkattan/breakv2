import { useState } from 'react'

export type TabType =
    | 'employees'
    | 'queue'

    | 'status'
    | 'chat'
    | 'reports'
    | 'settings'

interface SidebarProps {
    activeTab: TabType
    onTabChange: (tab: TabType) => void
    collapsed: boolean
    onToggleCollapse: () => void
}

export default function Sidebar({ activeTab, onTabChange, collapsed, onToggleCollapse }: SidebarProps) {
    const getIcon = (tabId: TabType) => {
        const iconClass = "w-5 h-5"

        switch (tabId) {
            case 'employees':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                )
            case 'queue':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                )

            case 'status':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                )
            case 'chat':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                )
            case 'reports':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                    </svg>
                )
            case 'settings':
                return (
                    <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                )
            default:
                return null
        }
    }

    const tabs = [
        { id: 'employees' as TabType, label: 'Employees' },
        { id: 'queue' as TabType, label: 'Break Queue' },

        { id: 'status' as TabType, label: 'Live Status' },
        { id: 'chat' as TabType, label: 'Chat' },
        { id: 'reports' as TabType, label: 'Reports' },
        { id: 'settings' as TabType, label: 'Settings' },
    ]

    return (
        <aside
            className={`fixed left-0 top-0 h-screen bg-neutral-800 text-white transition-all duration-300 ease-in-out z-40 ${collapsed ? 'w-16' : 'w-64'
                }`}
        >
            {/* Header */}
            <div className="h-20 flex items-center justify-center px-4 border-b border-neutral-700">
                <div className="flex flex-col items-center gap-2">
                    <div className={`${collapsed ? 'w-10 h-10 p-1' : 'w-48 h-18 p-2'} flex items-center justify-center transition-all duration-300`}>
                        <img src="/logo.png" alt="Detroit Axle Logo" className="w-full h-full object-contain filter brightness-0 invert" />
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="py-4">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => onTabChange(tab.id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 transition-all ${activeTab === tab.id
                            ? 'bg-primary-600 text-white'
                            : 'text-neutral-300 hover:bg-neutral-700 hover:text-white'
                            }`}
                        title={collapsed ? tab.label : ''}
                    >
                        <span className="flex-shrink-0">{getIcon(tab.id)}</span>
                        {!collapsed && <span className="text-sm font-medium">{tab.label}</span>}
                    </button>
                ))}
            </nav>

            {/* Footer */}
            {!collapsed && (
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-700">
                    <p className="text-xs text-neutral-400 text-center">Admin Dashboard</p>
                </div>
            )}
        </aside>
    )
}
