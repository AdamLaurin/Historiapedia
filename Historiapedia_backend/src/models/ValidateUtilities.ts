import * as tagModel from "./TagModel.js";
import { URL } from "url";

/**
 * checks if the content page title is valid (not empty)
 * @param title 
 * @returns true if the string is not empty, false otherwise
 */
async function isValidArticle(title: string, tags: string[], images: string[]) {
    if (!title || !tags) return false;

    let isTagsValid = true;
    await Promise.all(tags.map(async (tag) => {
        try {
            const isValid = await tagModel.getTag(tag);
            if (!isValid)
                isTagsValid = false
            return true
        } catch (err: unknown) {
            isTagsValid = false;
        }
    }));
    const imageValidationResults = await Promise.all(images.map(async (url) => {
        return await isValidImageSource(url);
    }));
    const areImagesValid = imageValidationResults.every(Boolean);

    return isTagsValid && areImagesValid;
}

async function isValidImageSource(url: string): Promise<boolean> {
    function isValidImageUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return /\.(jpeg|jpg|gif|png|webp|bmp|svg)$/i.test(parsed.pathname);
    } catch {
        return false;
    }
}

async function imageExists(url: string): Promise<boolean> {
    try {
        const response = await fetch(url, { method: 'HEAD' });
        const contentType = response.headers.get('content-type') || '';
        return response.ok && contentType.startsWith('image/');
    } catch (err) {
        return false;
    }
}

    if (!isValidImageUrl(url)) return false;
    return await imageExists(url);
}



export { isValidArticle };