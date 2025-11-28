const dbname: string = "ContentPageDB"
import dotenv from "dotenv"
dotenv.config();
import { MongoError, Db, Collection, Document, MongoClient } from "mongodb";

import * as validateUtils from "./ValidateUtilities.js";
import { DatabaseError } from "./DatabaseError.js";
import { InvalidInputError } from "./InvalidInputError.js";

import { logger } from "../logger.js";

/**
 * Represents the values stored in the ContentPage database
 * The title must be unique, to be able to effectively navigate the wiki
 * paragraphs are an array of strings to represent the text blocks in an article
 * images are an array of strings
 * tags come from the other database, they're foreign keys essentially.
 */
interface contentPage {
    title: string,
    paragraphs: string,
    images: string[],
    tags: string[]
}

let client: MongoClient;
let articleCollection: Collection<contentPage> | undefined;



/**
 * Initializes the database for CRUD operations, if database does not exist, creates it, if it exists, connect to it.
 * @param Name of the database to connect to
 * @param boolean that controls if the database is to be reset 
 * @returns either a client connection to the database or undefined
 */
async function initialize(dbname: string, resetflag: boolean, url: string): Promise<MongoClient | undefined> {
    try {

        client = new MongoClient(url);

        await client.connect();

        logger.info("Connected to MongoDb");

        const db: Db = client.db(dbname);

        let collectionCursor = db.listCollections({ name: "ContentPage" });
        let collectionArray = await collectionCursor.toArray();
        if (collectionArray.length == 0) {
            const collation = { locale: "en", strength: 1 };
            await db.createCollection("ContentPage", { collation: collation });
        }
        articleCollection = db.collection("ContentPage");

        if (resetflag && collectionArray.length > 0) {
            await articleCollection.drop();
        }
        return client

    } catch (err: unknown) {
        if (err instanceof (MongoError)) {
            logger.error("MongoDB connection failed:", err.message);
        } else if (err instanceof DatabaseError) {
            logger.error("Error while accessing the database");
        } else {
            logger.error("Unexpected error", err);
        }
        return undefined
    }
}
/**
 * Closes the database connection.
 */
async function close() {
    try {
        await client.close()
        logger.info("MongoDb connection terminated");
    } catch (err: unknown) {
        if (err instanceof Error) {
            logger.error(err.message);
        } else {
            logger.error("Unknown error occurred during beforeEach in unit tests");
        }
    }
}

/**function used only for unit testing purposes */
function getCollection(): Collection<contentPage> {
    if (!articleCollection) {
        throw new DatabaseError("Collection is not defined. Db should have been initialized properly before use.");
    }
    return articleCollection;
}
// =========================================
// CRUD Operations
// =========================================

// CREATE

/**
 * Creates a new entry in Content Page database.
 * @param name of the new article to be added. Title must be unique 
 * @param list of paragraphs of the content page. The Content Page may contain no paragraphs 
 * @param list string urls for images The Content Page may contain no images 
 * @param list of valid tags from the tags database.
 * @returns the new article that was created
 */
async function addArticle(name: string, paragraphs: string, images: string[], tags: string[]): Promise<contentPage> {

    //Need to rework the validateUtils checks
    if (!(await validateUtils.isValidArticle(name, tags, images))) {
        logger.error("Input is invalid");
        throw new InvalidInputError("Error with inputs, an attribute is missing or is invalid for the entry.");
    }
    try {
        const newArticle: contentPage = { title: name, paragraphs: paragraphs, images: images, tags: tags };
        if (!await articleCollection?.findOne({ title: newArticle.title })){
            await articleCollection?.insertOne(newArticle);
            return newArticle;
        } else {
            throw new InvalidInputError(`Invalid article name provided; article with title: ${name} already exists`);
        }
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            logger.error(err.message);
            throw new DatabaseError(err.message);
        } else if (err instanceof Error) {
            throw new DatabaseError();
        } else if (err instanceof InvalidInputError) {
            throw new InvalidInputError(err.message);
        }
        else {
            logger.error("Unexpected Error", err);
            throw new DatabaseError("Unexpected Error");
        }
    }
}


// READ ONE

/**
 * Fetches a single article based on a title.
 * @param name of the article to search for 
 * @returns the article object that was searched for
 */
async function getArticle(name: string): Promise<contentPage> {

    try {
        if (!articleCollection) {
            throw new DatabaseError("The database was not initialized.");
        }
        if (!name) {
            throw new InvalidInputError("A title must be provided to search the database");
        }

        const match = await articleCollection.findOne<contentPage>({ title: name });
        if (!match) {
            throw new InvalidInputError("Search didn't return anything.");
        } else {
            return match;
        }

    } catch (error: unknown) {
        if (error instanceof MongoError) {
            throw new DatabaseError("Error with the Database connection");
        } else if (error instanceof InvalidInputError) {
            throw error;
        } else if (error instanceof DatabaseError) {
            throw error;
        } else {
            throw new DatabaseError("Unexpected error occurred. This shouldn't happen!");
        }
    }
}

