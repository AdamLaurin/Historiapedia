/**
 * Represents a content page with a title, body content, images, and tags.
 *
 * @interface ContentPage
 * @property {string} _id - The unique identifier for the content page.
 * @property {string} title - The title of the content page.
 * @property {string} paragraphs - The main textual content of the page.
 * @property {string[]} images - An array of image URLs associated with the page.
 * @property {string[]} tags - A list of tags categorizing the content.
 */
export interface ContentPage{
    _id: string,
    title: string,
    paragraphs: string,
    images: string[],
    tags: string[]
}
