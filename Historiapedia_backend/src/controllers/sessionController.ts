import express, { Request, Response, Router } from "express";
import { Session, createSession, getSession, deleteSession } from "./session.js";
import * as credentialsModel from "../models/UserCredentialsModel.js";
import * as usersModel from "../models/UsersModel.js";
import { compare } from "bcrypt-ts";
import { InvalidInputError } from "../models/InvalidInputError.js";
import { logger } from "../logger.js";
import { DatabaseError } from "../models/DatabaseError.js";
const router: Router = express.Router();
const routeRoot: string = "/session";

interface AuthenticatedUser {
    sessionId: string
    userSession: Session
}

export function AuthenticatedUser(request: Request): AuthenticatedUser | null {
    if (!request.cookies) {
        return null
    }
    const sessionId = request.cookies['sessionId']
    if (!sessionId) {
        return null
    }
    const userSession = getSession(sessionId)
    if (!userSession) {
        return null
    }
    if (userSession.isExpired()) {
        deleteSession(sessionId)
        return null
    }
    return { sessionId, userSession }
}

router.post("/login", loginUser)
export async function loginUser(request: Request, response: Response): Promise<void> {
    const username = request.body.username;
    const password = request.body.password;
    try {
        if (username && password) {
            if (await checkCredentials(username, password)) {
                const sessionId: string = createSession(username, 15)

                const session = getSession(sessionId)

                if (!session) {
                    response.status(500).send({ message: "Session creation failed" })
                    return;
                }

                response.cookie("sessionId", sessionId, {
                    expires: session.expiresAt,
                    httpOnly: true,
                    //sameSite: "none",
                    //secure: true
                });
                response.sendStatus(200);
                return;
            } else {
                throw new InvalidInputError(`Failed to sign in: incorrect password given for user ${username}`);
            }
        } else {
            throw new InvalidInputError("Failed to sign in: username or password undefined");
        }
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = err.message;
            logger.error(message);
            response.status(401);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = err.message;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to log in.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

export function refreshSession(request: Request, response: Response): string | undefined {
    const authenticatedUser = AuthenticatedUser(request);

    if (!authenticatedUser) {
        response.sendStatus(401); // Unauthorized access
        return;
    }
    // Create and store a new Session object that will expire in however many minutes.
    const newSessionId: string = createSession(authenticatedUser.userSession.name, 15);
    // Delete the old entry in the session map
    deleteSession(authenticatedUser.sessionId);

    const newSession = getSession(newSessionId);
    // If session is undefined (shouldn't happen, but just in case), clear out cookie
    if (!newSession) {
        response.clearCookie("sessionId"); // essentially the user is no longer authenticated
    } else {
        // Set the session cookie to the new id we generated, with a renewed expiration time
        response.cookie("sessionId", newSessionId, { expires: newSession.expiresAt, httpOnly: true });
    }
    return newSessionId;
}

router.get('/logout', logoutUser);
function logoutUser(request: Request, response: Response): void {
    const authenticatedUser = AuthenticatedUser(request);

    if (!authenticatedUser) {
        response.sendStatus(401); // Unauthorized access
        return;
    }

    // Delete the session from the session store
    deleteSession(authenticatedUser.sessionId);
    console.log("Logged out user " + authenticatedUser.userSession.name);

    // Clear cookie
    response.clearCookie("sessionId");

    response.sendStatus(200);
}

router.get("/auth", authUser);
function authUser(request: Request, response: Response) {
    try {
        const authenticatedSession = AuthenticatedUser(request);
        if (!authenticatedSession) {
            response.sendStatus(401);
        } else {
            response.sendStatus(200);
        }
    } catch (error) {
        response.sendStatus(401);
    }
}

router.get("/user", getSessionUser)
/**
 * Retrieves the data of the user currently signed in.
 * @param request must include a cookie holding a valid session ID.
 * @param response The user and a 200 status if found. If there is no signed in user (no valid session id cookie), sends a 401 status.
 */
async function getSessionUser(request: Request, response: Response) {
    try {
        const authenticatedSession = AuthenticatedUser(request);
        if (!authenticatedSession) {
            logger.trace("Session not authenticated when trying to get user from session id");
            response.sendStatus(401);
        } else {
            const user = await usersModel.findUser(authenticatedSession.userSession.name);
            if (!user) throw new Error;
            response.status(200);
            response.send(user);
        }
    } catch (error) {
        let message: string
        if (error instanceof Error)
            message = `Error while trying to get user from session id, ${error.message}`;
        else
            message = "Unexpected error while trying to get user from session id";
        logger.error(message);
        response.status(400);
        response.send({ message: message });
    }
}

export async function checkCredentials(username: string, password: string): Promise<boolean> {
    try {
        const user = await credentialsModel.getCredentials(username);
        return await compare(password, user.password);
    } catch (err: unknown) {
        throw err;
    }
}

/**
 * Ensures that a user is authenticated and has the proper role. Also refreshes their session.
 * @param request must contain a cookie SessionID which is valid in order to return true.
 * @param response sets status to 401 if the user is unauthorized, 500 if there is a problem with the server.
 * @param rolesAllowed the user roles considered valid for the purposes of the check.
 * @returns True if the user is authenticated and has a valid role, false otherwise.
 */
export async function checkValidRole(request: Request, response: Response, rolesAllowed: string[]): Promise<Boolean> {
    const authenticatedUser = AuthenticatedUser(request);
    if (!authenticatedUser) {
        response.sendStatus(401);
        return false;
    }
    const user = await usersModel.findUser(authenticatedUser!.userSession.name);
    if (!user) {
        const message = "Error, authenticated session does not connect to an existing user";
        deleteSession(authenticatedUser!.sessionId);
        logger.error(message);
        response.status(500);
        response.send({ message: message });
        return false;
    }
    if (!rolesAllowed.includes(user!.role)) {
        response.sendStatus(401);
        return false;
    }
    refreshSession(request, response);
    return true;
}

export { router, routeRoot }
