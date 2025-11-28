import { MongoClient, Collection, Db, MongoError } from "mongodb";
import { DatabaseError } from "./DatabaseError.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { logger } from "../logger.js";
import * as tagModel from "./TagModel.js"

let client: MongoClient | undefined;
let tagTypeCollection: Collection<TagType> | undefined;

export interface TagType {
    name: string
}


/**
 * Connect to the online database using an injected dbName.
 * @param url The url for connecting the client to a mongodb database.
 * @param dbName The name of the database to initialize.
 * @param resetFlag If True: reset the contents of the database; if False: connect to the database without resetting it.
 */
export async function initialize(url: string, dbName: string, resetFlag: boolean): Promise<void> {
    try {
        client = new MongoClient(url); // store connected client for use while the app is running
        await client.connect();
        logger.info("Connected to MongoDb");
        const db: Db = client.db(dbName);
        // Check to see if the collection exists
        const collectionCursor = db.listCollections({ name: "tagTypes" });
        const collectionArray = await collectionCursor.toArray();
        if (resetFlag && collectionArray.length > 0) {
            await db.collection("tagTypes").drop();
        }
        if (resetFlag || collectionArray.length == 0) {
            // collation specifying case-insensitive collection
            const collation = { locale: "en", strength: 1 };
            // No match was found, so create new collection
            await db.createCollection("tagTypes", { collation: collation });
        }
        tagTypeCollection = db.collection("tagTypes");
        logger.info(`DB collection "tagTypes" connected to successfully`);
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            logger.error("MongoDB connection failed: ", err.message);
        } else if (err instanceof Error) {
            logger.error("Unexpected error: ", err.message);
        } else {
            logger.error("Unknown error: ", err);
        }
    }
}

/**
 * Get a single Tag Type from the database by its name.
 * @param name The name of the Tag Type to be retrieved.
 * @returns The retrieved Tag Type if it exists, otherwise returns null.
 */
export async function getTagType(name: string): Promise<TagType | null> {
    if (!tagTypeCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name) throw new InvalidInputError("Invalid input: must enter a name to get a Tag Type");

    try {
        return await tagTypeCollection.findOne<TagType>({ name: name });
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to retrieve Tag Type ${name}`);
    }
}

/**
 * Get all Tag Types stored in the database.
 * @returns An array of all Tag Types in the database. If there are none, the array will be empty.
 */
export async function getAllTagTypes(): Promise<Array<TagType>> {
    if (!tagTypeCollection) throw new DatabaseError("Database Collection object not initialized");

    try {
        const cursor = tagTypeCollection.find<TagType>({});
        const tagTypeArray = await cursor.toArray();
        return tagTypeArray;
    } catch (err) {
        throw new DatabaseError("Issue with database when trying to retrieve all Tag Types");
    }
}

/**
 * Insert a new Tag Type into the database. Tag Types must have a unique name.
 * @param name The name to be given to the new Tag Type. Must be unique from any other Tag Types in the database.
 * @returns A copy of the created Tag Type.
 */
export async function createTagType(name: string): Promise<TagType> {
    if (!tagTypeCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name) throw new InvalidInputError("Invalid input: must enter a name to give to your created Tag Type");
    if (await tagTypeCollection.findOne<TagType>({ name: name }))
        throw new InvalidInputError(`Cannot create a Tag Type called ${name}, one already exists`);

    try {
        await tagTypeCollection.insertOne({ name: name });
        return { name: name };
    } catch (err: unknown) {
        if (err instanceof Error) {
            throw new DatabaseError("Unable to insert Tag Type into database: " + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}

/**
 * Update the name of an existing Tag Type. This will also update all Tags which used the old Tag Type in order to reflect the change.
 * @param oldName The name of the Tag Type to be updated. This Tag Type must exist in the database.
 * @param newName The new name to be given to the updated Tag Type. This name cannot already belong to an existing Tag Type.
 * @returns A copy of the original Tag Type prior to the update.
 */
export async function updateTagType(oldName: string, newName: string): Promise<TagType> {
    if (!tagTypeCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!oldName) throw new InvalidInputError("Invalid input: must enter the name of the Tag Type you wish to update");
    if (!newName) throw new InvalidInputError("Invalid input: must enter the new name to be given to your updated Tag Type");
    // Check to see whether the old tag exists and hold on to it for use further down
    let oldTagType = await tagTypeCollection.findOne<TagType>({ name: oldName });
    if (!oldTagType) throw new InvalidInputError(`Cannot update Tag Type ${oldName}, no such Tag Type exists`);
    if (await tagTypeCollection.findOne<TagType>({ name: newName }))
        throw new InvalidInputError(`Cannot update the Tag Type ${oldName} to ${newName}, ${newName} already exists as a Tag Type`);

    try {
        // Update the Tag Type
        const newTagType: TagType = { name: newName };
        oldTagType = await tagTypeCollection.findOneAndReplace(oldTagType, newTagType);
        if (!oldTagType) throw new Error();
        // Update the Type of all Tags with the old Type to the new Type
        const tagsToUpdate = await tagModel.getTagsByType(oldTagType.name);
        await Promise.all(tagsToUpdate.map(async (tag) => {
            return tagModel.updateTagType(tag.name, newTagType.name);
        }));

        return oldTagType;
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            err.message = `Failed to update Tag Type ${oldName} in Tags when updating Tag Type: ${err.message}`;
            throw err;
        } else throw new DatabaseError(`Issue with database when attempting to update Tag Type ${oldName} to ${newName}`);
    }
}

/**
 * Deletes a Tag Type from the database. A Tag Type cannot be deleted if there are existing Tags which use it.
 * @param name The name of the Tag Type to be deleted.
 * @returns A copy of the deleted Tag Type.
 */
export async function deleteTagType(name: string): Promise<TagType> {
    if (!tagTypeCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name) throw new InvalidInputError("Invalid input: must enter the name of the Tag Type you wish to delete");
    // Check to see whether the Tag Type exists and hold on to it for use further down
    const oldTagType = await tagTypeCollection.findOne<TagType>({ name: name });
    if (!oldTagType) throw new InvalidInputError(`Cannot delete Tag Type ${name}, no such Tag Type exists`);
    // If there are existing Tags with this Tag Type, then you cannot delete the Tag Type
    if ((await tagModel.getTagsByType(name)).length > 0)
        throw new InvalidInputError(`Cannot delete Tag Type ${name}, there are existing Tags which rely on this type`);

    try {
        const deletedTagType = await tagTypeCollection.findOneAndDelete(oldTagType);
        if (!deletedTagType) throw new Error();
        return deletedTagType;
    } catch (err: unknown) {
        if (err instanceof Error) {
            throw new DatabaseError("Unable to insert Tag Type into database: " + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}


/**
* Close the db client.
*/
export async function close() {
    if (!client) throw new DatabaseError("Client isn't connected to the database, no connection to close.");
    try {
        await client.close();
        logger.info("MongoDb connection closed");
    } catch (err: unknown) {
        if (err instanceof Error) logger.error(err.message);
        else logger.error("Unknown error while attempting to close client");
    }
}

/** Function used only for unit testing purposes */
export function getCollection(): Collection<TagType> {
    if (!tagTypeCollection) {
        throw new DatabaseError("Collection is not defined. Db should have been initialized properly before use.");
    }
    return tagTypeCollection;
}