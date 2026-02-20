import crypto from 'crypto'

export function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex')
}

export function verifyPassword(password: string, hash: string): boolean {
    const passwordHash = hashPassword(password)
    return passwordHash === hash
}

export function generateUsername(fullName: string, existingUsernames: string[]): string {
    // Generate username from full name
    const nameParts = fullName.toLowerCase().trim().split(' ')
    let baseUsername = ''

    if (nameParts.length > 1) {
        // Use first letter of first name + last name
        baseUsername = nameParts[0][0] + nameParts[nameParts.length - 1]
    } else {
        baseUsername = nameParts[0]
    }

    // Remove special characters and spaces
    baseUsername = baseUsername.replace(/[^a-z0-9]/g, '')

    // Check if username exists, if so add a number
    let username = baseUsername
    let counter = 1

    while (existingUsernames.includes(username)) {
        username = baseUsername + counter
        counter++
    }

    return username
}
