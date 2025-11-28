import express, { Request, Response } from "express";
import * as tagModel from "../models/TagModel.js";
import { InvalidInputError } from "../models/InvalidInputError.js";
import { DatabaseError } from "../models/DatabaseError.js";
import { logger } from "../logger.js";
import { AuthenticatedUser, checkValidRole, refreshSession } from "./sessionController.js";

const router = express.Router();
const routeRoot = "/tags";

router.post("/", handleAddTag);
/**
 * Handles the creation of a Tag. Post must include a JSON with a name and type for the Tag in the body.
 * @param request Body must have fields: name (must be a non-empty string, must be unique in the database), 
 * type (a string. Must be an existing Tag Type in the database).
 * @param response 200 and a copy of the added tag if successful, 400 if there was an issue with the input, 500 if there's a problem
 * connecting to the database.
 */
async function handleAddTag(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin", "editor"])))
        return;

    try {
        const added = await tagModel.createTag(request.body.name, request.body.type);
        logger.info(`Successfully added Tag ${request.body.name}`);
        response.status(200);
        response.send(added);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to add tag ${request.body.name}, type ${request.body.type}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to add tag ${request.body.name}, type ${request.body.type}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to add tag ${request.body.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/byName/:name", handleGetTagByName);
/**
 * Handles the retrieval a single tag from the database based on its name.
 * @param request uses the url parameter :name for the name of the tag to be retrieved.
 * @param response 200 and the requested tag if successful, 400 if there was an issue with the input (i.e. the tag doesn't exist),
 * 500 if there's a problem connecting to the database.
 */
async function handleGetTagByName(request: Request, response: Response) {
    try {
        const tag = await tagModel.getTag(request.params.name);
        if (!tag) throw new InvalidInputError("no such tag exists");
        logger.info(`Successfully retrieved Tag ${request.params.name}`);
        response.status(200);
        response.send(tag);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve tag ${request.params.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/byType/:type", handleGetTagsByType);
/**
 * Handles the retrieval of multiple tags from the database based on their tag type.
 * @param request uses the url parameter :type for the tag type by which tags should be retrieved.
 * @param response 200 and an array of tags with the requested type if successful,
 * 400 if there was an issue with the input,
 * 500 if there's a problem connecting to the database.
 */
async function handleGetTagsByType(request: Request, response: Response) {
    try {
        const tags = await tagModel.getTagsByType(request.params.type);
        logger.info(`Successfully retrieved Tags of type ${request.params.type}`);
        response.status(200);
        response.send({ tags: tags });
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve tags of type ${request.params.type}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve tags of type ${request.params.type}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve tags of type ${request.params.type}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.get("/all", handleGetAllTags);
/**
 * Handles the retrieval of all tags from the database.
 * @param request 
 * @param response 200 and an array of all tags if successful, 400 if there was an issue with the input,
 * 500 if there's a problem connecting to the database.
 */
async function handleGetAllTags(request: Request, response: Response) {
    try {
        const tags = await tagModel.getAllTags();
        logger.info(`Successfully retrieved all Tags`);
        response.status(200);
        response.send({ tags: tags });
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to retrieve all tags: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to retrieve all tags: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to retrieve all tags.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.put("/:name", handleUpdateTag);
/**
 * Handles the updating of a tag in the database.
 * @param request uses the url parameter :name for the name of the tag to be updated. Uses query parameters
 * newName and newType for the updated name and type respectively. The newName and newType parameters are optional
 * and the value will not be updated for the one which isn't used, but at least one must be defined for an
 * update operation to occur. Example: /tags/oldName?newName=name&newType=type
 * @param response 200 and a copy of the original tag if successful,
 * 400 if the input was invalid or the requested tag doesn't exist,
 * 500 if there's a problem connecting to the database.
 */
async function handleUpdateTag(request: Request, response: Response) {
    // Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const newType = request.query.newType?.toString();
        const newName = request.query.newName?.toString();
        let oldType: tagModel.Tag | undefined;
        let oldName: tagModel.Tag | undefined;
        if (!newType && !newName) throw new InvalidInputError("no fields given to update (newType or newName)");
        // Can update one field or both. Always do type first so can still use the old name in both update operations.
        if (newType)
            oldType = await tagModel.updateTagType(request.params.name, newType);
        if (newName)
            oldName = await tagModel.updateTagName(request.params.name, newName);

        logger.info(`Successfully updated Tag ${request.params.name}`);
        response.status(200);
        // Return the old tag prior to the update (the || determines whether oldType is defined and thus whether to send it or oldName,
        // since oldType will always be more original if it is defined)
        response.send(oldType || oldName);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to update tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to update tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to update tag ${request.params.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

router.delete("/:name", handleDeleteTag);
/**
 * Handles the deletion of a tag from the database.
 * @param request uses the url parameter :name for the name of the tag to be deleted.
 * @param response 200 and a copy of the deleted tag if successful,
 * 400 if the input was invalid or the requested tag doesn't exist,
 * 500 if there's a problem connecting to the database.
 */
async function handleDeleteTag(request: Request, response: Response) {
    /// Ensure user is authenticated and has the valid role for this action
    if (!(await checkValidRole(request, response, ["admin"])))
        return;

    try {
        const tag = await tagModel.deleteTag(request.params.name);
        logger.info(`Successfully deleted Tag ${request.params.name}`);
        response.status(200);
        response.send(tag);
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            const message = `Failed to delete tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(400);
            response.send({ message: message });
        }
        else if (err instanceof DatabaseError) {
            const message = `Failed to delete tag ${request.params.name}: ${err.message}`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
        else {
            const message = `Unknown error occurred when trying to delete tag ${request.params.name}.`;
            logger.error(message);
            response.status(500);
            response.send({ message: message });
        }
    }
}

export { router, routeRoot };