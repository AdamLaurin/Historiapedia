import app from './../app.js';
import supertest from 'supertest';

import * as model from './../models/ContentPageModel.js';
import { MongoMemoryServer } from 'mongodb-memory-server';
import {logger} from './../logger.js';
import { title } from 'process';

const testRequest = supertest(app);
let mongod: MongoMemoryServer;
const dbname: string = "contentPage_db_test";

const IMG_DEF: string = "https://ralfvanveen.com/wp-content/uploads/2021/06/Placeholder-_-Glossary.svg";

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

//=================================================================
// Application endpoint testing.
//=================================================================

// READ ONE
test("/GET /:title success case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const testResponse = await testRequest.get(`/contentPages/${newArticle.title}`);
    expect(testResponse.status).toBe(200);
});

test("/GET /:title failure case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    const testResponse = await testRequest.get(`/contentPages/${newArticle.title}`);
    expect(testResponse.status).toBe(400);
});

test("/GET /:title failure case (connection terminated)", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.close();

    const testResponse = await testRequest.get(`/contentPages/${newArticle.title}`);
    expect(testResponse.status).toBe(500);
});

// CREATE
test("/POST /new success case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    const testResponse = await testRequest.post("/contentPages/new").send({
        title: newArticle.title,
        paragraphs: newArticle.paragraphs,
        images: newArticle.images,
        tags: newArticle.tags,
    });

    expect(testResponse.status).toBe(200);
});

test("/POST /new failure case", async () => {
    const newArticle: model.contentPage = {
        title: "",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    const testResponse = await testRequest.post("/contentPages/new").send({
        title: newArticle.title,
        paragraphs: newArticle.paragraphs,
        images: newArticle.images,
        tags: newArticle.tags,
    });

    expect(testResponse.status).toBe(400);
});

test("/POST /new failure case (connection terminated)", async () => {
    const newArticle: model.contentPage = {
        title: "hello",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.close();

    const testResponse = await testRequest.post("/contentPages/new").send({
        title: newArticle.title,
        paragraphs: newArticle.paragraphs,
        images: newArticle.images,
        tags: newArticle.tags,
    });

    expect(testResponse.status).toBe(500);
});

// UPDATE
test("/PUT /updatedarticle success case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const updatedArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };



    const testResponse = await testRequest.put(`/contentPages/updatedarticle`).send({
        originalTitle: newArticle.title,
        title: updatedArticle.title,
        paragraphs: updatedArticle.paragraphs,
        images: updatedArticle.images,
        tags: updatedArticle.tags,
    });
    expect(testResponse.status).toBe(200);
});

test("/PUT /updatedarticle failure case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const updatedArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };



    const testResponse = await testRequest.put(`/contentPages/updatedarticle`).send({
        originalTitle: "smthin",
        title: updatedArticle.title,
        paragraphs: updatedArticle.paragraphs,
        images: updatedArticle.images,
        tags: updatedArticle.tags,
    });
    expect(testResponse.status).toBe(400);
});

test("/PUT /updatedarticle failure case (connection terminated)", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const updatedArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };

    await model.close();

    const testResponse = await testRequest.put(`/contentPages/updatedarticle`).send({
        originalTitle: "smthin",
        title: updatedArticle.title,
        paragraphs: updatedArticle.paragraphs,
        images: updatedArticle.images,
        tags: updatedArticle.tags,
    });
    expect(testResponse.status).toBe(500);
});

// DELETE
test("/DELETE /removed success case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)


    let testResponse = await testRequest.delete(`/contentPages/removed`).send({
        title:newArticle.title
    });
    expect(testResponse.status).toBe(200);

    await expect(model.getArticle(newArticle.title)).rejects.toThrow();
});

test("/DELETE /removed failure case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)


    let testResponse = await testRequest.delete(`/contentPages/removed`).send({
        title:"deleteMeNot"
    });
    expect(testResponse.status).toBe(400);
});

// test("/DELETE /removed failure case (connection terminated)", async () => {
//     const newArticle: model.contentPage = {
//         title: "title1",
//         paragraphs: "stuff, stuff, stuff",
//         images: ["img1","img2","img3"],
//         tags:["tag1","tag2","tag3"]
//     };
//     await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

//     model.close();

//     let testResponse = await testRequest.delete(`/contentPages/removed`).send({
//         title:newArticle.title
//     });
//     expect(testResponse.status).toBe(500);

//     const result = await model.getArticle(newArticle.title);

//     expect(result.title).toBe(newArticle.title);
//     expect(result.paragraphs).toBe(newArticle.paragraphs);
//     expect(result.images).toEqual(newArticle.images);
//     expect(result.tags).toEqual(newArticle.tags);
// });

// READ ALL
test("/GET /all success case", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const newArticle2: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle2.title, newArticle2.paragraphs, newArticle2.images, newArticle2.tags)

    const newArticle3: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle3.title, newArticle3.paragraphs, newArticle3.images, newArticle3.tags)

    const testResponse = await testRequest.get(`/contentPages/all`);
    expect(testResponse.status).toBe(200);
});

test("/GET /all failure case (no entries)", async () => {
    const testResponse = await testRequest.get(`/contentPages/all`);
    expect(testResponse.status).toBe(500);
});

test("/GET /all failure case (connection terminated)", async () => {
    const newArticle: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle.title, newArticle.paragraphs, newArticle.images, newArticle.tags)

    const newArticle2: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle2.title, newArticle2.paragraphs, newArticle2.images, newArticle2.tags)

    const newArticle3: model.contentPage = {
        title: "title1",
        paragraphs: "stuff, stuff, stuff",
        images: [IMG_DEF,IMG_DEF,IMG_DEF],
        tags:[]
    };
    await model.addArticle(newArticle3.title, newArticle3.paragraphs, newArticle3.images, newArticle3.tags)

    await model.close();

    const testResponse = await testRequest.get(`/contentPages/all`);
    expect(testResponse.status).toBe(500);
});
