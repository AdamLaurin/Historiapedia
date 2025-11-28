import express, { Request, Response } from "express";
import * as tagTypeModel from "../models/TagTypeModel.js";
import { InvalidInputError } from "../models/InvalidInputError.js";
import { DatabaseError } from "../models/DatabaseError.js";
import { logger } from "../logger.js";
import { AuthenticatedUser, checkValidRole, refreshSession } from "./sessionController.js";

const router = express.Router();
const routeRoot = "/tagTypes";

router.post("/", handleAddTagType);
/**
 * Handles the creation of a Tag Type. Post must include a JSON with a name for the Tag Type in the body.
 * @param request Body must have the field: name (must be a non-empty string, must be unique in the database).
 * @param response 200 and a copy of the added tag type if successful, 400 if there was an issue with the input, 500 if there's a problem
 * connecting to the database.
 */
async function handleAddTagType(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const added = await tagTypeModel.createTagType(request.body.name);
        logger.info(`Successfully added Tag Type ${request.body.name}`);
        response.status(200);
        response.send(added);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to add tag type ${request.body.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to add tag type ${request.body.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to add tag type ${request.body.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/byName/:name", handleGetTagType);
/**
 * Handles the retrieval a single tag type from the database based on its name.
 * @param request uses the url parameter :name for the name of the tag type to be retrieved.
 * @param response 200 and the requested tag type if successful, 400 if there was an issue with the input (i.e. the tag type doesn't exist),
 * 500 if there's a problem connecting to the database.
 */
async function handleGetTagType(request: Request, response: Response) {
    try {
        const tagType = await tagTypeModel.getTagType(request.params.name);
        if (!tagType) throw new InvalidInputError("no such tag type exists");
        logger.info(`Successfully retrieved Tag Type ${request.params.name}`);
        response.status(200);
        response.send(tagType);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve tag type ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve tag type ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve tag type ${request.params.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/all", handleGetAllTagTypes);
/**
 * Handles the retrieval of all tag types from the database.
 * @param request 
 * @param response 200 and an array of all tag types if successful, 400 if there was an issue with the input,
 * 500 if there's a problem connecting to the database.
 */
async function handleGetAllTagTypes(request: Request, response: Response) {
    try {
        const tagTypes = await tagTypeModel.getAllTagTypes();
        logger.info(`Successfully retrieved all Tag Types`);
        response.status(200);
        response.send({ tagTypes: tagTypes });
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve all tag types: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve all tag types: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve all tag types.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.put("/:oldName/:newName", handleUpdateTagType);
/**
 * Handles the updating of a tag type in the database, also updating the type of all tags using the original type.
 * @param request uses the url parameter :oldName for the name of the tag to be updated, and :newName for the new
 * name to be given to the tag type. Ex /oldName/newName
 * @param response 200 and a copy of the original tag type if successful,
 * 400 if the input was invalid or the requested tag type doesn't exist,
 * 500 if there's a problem connecting to the database.
 */
async function handleUpdateTagType(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const oldTagType = await tagTypeModel.updateTagType(request.params.oldName, request.params.newName);
        logger.info(`Successfully updated Tag Type ${request.params.oldName} to ${request.params.newName}`);
        response.status(200);
        response.send(oldTagType);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to update tag type ${request.params.oldName} to ${request.params.newName}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to update tag type ${request.params.oldName} to ${request.params.newName}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to update tag type ${request.params.oldName} to ${request.params.newName}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.delete("/:name", handleDeleteTagType);
/**
 * Handles the deletion of a tag type from the database.
 * @param request uses the url parameter :name for the name of the tag type to be deleted.
 * @param response 200 and a copy of the deleted tag type if successful,
 * 400 if the input was invalid or the requested tag type has existing tags which rely upon it,
 * 500 if there's a problem connecting to the database.
 */
async function handleDeleteTagType(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const tagType = await tagTypeModel.deleteTagType(request.params.name);
        logger.info(`Successfully deleted Tag Type ${request.params.name}`);
        response.status(200);
        response.send(tagType);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to delete tag type ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to delete tag type ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to delete tag type ${request.params.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

export { router, routeRoot };