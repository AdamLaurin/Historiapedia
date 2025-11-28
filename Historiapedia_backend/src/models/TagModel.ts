import { MongoClient, Collection, Db, MongoError } from "mongodb";
import { DatabaseError } from "./DatabaseError.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { logger } from "../logger.js";
import * as tagTypeModel from "./TagTypeModel.js";
import { getArticlesByTag, updateArticle } from "./ContentPageModel.js";

let client: MongoClient | undefined;
let tagCollection: Collection<Tag> | undefined;

export interface Tag {
    name: string,
    type: string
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
        const collectionCursor = db.listCollections({ name: "tags" });
        const collectionArray = await collectionCursor.toArray();
        if (resetFlag && collectionArray.length > 0) {
            await db.collection("tags").drop();
        }
        if (resetFlag || collectionArray.length == 0) {
            // collation specifying case-insensitive collection
            const collation = { locale: "en", strength: 1 };
            // No match was found, so create new collection
            await db.createCollection("tags", { collation: collation });
        }
        tagCollection = db.collection("tags");
        logger.info(`DB collection "tags" connected to successfully`);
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
 * Insert a new Tag into the database. Tags must have a unique name and a Tag Type which is validated in the Tag Type database collection.
 * @param name The name to be given to the new Tag. Must be unique from any other Tags in the database.
 * @param type The name of the Tag Type to which the created tag will belong. Must exist in the database in order to be valid.
 * @returns A copy of the created Tag.
 */
export async function createTag(name: string, type: string): Promise<Tag> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name || !type) throw new InvalidInputError("Invalid input: Tag must be given a name and a Tag Type");
    if (await tagCollection.findOne<Tag>({ name: name }))
        throw new InvalidInputError(`Cannot create a Tag called ${name}, one already exists`);
    if (!(await tagTypeModel.getTagType(type)))
        throw new InvalidInputError(`Cannot create Tag ${name}, the Tag Type ${type} is invalid`);

    try {
        const newTag: Tag = { name: name, type: type };
        await tagCollection.insertOne(newTag);
        return newTag;
    } catch (err: unknown) {
        if (err instanceof Error) {
            throw new DatabaseError("Unable to insert Tag into database: " + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}

/**
 * Get a single Tag from the database by its name.
 * @param name The name of the Tag to be retrieved.
 * @returns The retrieved Tag if it exists, otherwise returns null.
 */
export async function getTag(name: string): Promise<Tag | null> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name) throw new InvalidInputError("Invalid input: must enter a name to get a Tag");

    try {
        return await tagCollection.findOne<Tag>({ name: name });
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to retrieve Tag ${name}`);
    }
}

/**
 * Get all Tags of a specified type stored in the database.
 * @param type The type of the Tags to be retrieved from the database.
 * @returns An array of all Tags in the database with the specified Tag Type. If there are none, the array will be empty.
 */
export async function getTagsByType(type: string): Promise<Array<Tag>> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!type) throw new InvalidInputError("Invalid input: must enter a type to get Tags by");

    try {
        const cursor = tagCollection.find<Tag>({ type: type });
        const tagArray = await cursor.toArray();
        return tagArray;
    } catch (err) {
        throw new DatabaseError(`Issue with database when trying to retrieve all Tags of type ${type}`);
    }
}

/**
 * Get all Tags stored in the database.
 * @returns An array of all Tags in the database. If there are none, the array will be empty.
 */
export async function getAllTags(): Promise<Array<Tag>> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");

    try {
        const cursor = tagCollection.find<Tag>({});
        const tagArray = await cursor.toArray();
        return tagArray;
    } catch (err) {
        throw new DatabaseError("Issue with database when trying to retrieve all Tags");
    }
}

/**
 * Updates the name of a Tag in the database. Also updates the tags in all articles using that tag to reflect this change.
 * @param oldName The name of the tag to be replaced. Tag must exist in the database.
 * @param newName The new name to be given to the tag. This name cannot already be used by a tag in the database.
 * @returns A copy of the old tag that has been replaced.
 */
export async function updateTagName(oldName: string, newName: string): Promise<Tag> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!oldName || !newName) throw new InvalidInputError("Invalid input: must provide old and new name values to update a Tag");
    // Check to see whether the old tag exists and hold on to it for use further down
    let oldTag = await tagCollection.findOne<Tag>({ name: oldName });
    if (!oldTag) throw new InvalidInputError(`Cannot update Tag ${oldName}, no such Tag exists`);
    if (await tagCollection.findOne<Tag>({ name: newName }))
        throw new InvalidInputError(`Cannot update Tag ${oldName} to ${newName}, a Tag called ${newName} already exists`);

    try {
        // Update the tag
        const newTag: Tag = { name: newName, type: oldTag.type };
        oldTag = await tagCollection.findOneAndReplace(oldTag, newTag);
        if (!oldTag) throw new Error();
        // Update all articles with the old tag to use the new one
        const articlesByTag = await getArticlesByTag(oldName);
        await Promise.all(articlesByTag.map(async (article) => {
            const tags = article.tags;
            tags[tags.indexOf(oldName)] = newName;
            await updateArticle(article.title, article.title, article.paragraphs, article.images, tags);
        }));
        return oldTag;
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to update the name of Tag ${oldName}`);
    }
}

