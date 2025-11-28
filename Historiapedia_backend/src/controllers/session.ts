import { v4 as uuidv4 } from 'uuid';
const sessions: Record<string, Session> = {};

class Session {
    name: string;
    expiresAt: Date;


    constructor(name: string, expiresAt: Date) {
        this.name = name
        this.expiresAt = expiresAt
    }

    isExpired(): boolean {
        return this.expiresAt < new Date()
    }

}

function createSession(name: string, numMinutes: number): string {
    const sessionId: string = uuidv4()

    const expiresAt: Date = new Date(Date.now() + numMinutes * 60000)

    const thisSession: Session = new Session(name, expiresAt)

    sessions[sessionId] = thisSession

    return sessionId
}

function getSession(sessionId: string): Session | undefined {
    return sessions[sessionId];
}
function deleteSession(sessionId: string): void {
    delete sessions[sessionId]
}



export { Session, createSession, getSession, deleteSession }