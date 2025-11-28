import express, { Request, Response } from 'express';
import * as model from './../models/ContentPageModel.js'
import { DatabaseError } from '../models/DatabaseError.js';
import { InvalidInputError } from '../models/InvalidInputError.js';
import { logger } from '../logger.js';
import { AuthenticatedUser, checkValidRole, refreshSession } from './sessionController.js';

const router = express.Router();
const routeRoot = "/contentPages";


router.post("/new", newPage);
async function newPage(request: Request, response: Response) {
    // to check if user has the correct role
    if (!(await checkValidRole(request, response, ["admin","editor"])))
        return;
    try {
        const result: model.contentPage = await model.addArticle(request.body.title, request.body.paragraphs, request.body.images, request.body.tags);
        response.status(200);
        response.json(result);
    } catch (error: unknown) {
        if (error instanceof InvalidInputError) {
            response.status(400);
            response.send("Invalid Input Error:" + error.message);
        } else if (error instanceof DatabaseError) {
            response.status(500);
            response.send("Database Error:" + error.message);
        } else {
            response.status(500);
            response.send("An Unexpected Error Occurred");
        }
    }
}

router.get("/all", allArticles);
async function allArticles(request: Request, response: Response) {
    try {
        const result = await model.getAllArticles();
        response.status(200);
        response.json(result);
    } catch (error: unknown) {
        if (error instanceof DatabaseError) {
            response.status(500);
            response.send("No vehicles were found.")
        } else {
            response.status(404);
            response.send("Catastrophic error has occurred. This shouldn't happen!");
        }
    }
}

router.put("/updatedarticle", editArticle);
async function editArticle(request: Request, response: Response) {
    // to check if user has the correct role
    if (!(await checkValidRole(request, response, ["admin","editor"])))
        return;

    const originalTitle = request.body.originalTitle;
    const newTitle = request.body.title;
    const newParagraphs = request.body.paragraphs;
    const newImages = request.body.images;
    const newTags = request.body.tags;

    try {
        const result = await model.updateArticle(originalTitle, newTitle, newParagraphs, newImages, newTags);
        response.status(200);
        response.json(result);
    } catch (error: unknown) {
        if (error instanceof InvalidInputError) {
            response.status(400);
            response.send(`Invalid Input was provided: ${error.message}`);
        } else if (error instanceof DatabaseError) {
            response.status(500);
            response.send(`Error occurred while updating ${originalTitle} to ${newTitle}: ${error.message}`);
        } else {
            response.status(404);
            response.send("Catastrophic error has occurred. This shouldn't happen!");
        }
    }
}

router.delete("/removed", removeArticle);
async function removeArticle(request: Request, response: Response) {
    // to check if user has the correct role
    if (!(await checkValidRole(request, response, ["admin","editor"])))
        return;
    try {
        const result = await model.deleteArticleByName(request.body.title);
        response.status(200);
        response.json(result);
    } catch (error: unknown) {
        if (error instanceof InvalidInputError) {
            response.status(400);
            response.send(`Invalid Input was provided: ${error.message}`);
        } else if (error instanceof DatabaseError) {
            response.status(500);
            response.send(`Error occurred while deleting ${request.body.title}: ${error.message}`);
        } else {
            response.status(404);
            response.send("Catastrophic error has occurred. This shouldn't happen!");
        }
    }
}
router.get("/:title", oneArticle)
async function oneArticle(request: Request, response: Response) {
    try {
        const result = await model.getArticle(request.params.title);
        response.status(200);
        response.json(result);
    } catch (error: unknown) {
        if (error instanceof InvalidInputError) {
            response.status(400);
            response.send(`${request.params.title} was not found due to invalid input: ${error.message}`);
        } else if (error instanceof DatabaseError) {
            response.status(500);
            response.send(`Error with the database: ${error.message}`);
        } else {
            response.status(404);
            response.send("Catastrophic error has occurred. This shouldn't happen!");
        }
    }
}

router.get("/byTag/:tagName", handleGetArticlesByTag);
async function handleGetArticlesByTag(request: Request, response: Response) {
    try {
        const articles = await model.getArticlesByTag(request.params.tagName);
        if (!articles) throw new InvalidInputError("no such tag exists");
        logger.info(`Successfully retrieved articles with Tag ${request.params.tagName}`);
        response.status(200);
        response.send({ articles: articles });
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve articles with tag ${request.params.tagName}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve articles with tag ${request.params.tagName}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve articles with tag ${request.params.tagName}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

export { router, routeRoot }