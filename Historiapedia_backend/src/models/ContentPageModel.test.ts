
const dbname: string = "oldContinent_db_test";
const URL: string = `${process.env.URL_PRE}${process.env.MONGO_PWD}${process.env.URL_POST}`;


import {MongoError, Db, Collection, Document, MongoClient} from "mongodb";

//import { DatabaseError } from "./DatabaseError";

import * as model from "./ContentPageModel";
import { InvalidInputError } from "./InvalidInputError";
import { MongoMemoryServer } from "mongodb-memory-server";
import { logger } from "../logger";

const IMG_DEF: string = "https://ralfvanveen.com/wp-content/uploads/2021/06/Placeholder-_-Glossary.svg";

const contentPageData =[
    {
        title:"HomePage",
        paragraphs: "blah...blah...blah...blah",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags: []
    },
    {
        title:"AboutPage",
        paragraphs: "I am the ME!",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags: []
    },
    {
        title:"ContactUs",
        paragraphs: "Contact ME!!!",
        images: [],
        tags: []
    },
    {
        title:"Article1",
        paragraphs: "blah...blah...blah...blah",
        images: [IMG_DEF,IMG_DEF],
        tags: []
    },
    {
        title:"Article2",
        paragraphs: "blah...blah...blah...blah",
        images: [IMG_DEF,IMG_DEF,IMG_DEF,IMG_DEF,IMG_DEF],
        tags: []
    },
    {
        title:"Article3",
        paragraphs: "blah...blah...blah...blah",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags: []
    },
];



//increase timeout period
vi.setConfig({testTimeout: 20_000});

// let client: MongoClient | undefined;

let mongod: MongoMemoryServer;

let collection: Collection<model.contentPage>;

beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    logger.info('Mock Database created');
});

afterAll(async () => {
    await mongod.stop();
    logger.info("Mock Database stopped");
});

beforeEach(async () => {
    const uri = mongod.getUri();
    try {
        await model.initialize(dbname, true, uri);
        collection = model.getCollection();
    } catch (err: unknown) {
        if (err instanceof Error) {
            logger.info(err.message);
        } else {
            logger.info("An unknown error occured.");
        }
    }
},15000);

afterEach(async () => {
    await model.close();
});



const generateArticleData = () => {
    const index = Math.floor((Math.random() * contentPageData.length));
    return contentPageData.slice(index,index+1)[0];
}

/* ============================================== */
// ADD functionality testing
/* ============================================== */

test('There should be only one entry in the database', async () => {
    const {title, paragraphs, images, tags} = generateArticleData();

    const result = await model.addArticle(title,paragraphs,images,tags);

    const results = await collection.find().toArray();

    expect(result.title).toBe(results[0].title);
    expect(result.paragraphs).toBe(results[0].paragraphs);
    expect(result.images).toEqual(results[0].images);
    expect(result.tags).toEqual(results[0].tags);
});

test('there should be multiple entries in the database', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();

    const result1 = await model.addArticle("alt1", entry1.paragraphs, entry1.images, entry1.tags);
    const result2 = await model.addArticle("alt2", entry2.paragraphs, entry2.images, entry2.tags);

    const results = await collection.find().toArray();

    expect(results.length).toEqual(2);
});

test('Not having a title should throw an error', async () => {


    const collection = model.getCollection().find();

    await expect(model.addArticle("","wehghfvwef",["1","2","3"],[])).rejects.toThrow(InvalidInputError);
});

/* ============================================== */
// READ functionalities testing
/* ============================================== */

test('fetching for an existing entry should return the correct information', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);

    const result = await model.getArticle(entry3.title);

    expect(result.title).toBe(entry3.title);
    expect(result.paragraphs).toBe(entry3.paragraphs);
    expect(result.images).toEqual(entry3.images);
    expect(result.tags).toEqual(entry3.tags);
});


test('providing a article title that is not found in the database should throw an error', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);

    await expect(model.getArticle("jhfbwehgfbwe")).rejects.toThrow(InvalidInputError);

});

test('fetching all articles should return the correct amount of entries', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);

    const result = await model.getAllArticles();

    expect(result.length).toEqual((await collection.find().toArray()).length);
});

/* ============================================== */
// UPDATE functionalities testing
/* ============================================== */

test('updating an entire entry should replace it with the correct information', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);

    const entryToUpdate = generateArticleData();

    const result = await model.updateArticle(entry2.title, "helloGuys", "yap,yap,yap", ["catPic","dogPic","picture"], []);

    expect(result.title).toBe("helloGuys");
    expect(result.paragraphs).toBe("yap,yap,yap");
    expect(result.images).toEqual(["catPic","dogPic","picture"]);
    expect(result.tags).toEqual([]);
});

/* ============================================== */
// DELETE functionalities testing
/* ============================================== */

test('Deleting an article should remove from it the database', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);
    const entry = await model.addArticle("Delete Me", "Alt+f4 me pls", [], []);

    await model.deleteArticleByName("Delete Me");

    const originalCount = 6
    const results = await collection.find().toArray();

    await expect(model.getArticle(entry.title)).rejects.toThrow(InvalidInputError);
    expect(results.length).toBe(6-1);
    
});

test('Not providing a title that exist in the database should throw an error', async () => {
    const entry1 = generateArticleData();
    const entry2 = generateArticleData();
    const entry3 = generateArticleData();
    const entry4 = generateArticleData();
    const entry5 = generateArticleData();

    await model.addArticle("entry1.title", entry1.paragraphs, entry1.images, entry1.tags);
    await model.addArticle("entry2.title", entry2.paragraphs, entry2.images, entry2.tags);
    await model.addArticle("entry3.title", entry3.paragraphs, entry3.images, entry3.tags);
    await model.addArticle("entry4.title", entry4.paragraphs, entry4.images, entry4.tags);
    await model.addArticle("entry5.title", entry5.paragraphs, entry5.images, entry5.tags);

    await expect(model.deleteArticleByName("")).rejects.toThrow(InvalidInputError);
});
