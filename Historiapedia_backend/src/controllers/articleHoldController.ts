import express, { Request, Response } from "express";
import { Session } from "./session.js";
import { InvalidInputError } from "../models/InvalidInputError.js";
import { logger } from "../logger.js";
import { DatabaseError } from "../models/DatabaseError.js";
import { AuthenticatedUser } from "./sessionController.js";

export const router = express.Router();
export const routeRoot = "/holds";

export const articleHolds: Record<string, Session> = {}
const holdLengthMinutes: number = 15;

router.post("/", handleArticleHold);
/**
 * Determines whether an article has an existing hold. If it does not, creates a hold for the requesting
 * user. If there is a hold, grants the user access if it is their own hold, otherwise refuses it.
 * @param request 
 * @param response 200 if the hold is granted; 401 if access refused because of someone else's hold; 400 if there was an invalid input error; 500 if any other error.
 */
function handleArticleHold(request: Request, response: Response) {
    try {
        const article = request.body.article;
        const user = request.body.user;
        if (!article) throw new InvalidInputError("Error, no article included for getting a hold");
        if (!user) throw new InvalidInputError("Error, no user included for getting a hold");
        if (!articleHolds[article] || articleHolds[article].isExpired()) {
            createHold(request, response, article, user);
            logger.info(`hold created on ${article} for ${user}`);
        }
        else {
            validateHold(request, response, article, user);
        }
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to create a hold on article ${request.body.article}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/:article/:user", pingArticleHold)
/**
 * Determines whether a hold is still valid. If so, extends the hold.
 * @param request 
 * @param response 
 */
function pingArticleHold(request: Request, response: Response) {
    try {
        const article = request.params.article
        const user = request.params.user
        if (!article) throw new InvalidInputError("article not set in article hold ping");
        if (!user) throw new InvalidInputError("user not set in article hold ping");
        // If the cookie has expired, remove the hold
        if (!request.cookies || !request.cookies["hold"] || request.cookies["hold"] !== article) {
            delete articleHolds[article]
            const message = "Your hold on the article has expired";
            logger.info(message);
            response.status(401);
            response.send({ message: message });
        } else {
            // Otherwise, extend the hold
            logger.info(`hold extended on ${article} for ${user}`);
            articleHolds[article].expiresAt = new Date(Date.now() + holdLengthMinutes * 60000)
            response.sendStatus(200);
        }
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to update a hold on an article.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.delete("/", releaseHold)
/**
 * Releases a user's article hold. Uses "hold" and "sessionId" cookies to determine the hold to release.
 * @param request 
 * @param response 
 */
async function releaseHold(request: Request, response: Response) {
    const heldArticle = request.cookies["hold"];
    const authenticatedUser = AuthenticatedUser(request);
    if (heldArticle && articleHolds[heldArticle] && articleHolds[heldArticle].name === authenticatedUser?.userSession.name) {
        delete articleHolds[heldArticle]
        logger.info(`${authenticatedUser?.userSession.name}'s hold was released`);
    } else {
        logger.info("An attempt at releasing an article hold had no hold to release");
    }
    response.sendStatus(200);
}

/**
 * Creates a new hold on an article. If you have an existing hold, delete that one first.
 * @param response the response to which the hold cookie will be attached
 * @param article the name of the article to be held
 * @param user the name of the user who will be holding the article
 */
function createHold(request: Request, response: Response, article: string, user: string) {
    // Remove old hold if applicable
    const oldHeldArticle = request.cookies["hold"];
    if (oldHeldArticle && oldHeldArticle !== article && articleHolds[oldHeldArticle] && articleHolds[oldHeldArticle].name === user)
        delete articleHolds[oldHeldArticle]

    // Create new hold
    const expiresAt = new Date(Date.now() + holdLengthMinutes * 60000)
    articleHolds[article] = new Session(user, expiresAt);
    response.cookie("hold", article, { expires: expiresAt, httpOnly: false });
    response.sendStatus(200);
}

/**
 * Validates whether a user has the hold on an article by checking their "hold" cookie
 * @param request 
 * @param response 
 * @param article the name of the article whose hold is being validated
 * @param user the name of the user against whom the hold is being validated
 */
function validateHold(request: Request, response: Response, article: string, user: string) {
    if (!request.cookies) {
        logger.info(`refused user the right to edit ${article} because of existing hold`);
        response.sendStatus(401);
    }
    const heldArticle = request.cookies["hold"];
    if (!heldArticle || heldArticle !== article) {
        logger.info(`refused user the right to edit ${article} because of existing hold`);
        response.sendStatus(401);
    } else if (articleHolds[heldArticle].name !== user) {
        logger.info(`refused user the right to edit ${article} because their hold session has expired`);
        response.clearCookie("hold");
        response.sendStatus(401);
    } else {
        logger.info(`granted user the right to edit ${article}: has the right hold`);
        response.sendStatus(200);
    }
}