/**
 * Updates the Type of an existing Tag. The new Tag Type must be valid.
 * @param name The name of the Tag whose Type is to be updated.
 * @param newType The new Tag Type to be given to the Tag. This Type must already exist in the database.
 * @returns A copy of the old tag that has been replaced.
 */
export async function updateTagType(name: string, newType: string): Promise<Tag> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name || !newType) throw new InvalidInputError("Invalid input: must provide Tag's name and new Type values to update a Tag's Type");
    // Check to see whether the tag exists and hold on to it for use further down
    let oldTag = await tagCollection.findOne<Tag>({ name: name });
    if (!oldTag) throw new InvalidInputError(`Cannot update the Type of Tag ${name}, no such Tag exists`);
    if (!(await tagTypeModel.getTagType(newType)))
        throw new InvalidInputError(`Cannot give Type ${newType} to Tag ${name}, the Tag Type ${newType} is invalid`);

    try {
        const newTag: Tag = { name: name, type: newType };
        oldTag = await tagCollection.findOneAndReplace(oldTag, newTag);
        if (!oldTag) throw new Error();
        return oldTag;
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to update the Type of Tag ${name}`);
    }
}

/**
 * Deletes an existing Tag from the database. Also removes the tag from all articles that used it.
 * @param name The name of the Tag to be deleted. The tag must exist for it to be deleted.
 * @returns A copy of the deleted Tag.
 */
export async function deleteTag(name: string): Promise<Tag> {
    if (!tagCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name) throw new InvalidInputError("Invalid input: must provide the name of the Tag to be deleted");
    if (!(await tagCollection.findOne<Tag>({ name: name })))
        throw new InvalidInputError(`Cannot delete Tag ${name}, no such Tag exists`);

    try {
        // Delete the tag from the database
        const deletedTag = await tagCollection.findOneAndDelete({ name: name });
        if (!deletedTag) throw new Error();
        // Delete the tag from all articles which contain it
        const articlesByTag = await getArticlesByTag(name);
        await Promise.all(articlesByTag.map(async (article) => {
            const tags = article.tags.filter((tag) => tag != name);
            await updateArticle(article.title, article.title, article.paragraphs, article.images, tags);
        }));
        return deletedTag;
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to delete Tag ${name}`);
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
export function getCollection(): Collection<Tag> {
    if (!tagCollection) {
        throw new DatabaseError("Collection is not defined. Db should have been initialized properly before use.");
    }
    return tagCollection;
}