// READ ALL

/**
 * Fetches all articles in the database.
 * @returns a list of all articles in the database
 */
async function getAllArticles(): Promise<contentPage[]> {
    if (!articleCollection) {
        throw new DatabaseError("The database was not initialized.");
    }
    try {
        const cursor = await articleCollection.find<contentPage>({});
        const allVehicles: contentPage[] = await cursor.toArray();
        if (allVehicles.length == 0) {
            throw new DatabaseError("no entries were found");
        }
        return allVehicles;
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            throw new DatabaseError("There was an error connecting to the Database.");
        } else if (err instanceof DatabaseError) {
            throw new DatabaseError(err.message + "Failed to fetch all articles in the database.");
        } else {
            throw new DatabaseError("Unexpected error occurred. This shouldn't happen!");
        }
    }
}

/**
 * Fetches all articles which have a specific tag.
 * @param tag the name of the tag by which articles should be filtered.
 * @returns an array of articles which contain the specified tag. If no articles contain
 * that tag, returns an empty array.
 */
export async function getArticlesByTag(tag: string): Promise<Array<contentPage>> {
    if (!articleCollection) {
        throw new DatabaseError("The database was not initialized.");
    }
    try {
        const cursor = articleCollection.find<contentPage>({ tags: { $in: [tag] } });
        return await cursor.toArray();
    } catch (err: unknown) {
        if (err instanceof Error) {
            throw new DatabaseError("Unable to retrieve articles from database: " + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}

// UPDATE 

/**
 * Updates the title, paragraphs, images and tags of an article.
 * 
 * @param title of the original article. The article must exist
 * @param title of the newly updated article. The new title cannot be null or empty and must be unique.
 * @param paragraphs of the newly updated article. The new paragraphs cannot be null or empty.
 * @param images of the newly updated article. The new images cannot be null or empty.
 * @param tags of the newly updated article. The new tags cannot be null or empty and must correspond to existing tags.
 * @returns the updated article object
 */
async function updateArticle(originalTitle: string, newTitle: string, newParagraphs: string, newImages: string[], newTags: string[]): Promise<contentPage> {
    if (!articleCollection) {
        throw new DatabaseError("The database was not initialized.");
    }
    try {
        if (await validateUtils.isValidArticle(newTitle, newTags, newImages) && await getArticle(originalTitle)) {
            const updatedArticle: contentPage = { title: newTitle, paragraphs: newParagraphs, images: newImages, tags: newTags };
            
            if (!await articleCollection?.findOne({ title: updatedArticle.title }) || updatedArticle.title == originalTitle){
                await articleCollection.updateOne(
                    { title: originalTitle },
                    { $set: { title: newTitle, paragraphs: newParagraphs, images: newImages, tags: newTags } }
                );

                return await getArticle(newTitle);
            } else {
                throw new InvalidInputError("A article with the same title already exists, please choose a different title.");
            }
        } else {
            throw new InvalidInputError("Error with inputs, an attribute is missing or invalid for the entry.");
        }
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            throw new DatabaseError("There was an error connecting to the Database.");
        } else if (err instanceof DatabaseError) {
            throw new DatabaseError(err.message + "Failed to update the article.");
        } else if (err instanceof InvalidInputError) {
            throw err
        } else {
            throw new Error("Unexpected error occurred. This shouldn't happen!");
        }
    }
}

// DELETE

/**
 * Deletes an article based on its title.
 * @param title of the article to be deleted 
 * @returns The article that was deleted
 */
async function deleteArticleByName(title: string): Promise<contentPage> {
    try {
        if (!articleCollection) {
            throw new DatabaseError("The database was not initialized.");
        }
        if (!title) {
            throw new InvalidInputError("No article name was submitted to delete");
        }
        const match: contentPage = await getArticle(title);
        if (await articleCollection.deleteOne({ title: title })) {
            return match;
        } else {
            throw new InvalidInputError("No entries were found to delete");
        }
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            throw new DatabaseError("There was an error connecting to the Database.");
        } else if (err instanceof DatabaseError) {
            throw new DatabaseError(err.message + "The entry to be deleted was not found.");
        } else if (err instanceof InvalidInputError) {
            throw err;
        } else {
            throw new Error("Unexpected error occurred. This shouldn't happen!");
        }
    }
}

export { contentPage, initialize, addArticle, close, getCollection, getArticle, getAllArticles, updateArticle, deleteArticleByName }