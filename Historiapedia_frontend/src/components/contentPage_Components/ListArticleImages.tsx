
import { JSX } from "react";
import { ImageList, ImageListItem } from "@mui/material";

/**
 * `ListArticleImages` component that displays a list of images using Material UI's `ImageList`.
 * 
 * Each image is rendered using responsive `srcSet` and `src` attributes to ensure optimal performance
 * and quality across different screen densities.
 * 
 * This component is useful for rendering images related to an article, gallery, or content page.
 *
 * @component
 * @param {Object} props - The component props.
 * @param {string[]} props.images - An array of image URLs to be displayed in the list.
 * @returns {JSX.Element} A component that displays the given list of images in a vertical image list.
 *
 * @example
 * <ListArticleImages images={["/images/tank1.jpg", "/images/tank2.jpg"]} />
 */
export function ListArticleImages ({images}: {images:string[] }): JSX.Element {
    return (
        <div className="images">
            <ImageList sx={{ width: 500, height: 450 }} cols={1} >
                {images.map((item) => (
                    <ImageListItem key={item}>
                    <img
                        srcSet={`${item}?w=164&h=164&fit=crop&auto=format&dpr=2 2x`}
                        src={`${item}?w=164&h=164&fit=crop&auto=format`}
                        loading="lazy"
                    />
                    </ImageListItem>
                ))}
            </ImageList>
        </div>
        
    );
}

