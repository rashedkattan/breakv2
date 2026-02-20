import { google } from 'googleapis'

export interface User {
    username: string
    fullName: string
    role: 'admin' | 'employee'
    passwordHash: string
    createdAt: string
}

export interface Employee {
    username: string
    fullName: string
    remainingTime: number // in minutes
    quickBreaksUsed: number
    regularBreaksUsed: number
    status: 'available' | 'in-queue' | 'in-break' | 'cooldown' | 'timed-out'
    lastBreakEnd: string | null
    backgroundUrl: string | null
}

export interface BreakRequest {
    id: string
    username: string
    fullName: string
    type: 'regular' | 'quick'
    duration: number // in minutes
    requestedAt: string
    position: number
}

export interface ChatMessage {
    id: string
    sender: string
    senderName: string
    recipient: string // Username of the recipient
    role: 'admin' | 'employee'
    message: string
    timestamp: string
}

export interface ActiveBreak {
    id: string
    username: string
    fullName: string
    breakMinutes: number
    startedAt: string
    endsAt: string
    elapsed: number
}

export interface BreakHistory {
    id: string
    username: string
    fullName: string
    breakMinutes: number
    startedAt: string
    endedAt: string
    actualDuration: number
    exceeded: boolean
    overtimeMinutes: number
    endedEarly: boolean
    extendedBy: number
    approvedBy: string
}

export interface DailyLog {
    date: string
    username: string
    fullName: string
    breakType: 'regular' | 'quick'
    duration: number
    timestamp: string
    status: 'approved' | 'rejected'
}

export interface SystemSettings {
    maintenanceMode: boolean
    quickBreaksEnabled: boolean
    playSounds: boolean
    globalCooldown: number
}

class GoogleSheetsClient {
    private sheets: any
    private spreadsheetId: string

