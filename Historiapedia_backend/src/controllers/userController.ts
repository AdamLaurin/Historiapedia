import express, { Request, Response } from 'express';
import { User, createUser, findUser, findAllUsers, updateUser, deleteUser, updateUserRole } from '../models/UsersModel.js';
import { InvalidInputError } from '../models/InvalidInputError.js';
import { logger } from '../logger.js';
import { DatabaseError } from '../models/DatabaseError.js';

import { AuthenticatedUser, checkValidRole, refreshSession } from './sessionController.js';
const router = express.Router();
const routeRoot = "/users";

router.post("/", createUserController)
/**
 * Handles the creation of a user
 * @param request 
 * @param response 
 */
export async function createUserController(request: Request, response: Response): Promise<void> {
    try {
        const newUser = await createUser(request.body.name, request.body.email, request.body.bio, request.body.password);
        response.status(200)
        logger.info("made a user")
        response.send(newUser)

    } catch (err) {
        if (err instanceof InvalidInputError) {
            response.status(400)
            const message = `Invalid input: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else if (err instanceof DatabaseError) {
            response.status(500)
            const message = `Database error: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else {
            response.status(500)
            const message = `Unexpected error ${err}`
            logger.error(message)
            response.send(message)
        }
    }
}

router.get("/find/:name", findUserController)
export async function findUserController(request: Request, response: Response): Promise<void> {

    try {
        const user: User | null = await findUser(request.params.name)
        if (!user) {
            throw new InvalidInputError()
        }
        response.status(200)
        logger.info("found a user")
        response.send(user)

    } catch (err) {
        if (err instanceof InvalidInputError) {
            response.status(400)
            const message = `Invalid input: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else if (err instanceof DatabaseError) {
            response.status(500)
            const message = `Database error: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else {
            response.status(500)
            const message = `Unexpected error ${err}`
            logger.error(message)
            response.send(message)
        }
    }
}

router.get("/all", findAllUsersController)
export async function findAllUsersController(request: Request, response: Response): Promise<void> {
    try {
        const users: User[] = await findAllUsers()
        response.status(200)
        logger.info("found all users")
        response.send(users)

    } catch (err) {
        if (err instanceof InvalidInputError) {
            response.status(400)
            const message = `Invalid input: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else if (err instanceof DatabaseError) {
            response.status(500)
            const message = `Database error: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else {
            response.status(500)
            const message = `Unexpected error ${err}`
            logger.error(message)
            response.send(message)
        }
    }
}

router.put("/update/:name/:newEmail/:newBio", updateUserController)
export async function updateUserController(request: Request, response: Response): Promise<void> {
    // const authenticatedSession = AuthenticatedUser(request);
    // if (!authenticatedSession) {
    //     response.sendStatus(401); // Unauthorized access
    //     return;
    // }
    // refreshSession(request, response);

    try {
        const user: User = await updateUser(request.params.name, request.params.newEmail, request.params.newBio)
        response.status(200)
        logger.info("updated user")
        response.send(user.name + user.email + user.bio)

    } catch (err) {
        if (err instanceof InvalidInputError) {
            response.status(400)
            const message = `Invalid input: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else if (err instanceof DatabaseError) {
            response.status(500)
            const message = `Database error: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else {
            response.status(500)
            const message = `Unexpected error ${err}`
            logger.error(message)
            response.send(message)
        }
    }
}

router.put("/role/:name/:newRole", handleUpdateUserRole);
async function handleUpdateUserRole(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const oldUser = await updateUserRole(request.params.name, request.params.newRole);
        logger.info(`Successfully updated role of ${request.params.name} to ${request.params.newRole}`);
        response.status(200);
        response.send(oldUser);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to updated role of ${request.params.name} to ${request.params.newRole}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to updated role of ${request.params.name} to ${request.params.newRole}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to updated role of ${request.params.name} to ${request.params.newRole}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.delete("/delete/:name", deleteUserController)
export async function deleteUserController(request: Request, response: Response): Promise<void> {
    // const authenticatedSession = AuthenticatedUser(request);
    // if (!authenticatedSession) {
    //     response.sendStatus(401); // Unauthorized access
    //     return;
    // }
    // refreshSession(request, response);

    try {
        const user = await deleteUser(request.params.name)
        response.status(200)
        logger.info("deleted user")
        response.send(user)

    } catch (err) {
        if (err instanceof InvalidInputError) {
            response.status(400)
            const message = `Invalid input: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else if (err instanceof DatabaseError) {
            response.status(500)
            const message = `Database error: ${err.message}`
            logger.error(message)
            response.send(message)
        }
        else {
            response.status(500)
            const message = `Unexpected error ${err}`
            logger.error(message)
            response.send(message)
        }
    }
}

export { router, routeRoot }
