# Gallery Layout

<p align="center">
<img src="./playground/public/icon.svg" alt="Gallery Layout Logo" width="180" />
</p>


| Package | Version | Downloads |
| :--- | :--- | :--- |
| `gallery-layout` | [![NPM version](https://img.shields.io/npm/v/gallery-layout?color=yellow)](https://www.npmjs.com/package/gallery-layout) | [![NPM Downloads](https://img.shields.io/npm/dm/gallery-layout?color=orange)](https://www.npmjs.com/package/gallery-layout) |
| `tiptap-extension-gallery-layout` | [![NPM version](https://img.shields.io/npm/v/tiptap-extension-gallery-layout?color=yellow)](https://www.npmjs.com/package/tiptap-extension-gallery-layout) | [![NPM Downloads](https://img.shields.io/npm/dm/tiptap-extension-gallery-layout?color=orange)](https://www.npmjs.com/package/tiptap-extension-gallery-layout) |


Gallery Layout is a library for creating beautiful photo galleries. It can be used freely or depending on <a href="https://tiptap.dev">Tiptap</a>. I refer to the standalone usage as the **Core Library** and the Tiptap-dependent usage as the **Tiptap Extension**


- The **Core Library** is zero-dependency, lightweight, and framework-agnostic.
- The **Tiptap Extension** requires a dependency: specifically, it needs `gallery-layout` as the styling engine resides there, and requires `@tiptap/core` installed to make it work


I got the inspiration for this project from reading <a href="https://antfu.me/posts/hello-tokyo">antfu's blog</a>. It featured a beautiful gallery layout, so I wanted to create a project that people could use without having to build it from scratch. Currently, there are only 2 layout styles, each with its own settings, namely scroll layout and grid layout

## Demo

For a live demo, please visit the [Gallery Layout Demo](https://gallery-layout-playground.vercel.app/)

## Installation

- Use the installation via the `Core Library` if you want to use it with Vanilla Javascript or with your preferred framework

  ```bash
  pnpm add gallery-layout
  ```

    for `Core Library` usage see [Core Library Usage](#core-library-usage)

<br>

- Use the installation via the `Tiptap Extension` if you want to use it within the <a href="https://tiptap.dev">Tiptap</a> rich text:

  ```bash
  pnpm add tiptap-extension-gallery-layout gallery-layout @tiptap/core
  ```

  > **Note:** `@tiptap/core` and `gallery-layout` are strictly required as Peer Dependencies for the extension to function properly

  > **Compatibility:** This extension requires **Tiptap v2.0.0** or higher. It is not compatible with Tiptap v1

  for `Tiptap Extension` usage, see [Tiptap Extension Usage](#tiptap-extension-usage)

## Core Library Usage

This core library is suitable for you if you don't use Tiptap's rich text features and want to use it with Vanilla Javascript or with your preferred framework:

### Vanilla Javascript

To use the core library, you need a container element, and then you just pass your images to the `createGallery` function

**Important:** Don't forget to import the CSS file!

```html
<!-- index.html -->
<div id="my-gallery"></div>
```

```javascript
// main.js
import { createGallery } from 'gallery-layout'
import 'gallery-layout/style.css' // Required for styling!

const container = document.getElementById('my-gallery')

const images = [
  { src: '/photo1.jpg', alt: 'Beautiful scenery', title: 'Kyoto Trip' },
  { src: '/photo2.jpg', alt: 'City night', title: 'Tokyo Vibes' },
]

createGallery(container, {
  layout: 'grid', // 'grid' or 'scroll'
  size: 'medium', // 'extra-small', 'small', 'medium', 'large', 'extra-large', or custom CSS width
  images: images,
  captions: true, // Show titles under images
  lightbox: true, // Enable click to zoom
})
```

### React & Next.js

Using it in React requires a `useRef` and a `useEffect` since this library interacts directly with the DOM

```tsx
import { useEffect, useRef } from 'react'
import { createGallery } from 'gallery-layout'
import 'gallery-layout/style.css'

export default function MyGallery() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const gallery = createGallery(containerRef.current, {
      layout: 'scroll',
      size: 'large',
      images: [
        { src: '/photo1.jpg', alt: 'Photo 1', title: 'title one' },
        { src: '/photo2.jpg', alt: 'Photo 2', title: 'title two' },
      ],
    })

    return () => gallery.destroy()
  }, [])

  return <div ref={containerRef}></div>
}
```

### Vue

Using it in Vue requires a template `ref` and the `onMounted` lifecycle hook

```vue
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { createGallery } from 'gallery-layout'
import 'gallery-layout/style.css'

const galleryContainer = ref(null)
let gallery = null

onMounted(() => {
  if (galleryContainer.value) {
    gallery = createGallery(galleryContainer.value, {
      layout: 'scroll',
      size: 'large',
      images: [
        { src: '/photo1.jpg', alt: 'Photo 1', title: 'title one' },
        { src: '/photo2.jpg', alt: 'Photo 2', title: 'title two' },
      ],
    })
  }
})

onUnmounted(() => {
  gallery?.destroy()
})
</script>

<template>
  <div ref="galleryContainer"></div>
</template>
```

### Svelte

Using it in Svelte requires the `bind:this` directive and the `onMount` lifecycle hook

```svelte
<script>
  import { onMount } from 'svelte';
  import { createGallery } from 'gallery-layout';
  import 'gallery-layout/style.css';

  let galleryContainer;

  onMount(() => {
    if (!galleryContainer) return;

    const gallery = createGallery(galleryContainer, {
      layout: 'scroll',
      size: 'large',
      images: [
        { src: '/photo1.jpg', alt: 'Photo 1', title: 'title one' },
        { src: '/photo2.jpg', alt: 'Photo 2', title: 'title two' },
      ],
    });

    return () => gallery.destroy();
  });
</script>

<div bind:this={galleryContainer}></div>
```

## Tiptap Extension Usage

Tiptap extensions are for you if you use <a href="https://tiptap.dev">Tiptap rich text</a> in your project. I recommend using it if your project is already using <a href="https://tiptap.dev">Tiptap</a>, as there are several advantages to using it. You can check out those benefits [here](#built-in-interactive-toolbar)

### Quick Start

To use the Gallery within your Tiptap editor, simply add the `GalleryExtension` to your extensions list

> **Note:** This extension is built with pure Vanilla JavaScript, which means it is **100% framework-agnostic**. Whether you use Tiptap in React, Vue, Svelte, or Vanilla JS, the installation and command usage remain exactly the same

**Important:** You must also import the CSS from the core library for the gallery to render correctly!

#### Example (using React)

```tsx
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

// 1. Import the extension and the core CSS
import { GalleryExtension } from 'tiptap-extension-gallery-layout'
import 'gallery-layout/style.css'

export default function MyEditor() {
  // The way you initialize Tiptap depends on your framework
  const editor = useEditor({
    extensions: [
      StarterKit,
      // 2. Add it to your extensions array! Works the same in Vue/Svelte.
      GalleryExtension.configure({
        // Handle image uploads securely to avoid Base64 performance issues
        onUpload: async (files) => {
          // Example: Upload to your own server/S3 and return the URL array
          // const urls = await myServerUploadService(files);
          // return urls;

          // For prototyping, you can use ObjectURLs:
          return files.map((file) => URL.createObjectURL(file))
        },
      }),
    ],
    content: '<p>Write your amazing story here...</p>',
  })

  // 3. Command to insert a gallery programmatically (Identical across all frameworks)
  const insertMyGallery = () => {
    if (!editor) return

    const myImages = [
      { src: '/photo1.jpg', alt: 'Mountain', title: 'Everest' },
      { src: '/photo2.jpg', alt: 'River', title: 'Amazon' },
    ]

    editor.chain().focus().insertGallery(myImages).run()
  }

  return (
    <div>
      <button onClick={insertMyGallery}>Insert Gallery</button>
      <EditorContent editor={editor} />
    </div>
  )
}
```

### Built-in Interactive Toolbar

The best part about the Tiptap extension is its **built-in NodeView Toolbar**

Once a gallery is inserted, simply click on it inside the editor. A beautiful floating toolbar and settings panel will appear, allowing you and your users to:

- **Add Images**: Add new images to an existing gallery on the fly via the `+ Image` button. This feature includes a custom modal ensuring every new image has proper **Alt Text** for accessibility
  - _How Image Upload Works_: By default, if a user clicks `+ Image`, the library converts the selected files into **Base64** strings. However, Base64 is highly discouraged in production as it bloats database size and degrades editor performance.
  - _Best Practice (The `onUpload` API)_: To securely upload images to your own server (e.g., AWS S3, Cloudinary), you should provide an `onUpload` callback in the extension options. When provided, the library hands the files over to your function and waits for you to return the final image URLs!
- **Change Layouts**: Switch between `scroll` and `grid` layouts instantly
- **Adjust Sizes**: Pick from preset sizes (`extra-small`, `small`, `medium`, `large`, `extra-large`), or set a **Custom width**
- **Alignment**: Automatically appears when using Custom Width, allowing you to align the gallery container to the `left`, `center`, or `right` of the article
- **Edit Titles**: Add or change the title directly for each image
- **Toggle Features**: Turn captions, lightbox, and optional prev/next lightbox navigation on or off on the fly
- **Caption Position**: Choose from 12 different positions (e.g., `top-left`, `overlay-bottom-center`)
- **Caption Size**: Adjust the font size of the captions
- **Layout-Specific Options**:
  - **Snap Scroll**: (For `scroll` layout) Enable or disable smooth CSS scroll-snapping so images always perfectly align to the center/edge when swiping
  - **Columns**: (For `grid` layout) Force a specific number of columns instead of using the automatic responsive grid
- **Styling Overrides**: Set custom CSS aspect ratios (e.g. `16/9`), image gaps, and border radius
- **Hover Pointer**: Force the mouse cursor to a pointer when hovering over images to indicate clickability (useful if lightbox is on)
- **Reorder Images**: Freely drag and drop photos to any position in both `grid` and `scroll` layouts using the `⋮⋮` drag handle (or press `←` / `→` when focused on the handle for keyboard accessibility), while keeping image clicks dedicated to Lightbox preview
- **Delete Images**: Remove individual images easily

You don't need to build any custom UI to manage the gallery's appearance; it's completely handled by the extension

## API

### 1. `GalleryImage` (Array of Images)

Every image object passed to the gallery must follow this structure:

| Property | Type     | Default     | Required | Description                                         |
| -------- | -------- | ----------- | -------- | --------------------------------------------------- |
| `src`    | `string` | -           | **Yes**  | URL of the image                                    |
| `alt`    | `string` | -           | **Yes**  | Accessibility description for screen readers        |
| `title`  | `string` | `undefined` | No       | Text displayed as the caption (if `captions: true`) |

### 2. `GalleryOptions` (Core Configuration)

The `createGallery(container, options)` function accepts the following options:

| Option            | Type                                                                                                                                                                                                                                                 | Default           | Description                                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------- |
| `images`          | `GalleryImage[]`                                                                                                                                                                                                                                     | -                 | **(Required)** Array of image objects to display              |
| `layout`          | `"scroll" \| "grid"`                                                                                                                                                                                                                                 | `"scroll"`        | The core arrangement behavior of the gallery                  |
| `size`            | `"extra-small" \| "small" \| "medium" \| "large" \| "extra-large" \| string`                                                                                                                                                                         | `"medium"`        | Visual size scale of the gallery                              |
| `captions`        | `boolean`                                                                                                                                                                                                                                            | `false`           | If `true`, renders the image `title` as a visible caption     |
| `captionPosition` | `"top-left" \| "top-center" \| "top-right" \| "bottom-left" \| "bottom-center" \| "bottom-right" \| "overlay-top-left" \| "overlay-top-center" \| "overlay-top-right" \| "overlay-bottom-left" \| "overlay-bottom-center" \| "overlay-bottom-right"` | `"bottom-center"` | Position of the caption relative to the image                 |
| `captionSize`     | `string`                                                                                                                                                                                                                                             | `undefined`       | Custom CSS font size for captions (e.g. `14px`, `0.9rem`)     |
| `lightbox`        | `boolean \| { navigation?: boolean; loop?: boolean }`                                                                                                                                                                                                 | `false`           | Enables built-in click-to-zoom lightbox. Set `{ navigation: true }` to enable prev/next arrows, keyboard arrows, and swipe when more than 1 image is present |
| `onImageClick`    | `(image: GalleryImage, index: number) => void`                                                                                                                                                                                                         | `undefined`       | Callback fired when an image is clicked or activated via keyboard (useful for custom lightboxes)                                                             |
| `lazyLoad`        | `boolean`                                                                                                                                                                                                                                            | `true`            | Automatically adds `loading="lazy"` to all images             |
| `align`           | `"left" \| "center" \| "right"`                                                                                                                                                                                                                      | `undefined`       | Alignment of the entire gallery container                     |
| `snap`            | `boolean`                                                                                                                                                                                                                                            | `true`            | Enables CSS scroll-snapping (only applies to `scroll` layout) |
| `gap`             | `string`                                                                                                                                                                                                                                             | `undefined`       | Custom CSS gap overrides (e.g. `16px`)                        |
| `radius`          | `boolean \| string`                                                                                                                                                                                                                                  | `undefined`       | Custom CSS border-radius overrides                            |
| `aspectRatio`     | `string`                                                                                                                                                                                                                                             | `undefined`       | Custom aspect ratio overrides (e.g. `16/9`)                   |
| `columns`         | `number \| { mobile?: number; tablet?: number; desktop?: number }`                                                                                                                                                                                   | `undefined`       | Fixed or responsive column count overrides (only applies to `grid` layout) |
| `pointer`         | `boolean`                                                                                                                                                                                                                                            | `false`           | Forces a pointer cursor over images                           |

#### Return Value (`GalleryInstance`)

`createGallery(container, options)` returns a `GalleryInstance` object:

| Method      | Signature    | Description                                                                        |
| ----------- | ------------ | ---------------------------------------------------------------------------------- |
| `destroy()` | `() => void` | Closes any open lightbox, removes rendered DOM, and resets container styles/state  |

### 3. Tiptap Extension Options

If you use the Tiptap extension, you can pass default configurations when registering the extension. These act as the fallback values for all gallery nodes in your editor

| Option                      | Type                                                                          | Default     | Description                                                                               |
| --------------------------- | ----------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `defaultLayout`             | `"scroll" \| "grid"`                                                          | `"scroll"`  | The layout applied to newly inserted galleries                                            |
| `defaultSize`               | `"extra-small" \| "small" \| "medium" \| "large" \| "extra-large" \| string`  | `"medium"`  | The size applied to newly inserted galleries (supports presets or custom CSS width)       |
| `defaultAlign`              | `"left" \| "center" \| "right"`                                               | `"left"`    | Default alignment for the gallery container                                               |
| `defaultCaptions`           | `boolean`                                                                     | `true`      | Default toggle state for captions                                                         |
| `defaultLightbox`           | `boolean`                                                                     | `false`     | Default toggle state for the lightbox                                                     |
| `defaultLightboxNavigation` | `boolean`                                                                     | `false`     | Default toggle state for prev/next lightbox navigation (applies when lightbox is enabled) |
| `defaultGap`                | `string`                                                                      | `"16px"`    | Default CSS gap between images                                                            |
| `defaultRadius`             | `string`                                                                      | `"4px"`     | Default CSS border-radius for images                                                      |
| `defaultCaptionSize`        | `string`                                                                      | `"14px"`    | Default CSS font size for captions                                                        |
| `defaultAspectRatio`        | `string`                                                                      | `"auto"`    | Default CSS aspect ratio                                                                  |
| `HTMLAttributes`            | `object`                                                                      | `{}`        | Custom HTML attributes to add to the rendered node                                        |
| `onUpload`                  | `(files: File[]) => Promise<string[]>`                                        | `undefined` | Callback for handling image uploads. If provided, overrides the default Base64 fallback.  |

#### Tiptap Editor Commands

| Command                                | Description                                              |
| -------------------------------------- | -------------------------------------------------------- |
| `insertGallery(images)`                | Inserts a new gallery node with the given `GalleryImage[]` |
| `setGalleryLayout('scroll' \| 'grid')` | Updates the layout of the currently selected gallery     |
| `setGallerySize(size)`                 | Updates the `GallerySize` of the currently selected gallery |

## CSS Customization

You can customize caption colors, lightbox backdrop, and overlay captions (any `captionPosition` starting with `overlay-`, such as `overlay-top-left` or `overlay-bottom-center`) using CSS custom properties on `:root`, `.gallery-layout`, or a specific gallery container (works for both the Core Library and Tiptap Extension):

| CSS Variable                    | Default               | Description                                                                   |
| ------------------------------- | --------------------- | ----------------------------------------------------------------------------- |
| `--gallery-caption-color`       | `#555`                | Text color of standard (top/bottom) captions                                  |
| `--gallery-lightbox-bg`         | `rgba(0, 0, 0, 0.9)`  | Backdrop color of the fullscreen lightbox                                     |
| `--gallery-overlay-bg`          | `rgba(0, 0, 0, 0.6)`  | Background of overlay captions (set to `transparent` to remove the backdrop) |
| `--gallery-overlay-color`       | `white`               | Text color of overlay captions                                                |
| `--gallery-overlay-text-shadow` | `none`                | Text shadow for overlay captions (useful when using a transparent background) |

```css
/* Dark mode caption color & remove overlay caption background */
.gallery-layout {
  --gallery-caption-color: #a3a3a3;
  --gallery-overlay-bg: transparent;
  --gallery-overlay-text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
}

/* Or use a custom overlay & lightbox backdrop color */
.gallery-layout {
  --gallery-lightbox-bg: rgba(15, 23, 42, 0.95);
  --gallery-overlay-bg: rgba(15, 23, 42, 0.75);
  --gallery-overlay-color: #f8fafc;
}
```

## License

MIT