    constructor() {
        const auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
                private_key: process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            },
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        })

        this.sheets = google.sheets({ version: 'v4', auth })
        this.spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID!
    }

    // Caching
    private cache: Map<string, { data: any, expiresAt: number }> = new Map()

    private async withCache<T>(key: string, fetcher: () => Promise<T>, ttlSeconds: number = 60): Promise<T> {
        const cached = this.cache.get(key)
        const now = Date.now()

        if (cached && cached.expiresAt > now) {
            return cached.data as T
        }

        const data = await fetcher()
        this.cache.set(key, { data, expiresAt: now + (ttlSeconds * 1000) })
        return data
    }

    private invalidateCache(key: string) {
        this.cache.delete(key)
    }

    private invalidateAll() {
        this.cache.clear()
    }

    // Initialize Google Sheets with proper headers
    async initializeSheets() {
        try {
            // Check if sheets exist, if not create them
            const sheetNames = ['Users', 'Employees', 'BreakQueue', 'ActiveBreaks', 'BreakHistory', 'QuickBreaks', 'ChatMessages', 'DailyLogs', 'Reports', 'Settings']

            for (const sheetName of sheetNames) {
                try {
                    await this.sheets.spreadsheets.values.get({
                        spreadsheetId: this.spreadsheetId,
                        range: `${sheetName}!A1`,
                    })
                } catch (error) {
                    // Sheet doesn't exist, create it
                    await this.createSheet(sheetName)
                }
            }

            // Set headers for each sheet
            await this.setHeaders()
        } catch (error) {
            console.error('Error initializing sheets:', error)
            throw error
        }
    }

    private async createSheet(sheetName: string) {
        // Remove local try-catch so failures propagate to caller
        await this.sheets.spreadsheets.batchUpdate({
            spreadsheetId: this.spreadsheetId,
            resource: {
                requests: [
                    {
                        addSheet: {
                            properties: {
                                title: sheetName,
                            },
                        },
                    },
                ],
            },
        })
    }

    private async setHeaders() {
        const headers = {
            Users: ['Username', 'Full Name', 'Role', 'Password Hash', 'Created At'],
            Employees: ['Username', 'Full Name', 'Remaining Time', 'Quick Breaks Used', 'Status', 'Last Break End', 'Background URL', 'Regular Breaks Used'],
            BreakQueue: ['ID', 'Username', 'Full Name', 'Type', 'Duration', 'Requested At', 'Position'],
            ActiveBreaks: ['ID', 'Username', 'Full Name', 'Break Minutes', 'Started At', 'Ends At', 'Elapsed'],
            BreakHistory: ['ID', 'Username', 'Full Name', 'Break Minutes', 'Started At', 'Ended At', 'Actual Duration', 'Exceeded', 'Overtime Minutes', 'Ended Early', 'Extended By', 'Approved By'],
            QuickBreaks: ['ID', 'Username', 'Full Name', 'Duration', 'Requested At', 'Status'],
            ChatMessages: ['ID', 'Sender', 'Sender Name', 'Recipient', 'Role', 'Message', 'Timestamp'],
            DailyLogs: ['Date', 'Username', 'Full Name', 'Break Type', 'Duration', 'Timestamp', 'Status'],
            Reports: ['Generated At', 'Report Type', 'Data'],
            Settings: ['Maintenance Mode', 'Quick Breaks Enabled', 'Play Sounds', 'Global Cooldown']
        }

        for (const [sheetName, headerRow] of Object.entries(headers)) {
            try {
                await this.sheets.spreadsheets.values.update({
                    spreadsheetId: this.spreadsheetId,
                    range: `${sheetName}!A1`,
                    valueInputOption: 'RAW',
                    resource: {
                        values: [headerRow],
                    },
                })
            } catch (error) {
                console.error(`Error setting headers for ${sheetName}:`, error)
            }
        }
    }

    // Users operations
    async getUsers(): Promise<User[]> {
        return this.withCache('users', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'Users!A2:E',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    username: row[0],
                    fullName: row[1],
                    role: row[2] as 'admin' | 'employee',
                    passwordHash: row[3],
                    createdAt: row[4],
                }))
            } catch (error) {
                console.error('Error getting users:', error)
                return []
            }
        })
    }

    async addUser(user: User): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'Users!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[user.username, user.fullName, user.role, user.passwordHash, user.createdAt]],
                },
            })
        } catch (error) {
            console.error('Error adding user:', error)
            throw error
        } finally {
            this.invalidateCache('users')
        }
    }

    async updateUser(username: string, updates: Partial<User>): Promise<void> {
        try {
            const users = await this.getUsers()
            const index = users.findIndex(u => u.username === username)

            if (index === -1) throw new Error('User not found')

            const user = { ...users[index], ...updates }
            const rowNumber = index + 2 // +2 because of header and 0-indexing

            await this.sheets.spreadsheets.values.update({
                spreadsheetId: this.spreadsheetId,
                range: `Users!A${rowNumber}:E${rowNumber}`,
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        user.username,
                        user.fullName,
                        user.role,
                        user.passwordHash,
                        user.createdAt,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error updating user:', error)
            throw error
        } finally {
            this.invalidateCache('users')
        }
    }

    // Employees operations
    async getEmployees(): Promise<Employee[]> {
        return this.withCache('employees', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'Employees!A2:H',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    username: row[0],
                    fullName: row[1],
                    remainingTime: parseInt(row[2]) || 60,
                    quickBreaksUsed: parseInt(row[3]) || 0,
                    status: (row[4] || 'available') as Employee['status'],
                    lastBreakEnd: row[5] || null,
                    backgroundUrl: row[6] || null,
                    regularBreaksUsed: parseInt(row[7]) || 0,
                }))
            } catch (error) {
                console.error('Error getting employees:', error)
                return []
            }
        })
    }

    async addEmployee(employee: Employee): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'Employees!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        employee.username,
                        employee.fullName,
                        employee.remainingTime,
                        employee.quickBreaksUsed,
                        employee.status,
                        employee.lastBreakEnd,
                        employee.backgroundUrl,
                        employee.regularBreaksUsed || 0,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error adding employee:', error)
            throw error
        } finally {
            this.invalidateCache('employees')
        }
    }

    async updateEmployee(username: string, updates: Partial<Employee>): Promise<void> {
        try {
            const employees = await this.getEmployees()
            const index = employees.findIndex(e => e.username === username)

            if (index === -1) throw new Error('Employee not found')

            const employee = { ...employees[index], ...updates }
            const rowNumber = index + 2 // +2 because of header and 0-indexing

            await this.sheets.spreadsheets.values.update({
                spreadsheetId: this.spreadsheetId,
                range: `Employees!A${rowNumber}:H${rowNumber}`,
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        employee.username,
                        employee.fullName,
                        employee.remainingTime,
                        employee.quickBreaksUsed,
                        employee.status,
                        employee.lastBreakEnd,
                        employee.backgroundUrl,
                        employee.regularBreaksUsed || 0,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error updating employee:', error)
            throw error
        } finally {
            this.invalidateCache('employees')
        }
    }

    async deleteEmployee(username: string): Promise<void> {
        try {
            const employees = await this.getEmployees()
            const index = employees.findIndex(e => e.username === username)

            if (index === -1) throw new Error('Employee not found')

            const rowNumber = index + 2

            await this.sheets.spreadsheets.batchUpdate({
                spreadsheetId: this.spreadsheetId,
                resource: {
                    requests: [
                        {
                            deleteDimension: {
                                range: {
                                    sheetId: await this.getSheetId('Employees'),
                                    dimension: 'ROWS',
                                    startIndex: rowNumber - 1,
                                    endIndex: rowNumber,
                                },
                            },
                        },
                    ],
                },
            })
        } catch (error) {
            console.error('Error deleting employee:', error)
            throw error
        } finally {
            this.invalidateCache('employees')
        }
    }

    // Break queue operations
    async getBreakQueue(): Promise<BreakRequest[]> {
        return this.withCache('breakQueue', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'BreakQueue!A2:G',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    id: row[0],
                    username: row[1],
                    fullName: row[2],
                    type: row[3] as 'regular' | 'quick',
                    duration: parseInt(row[4]),
                    requestedAt: row[5],
                    position: parseInt(row[6]),
                }))
            } catch (error) {
                console.error('Error getting break queue:', error)
                return []
            }
        })
    }

    async addToQueue(request: BreakRequest): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'BreakQueue!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        request.id,
                        request.username,
                        request.fullName,
                        request.type,
                        request.duration,
                        request.requestedAt,
                        request.position,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error adding to queue:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
        }
    }

    async clearBreakQueue(): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.clear({
                spreadsheetId: this.spreadsheetId,
                range: 'BreakQueue!A2:G',
            })
        } catch (error) {
            console.error('Error clearing break queue:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
        }
    }

    async reorderQueue(orderedIds: string[]): Promise<void> {
        try {
            const queue = await this.getBreakQueue()

            // Map current requests by ID
            const requestMap = new Map(queue.map(req => [req.id, req]))

            // Create new ordered list
            const newQueue = orderedIds
                .map((id, index) => {
                    const req = requestMap.get(id)
                    if (req) {
                        return { ...req, position: index + 1 }
                    }
                    return null
                })
                .filter((req): req is BreakRequest => req !== null)

            // Add any missing requests to the end
            queue.forEach(req => {
                if (!orderedIds.includes(req.id)) {
                    newQueue.push({ ...req, position: newQueue.length + 1 })
                }
            })

            // Clear and rewrite
            await this.clearBreakQueue()

            // Write back in chunks or all at once
            // Since we cleared, we need to add the header back? 
            // clearBreakQueue implementation clears A2:G, so header is safe.
            // But we need to use batchUpdate or append. 
            // Since we want to write a specific range, let's use append for simplicity loop
            // Or better, update the whole range A2:G{N}

            if (newQueue.length === 0) return

            const values = newQueue.map(req => [
                req.id,
                req.username,
                req.fullName,
                req.type,
                req.duration,
                req.requestedAt,
                req.position
            ])

            await this.sheets.spreadsheets.values.update({
                spreadsheetId: this.spreadsheetId,
                range: 'BreakQueue!A2',
                valueInputOption: 'RAW',
                resource: { values }
            })

        } catch (error) {
            console.error('Error reordering queue:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
        }
    }

    async approveBreak(requestId: string): Promise<void> {
        try {
            const queue = await this.getBreakQueue()
            const request = queue.find(req => req.id === requestId)
            if (!request) throw new Error('Request not found')

            // Add to Active Breaks
            const now = new Date()
            const activeBreak: ActiveBreak = {
                id: request.id,
                username: request.username,
                fullName: request.fullName,
                breakMinutes: request.duration,
                startedAt: now.toISOString(),
                endsAt: new Date(now.getTime() + request.duration * 60000).toISOString(),
                elapsed: 0
            }
            await this.addActiveBreak(activeBreak)

            // Remove from Queue
            await this.removeFromQueue(requestId)

            // Update Employee Status and Counts
            const employees = await this.getEmployees()
            const employee = employees.find(e => e.username === request.username)
            if (employee) {
                const updates: Partial<Employee> = {
                    status: 'in-break',
                    lastBreakEnd: null
                }

                if (request.type === 'quick') {
                    updates.quickBreaksUsed = (employee.quickBreaksUsed || 0) + 1
                } else {
                    updates.regularBreaksUsed = (employee.regularBreaksUsed || 0) + 1
                }

                await this.updateEmployee(request.username, updates)
            }

            // Log to Daily Logs
            const log: DailyLog = {
                date: now.toISOString().split('T')[0],
                username: request.username,
                fullName: request.fullName,
                breakType: request.type,
                duration: request.duration,
                timestamp: now.toISOString(),
                status: 'approved'
            }
            await this.addDailyLog(log)

        } catch (error) {
            console.error('Error approving break:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
            this.invalidateCache('activeBreaks')
            this.invalidateCache('employees')
            this.invalidateCache('dailyLogs')
        }
    }

    async rejectBreak(requestId: string): Promise<void> {
        try {
            const queue = await this.getBreakQueue()
            const request = queue.find(req => req.id === requestId)
            if (!request) throw new Error('Request not found')

            // Update Employee Status back to available
            await this.updateEmployee(request.username, {
                status: 'available'
            })

            // Remove from Queue
            await this.removeFromQueue(requestId)

            // Log rejection
            const now = new Date()
            const log: DailyLog = {
                date: now.toISOString().split('T')[0],
                username: request.username,
                fullName: request.fullName,
                breakType: request.type,
                duration: request.duration,
                timestamp: now.toISOString(),
                status: 'rejected'
            }
            await this.addDailyLog(log)

        } catch (error) {
            console.error('Error rejecting break:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
            this.invalidateCache('employees')
            this.invalidateCache('dailyLogs')
        }
    }

    async timeoutEmployee(username: string): Promise<void> {
        try {
            // Find active break to remove if exists
            const activeBreaks = await this.getActiveBreaks()
            const activeBreak = activeBreaks.find(b => b.username === username)

            if (activeBreak) {
                await this.removeActiveBreak(activeBreak.id)
                // Add to history as ended early/timed out?
                // For now just remove
            }

            // Update status to timed-out
            await this.updateEmployee(username, {
                status: 'timed-out'
            })

        } catch (error) {
            console.error('Error timing out employee:', error)
            throw error
        } finally {
            this.invalidateCache('activeBreaks')
            this.invalidateCache('employees')
        }
    }

    async removeCooldown(username: string): Promise<void> {
        try {
            // Update employee status from cooldown to available
            await this.updateEmployee(username, {
                status: 'available',
                lastBreakEnd: null // Clear cooldown timestamp
            })
        } catch (error) {
            console.error('Error removing cooldown:', error)
            throw error
        } finally {
            this.invalidateCache('employees')
        }
    }

    async adjustCooldown(username: string, newCooldownMinutes: number): Promise<void> {
        try {
            // Calculate new lastBreakEnd timestamp based on desired cooldown
            // If we want X minutes of cooldown remaining, set lastBreakEnd to (now - (30 - X))
            // Example: For 5 minutes remaining on a 30-min cooldown, set lastBreakEnd to 25 minutes ago
            const cooldownTotal = 30 // Standard cooldown in minutes
            const minutesElapsed = cooldownTotal - newCooldownMinutes
            const newLastBreakEnd = new Date(Date.now() - (minutesElapsed * 60000)).toISOString()

            await this.updateEmployee(username, {
                lastBreakEnd: newLastBreakEnd
            })
        } catch (error) {
            console.error('Error adjusting cooldown:', error)
            throw error
        } finally {
            this.invalidateCache('employees')
        }
    }


    async removeFromQueue(id: string): Promise<void> {
        try {
            const queue = await this.getBreakQueue()
            const index = queue.findIndex(item => item.id === id)

            if (index === -1) return

            const rowNumber = index + 2

            await this.sheets.spreadsheets.batchUpdate({
                spreadsheetId: this.spreadsheetId,
                resource: {
                    requests: [
                        {
                            deleteDimension: {
                                range: {
                                    sheetId: await this.getSheetId('BreakQueue'),
                                    dimension: 'ROWS',
                                    startIndex: rowNumber - 1,
                                    endIndex: rowNumber,
                                },
                            },
                        },
                    ],
                },
            })

            // Recalculate positions for remaining items
            await this.recalculateQueuePositions()
        } catch (error) {
            console.error('Error removing from queue:', error)
            throw error
        } finally {
            this.invalidateCache('breakQueue')
        }
    }

    async recalculateQueuePositions(): Promise<void> {
        try {
            // Invalidate cache first to ensure fresh fetch
            this.invalidateCache('breakQueue')

            const response = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: 'BreakQueue!A2:G',
            })

            const rows = response.data.values || []

            if (rows.length === 0) {
                // If queue is empty, just invalidate and return
                this.invalidateCache('breakQueue')
                return
            }

            // Update only the position column (column G) for all rows
            const updates = rows.map((row: any[], index: number) => ({
                range: `BreakQueue!G${index + 2}`, // +2 for header and 1-indexing
                values: [[index + 1]], // Position is 1-indexed
            }))

            await this.sheets.spreadsheets.values.batchUpdate({
                spreadsheetId: this.spreadsheetId,
                resource: {
                    data: updates,
                    valueInputOption: 'RAW',
                },
            })

            // CRITICAL: Invalidate cache and immediately repopulate with fresh data
            // This ensures the next my-status call gets the updated positions
            this.invalidateCache('breakQueue')

            // Force cache refresh with updated data
            await this.getBreakQueue()
        } catch (error) {
            console.error('Error recalculating queue positions:', error)
            throw error
        }
    }

    async getQuickBreakRequests(): Promise<BreakRequest[]> {
        return this.withCache('quickBreaks', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'QuickBreaks!A2:F',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    id: row[0],
                    username: row[1],
                    fullName: row[2],
                    type: 'quick',
                    duration: parseInt(row[3]),
                    requestedAt: row[4],
                    position: 0, // Quick breaks don't have a queue position in the same way
                    status: row[5],
                }))
            } catch (error) {
                console.error('Error getting quick break requests:', error)
                return []
            }
        })
    }

    // Chat operations
    async getChatMessages(limit: number = 100): Promise<ChatMessage[]> {
        return this.withCache('chatMessages', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'ChatMessages!A2:G',
                })

                const rows = response.data.values || []
                const messages = rows.map((row: any[]) => ({
                    id: row[0],
                    sender: row[1],
                    senderName: row[2],
                    recipient: row[3],
                    role: row[4] as 'admin' | 'employee',
                    message: row[5],
                    timestamp: row[6],
                }))

                return messages.slice(-limit)
            } catch (error) {
                console.error('Error getting chat messages:', error)
                return []
            }
        }, 5) // Shorter cache for chat
    }

    async addChatMessage(message: ChatMessage): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'ChatMessages!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        message.id,
                        message.sender,
                        message.senderName,
                        message.recipient,
                        message.role,
                        message.message,
                        message.timestamp,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error adding chat message:', error)
            throw error
        } finally {
            this.invalidateCache('chatMessages')
        }
    }

    // Active breaks operations
    async getActiveBreaks(): Promise<ActiveBreak[]> {
        // Lower TTL to 5 seconds for near-real-time updates
        return this.withCache('activeBreaks', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'ActiveBreaks!A2:G',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    id: row[0],
                    username: row[1],
                    fullName: row[2],
                    breakMinutes: parseInt(row[3]),
                    startedAt: row[4],
                    endsAt: row[5],
                    elapsed: parseInt(row[6]) || 0,
                }))
            } catch (error) {
                console.error('Error getting active breaks:', error)
                return []
            }
        })
    }

    async addActiveBreak(activeBreak: ActiveBreak): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'ActiveBreaks!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        activeBreak.id,
                        activeBreak.username,
                        activeBreak.fullName,
                        activeBreak.breakMinutes,
                        activeBreak.startedAt,
                        activeBreak.endsAt,
                        activeBreak.elapsed,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error adding active break:', error)
            throw error
        } finally {
            this.invalidateCache('activeBreaks')
        }
    }

    async removeActiveBreak(id: string): Promise<void> {
        try {
            const breaks = await this.getActiveBreaks()
            const index = breaks.findIndex(b => b.id === id)

            if (index === -1) return

            const rowNumber = index + 2

            await this.sheets.spreadsheets.batchUpdate({
                spreadsheetId: this.spreadsheetId,
                resource: {
                    requests: [
                        {
                            deleteDimension: {
                                range: {
                                    sheetId: await this.getSheetId('ActiveBreaks'),
                                    dimension: 'ROWS',
                                    startIndex: rowNumber - 1,
                                    endIndex: rowNumber,
                                },
                            },
                        },
                    ],
                },
            })
        } catch (error) {
            console.error('Error removing active break:', error)
            throw error
        } finally {
            this.invalidateCache('activeBreaks')
        }
    }
    async extendActiveBreak(id: string, minutes: number): Promise<void> {
        try {
            const breaks = await this.getActiveBreaks()
            const index = breaks.findIndex(b => b.id === id)

            if (index === -1) throw new Error('Active break not found')

            const activeBreak = breaks[index]
            const newDuration = activeBreak.breakMinutes + minutes
            const newEndsAt = new Date(new Date(activeBreak.endsAt).getTime() + minutes * 60000).toISOString()

            // Update in sheet
            const rowNumber = index + 2
            await this.sheets.spreadsheets.values.update({
                spreadsheetId: this.spreadsheetId,
                range: `ActiveBreaks!D${rowNumber}:F${rowNumber}`, // Update Minutes (D), Started (E - skip), Ends (F)
                // Actually we just want to update D (Minutes) and F (EndsAt). E (StartedAt) shouldn't change.
                // But range update is contiguous. So we re-send StartedAt.
                valueInputOption: 'RAW',
                resource: {
                    values: [[newDuration, activeBreak.startedAt, newEndsAt]]
                }
            })

        } catch (error) {
            console.error('Error extending active break:', error)
            throw error
        } finally {
            this.invalidateCache('activeBreaks')
        }
    }

    // Break history operations
    async addBreakHistory(history: BreakHistory): Promise<void> {
        await this.withCache('breakHistory', async () => {
            try {
                await this.sheets.spreadsheets.values.append({
                    spreadsheetId: this.spreadsheetId,
                    range: 'BreakHistory!A2',
                    valueInputOption: 'RAW',
                    resource: {
                        values: [[
                            history.id,
                            history.username,
                            history.fullName,
                            history.breakMinutes,
                            history.startedAt,
                            history.endedAt,
                            history.actualDuration,
                            history.exceeded,
                            history.overtimeMinutes,
                            history.endedEarly,
                            history.extendedBy,
                            history.approvedBy,
                        ]],
                    },
                })
            } catch (error) {
                console.error('Error adding break history:', error)
                throw error
            }
        }, 0) // No caching for write
        this.invalidateCache('breakHistory')
    }

    async getBreakHistory(username?: string): Promise<BreakHistory[]> {
        // We use a different cache key if filtering by username appropriately, 
        // OR we just cache the full list and filter in memory? 
        // Since we are doing memory filter in the original code, let's cache full list.
        const allHistory = await this.withCache('breakHistory', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'BreakHistory!A2:L',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    id: row[0],
                    username: row[1],
                    fullName: row[2],
                    breakMinutes: parseInt(row[3]),
                    startedAt: row[4],
                    endedAt: row[5],
                    actualDuration: parseInt(row[6]) || 0,
                    exceeded: row[7] === 'TRUE' || row[7] === true,
                    overtimeMinutes: parseInt(row[8]) || 0,
                    endedEarly: row[9] === 'TRUE' || row[9] === true,
                    extendedBy: parseInt(row[10]) || 0,
                    approvedBy: row[11],
                }))
            } catch (error) {
                console.error('Error getting break history:', error)
                return []
            }
        })

        if (username) {
            return allHistory.filter((h: BreakHistory) => h.username === username)
        }
        return allHistory
    }

    // Daily logs
    async addDailyLog(log: DailyLog): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.append({
                spreadsheetId: this.spreadsheetId,
                range: 'DailyLogs!A2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        log.date,
                        log.username,
                        log.fullName,
                        log.breakType,
                        log.duration,
                        log.timestamp,
                        log.status,
                    ]],
                },
            })
        } catch (error) {
            console.error('Error adding daily log:', error)
            throw error
        } finally {
            this.invalidateCache('dailyLogs')
        }
    }

    async getDailyLogs(startDate?: string, endDate?: string): Promise<DailyLog[]> {
        const allLogs = await this.withCache('dailyLogs', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'DailyLogs!A2:G',
                })

                const rows = response.data.values || []
                return rows.map((row: any[]) => ({
                    date: row[0],
                    username: row[1],
                    fullName: row[2],
                    breakType: row[3] as 'regular' | 'quick',
                    duration: parseInt(row[4]),
                    timestamp: row[5],
                    status: row[6] as 'approved' | 'rejected',
                }))
            } catch (error) {
                console.error('Error getting daily logs:', error)
                return []
            }
        })

        if (startDate && endDate) {
            return allLogs.filter((log: DailyLog) => log.date >= startDate && log.date <= endDate)
        }
        return allLogs
    }

    // Helper methods
    private async getSheetId(sheetName: string): Promise<number> {
        try {
            const response = await this.sheets.spreadsheets.get({
                spreadsheetId: this.spreadsheetId,
            })

            const sheet = response.data.sheets.find(
                (s: any) => s.properties.title === sheetName
            )

            if (!sheet) return null as any

            return sheet.properties.sheetId
        } catch (error) {
            // console.error('Error getting sheet ID:', error)
            return null as any
        }
    }

    // Settings operations
    async getSettings(): Promise<SystemSettings> {
        return this.withCache('settings', async () => {
            try {
                const response = await this.sheets.spreadsheets.values.get({
                    spreadsheetId: this.spreadsheetId,
                    range: 'Settings!A2:D2',
                })

                const row = response.data.values?.[0]
                if (!row || row.length === 0) {
                    // Default settings if row is empty
                    return {
                        maintenanceMode: false,
                        quickBreaksEnabled: true,
                        playSounds: true,
                        globalCooldown: 30
                    }
                }

                return {
                    maintenanceMode: row[0] === 'TRUE' || row[0] === 'true',
                    quickBreaksEnabled: row[1] === 'TRUE' || row[1] === 'true',
                    playSounds: row[2] === 'TRUE' || row[2] === 'true',
                    globalCooldown: parseInt(row[3]) || 30
                }
            } catch (error: any) {
                console.error('[GoogleSheetsClient] Error getting settings:', error.message || error)

                // Return default settings on error
                return {
                    maintenanceMode: false,
                    quickBreaksEnabled: true,
                    playSounds: true,
                    globalCooldown: 30
                }
            }
        })
    }

    async updateSettings(settings: Partial<SystemSettings>): Promise<void> {
        try {
            const current = await this.getSettings()
            const updated = { ...current, ...settings }

            await this.sheets.spreadsheets.values.update({
                spreadsheetId: this.spreadsheetId,
                range: 'Settings!A2:D2',
                valueInputOption: 'RAW',
                resource: {
                    values: [[
                        updated.maintenanceMode,
                        updated.quickBreaksEnabled,
                        updated.playSounds,
                        updated.globalCooldown
                    ]],
                },
            })
        } catch (error: any) {
            console.error('Error updating settings:', error)

            // If it failed because of missing sheet, try initializing and then update again
            if (error.code === 400 || error.message?.includes('not found')) {
                try {
                    await this.initializeSheets()
                    // Retry once
                    const current = await this.getSettings()
                    const updated = { ...current, ...settings }
                    await this.sheets.spreadsheets.values.update({
                        spreadsheetId: this.spreadsheetId,
                        range: 'Settings!A2:D2',
                        valueInputOption: 'RAW',
                        resource: {
                            values: [[
                                updated.maintenanceMode,
                                updated.quickBreaksEnabled,
                                updated.playSounds,
                                updated.globalCooldown
                            ]],
                        },
                    })
                    return // Success on retry
                } catch (retryError) {
                    console.error('Retry update settings failed:', retryError)
                    throw retryError
                }
            }
            throw error
        } finally {
            this.invalidateCache('settings')
        }
    }

    // System Reset
    async resetAllBreakData(): Promise<void> {
        try {
            // 1. Reset all employees
            const employees = await this.getEmployees()
            const updates = employees.map((emp, index) => ({
                range: `Employees!C${index + 2}:H${index + 2}`, // Remaining, Quick, Status, LastEnd, BG, Regular
                // We need to map positions correctly.
                // C: Remaining Time (60)
                // D: Quick Breaks Used (0)
                // E: Status ('available')
                // F: Last Break End (keep null? or reset to null. below code resets it separatedly. let's include it here)
                // Actually existing code resets C:E, then F separately.
                // Let's reset C:E AND H. They are not contiguous if F and G are in between.
                // We can just use updateEmployee or batch update specific cells.

                // Let's simplify and update the whole row chunks or C, D, E...
                // Only reset: Remaining=60, Quick=0, status=available, Regular=0.
                // LastBreakEnd is reset separately (F). BG (G) is kept.

                // Construct batch updates for non-contiguous ranges?
                // Or just loop updateEmployee? No, slow.

                // Let's update C:E (Remaining, Quick, Status)
                // And H (Regular)

                // Wait, batchUpdate allows multiple ranges.
            }))

            // To be safe and clean, let's just construct the values for C, D, E.
            const resetMainUpdates = employees.map((emp, index) => ({
                range: `Employees!C${index + 2}:E${index + 2}`,
                values: [[60, 0, 'available']]
            }))

            // And H separately
            const resetRegularUpdates = employees.map((emp, index) => ({
                range: `Employees!H${index + 2}`,
                values: [[0]]
            }))

            const allUpdates = [...resetMainUpdates, ...resetRegularUpdates]

            if (allUpdates.length > 0) {
                await this.sheets.spreadsheets.values.batchUpdate({
                    spreadsheetId: this.spreadsheetId,
                    resource: {
                        data: allUpdates,
                        valueInputOption: 'RAW',
                    },
                })
            }

            // 2. Clear BreakQueue
            await this.clearBreakQueue()

            // 3. Clear ActiveBreaks
            await this.sheets.spreadsheets.values.clear({
                spreadsheetId: this.spreadsheetId,
                range: 'ActiveBreaks!A2:G',
            })

            // 4. Update all employees to clear lastBreakEnd (cooldown)
            const clearCooldownUpdates = employees.map((emp, index) => ({
                range: `Employees!F${index + 2}`, // lastBreakEnd
                values: [[null]]
            }))

            if (clearCooldownUpdates.length > 0) {
                await this.sheets.spreadsheets.values.batchUpdate({
                    spreadsheetId: this.spreadsheetId,
                    resource: {
                        data: clearCooldownUpdates,
                        valueInputOption: 'RAW',
                    },
                })
            }

        } catch (error) {
            console.error('Error resetting system data:', error)
            throw error
        } finally {
            this.invalidateAll()
        }
    }
    // Sync Daily Stats
    async syncDailyStats(stats: any[]): Promise<void> {
        console.log('[Sheets] syncDailyStats called with', stats.length, 'records')
        await this.withCache('dailyStats', async () => {
            try {
                // Ensure sheet exists
                try {
                    await this.getSheetId('DailyStats')
                } catch {
                    await this.createSheet('DailyStats')
                    // Add headers
                    await this.sheets.spreadsheets.values.update({
                        spreadsheetId: this.spreadsheetId,
                        range: 'DailyStats!A1:H1',
                        valueInputOption: 'RAW',
                        resource: {
                            values: [['Date', 'Username', 'Full Name', 'Allowance', 'Total Used', 'Remaining', 'Exceeded', 'Last Updated']]
                        }
                    })
                }

                const timestamp = new Date().toLocaleString()
                const date = new Date().toLocaleDateString()

                const rows = stats.map(s => [
                    date,
                    s.username,
                    s.fullName,
                    s.allowance,
                    s.totalUsed,
                    s.remainingCalculated,
                    s.totalExceeded,
                    timestamp
                ])

                // Clear existing data (overwrite A2:H)
                try {
                    await this.sheets.spreadsheets.values.clear({
                        spreadsheetId: this.spreadsheetId,
                        range: 'DailyStats!A2:H'
                    })
                } catch (clearErr) {
                    console.error('Clear failed:', clearErr)
                    throw new Error(`Clear failed on range DailyStats!A2:H. Sheet might be missing? Original: ${clearErr}`)
                }

                if (rows.length > 0) {
                    await this.sheets.spreadsheets.values.append({
                        spreadsheetId: this.spreadsheetId,
                        range: 'DailyStats!A2',
                        valueInputOption: 'RAW',
                        resource: {
                            values: rows
                        }
                    })
                }
            } catch (error) {
                console.error('Error syncing daily stats:', error)
                throw error
            }
        }, 0)
    }
}

// Export singleton instance
export const sheetsClient = new GoogleSheetsClient()
