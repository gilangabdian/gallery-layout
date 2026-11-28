import { describe, it, expect, vi } from 'vitest'
import { Editor } from '@tiptap/core'
import { GalleryExtension } from '../src/index'
import StarterKit from '@tiptap/starter-kit'

globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
} as any

describe('Tiptap Gallery Extension', () => {
  it('should initialize the editor with GalleryExtension', () => {
    // Create an editor instance with the extension
    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: '<p>Hello World</p>',
    })

    expect(editor).toBeDefined()
    expect(editor.getText()).toBe('Hello World')

    // Check if the extension is loaded
    expect(editor.extensionManager.extensions.some((e) => e.name === 'galleryLayout')).toBe(true)

    editor.destroy()
  })

  it('should support inserting a gallery node', () => {
    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: '<p>Initial content</p>',
    })

    const mockImages = [
      { src: 'https://example.com/1.jpg', alt: 'Test 1' },
      { src: 'https://example.com/2.jpg', alt: 'Test 2' },
    ]

    // Insert gallery programmatically
    editor.chain().focus().insertGallery(mockImages).run()

    // Serialize HTML to check if node exists
    const html = editor.getHTML()
    expect(html).toContain('data-type="gallery-layout"')

    editor.destroy()
  })

  it('should execute Tiptap commands to update layout and size', () => {
    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: '<p></p>',
    })

    const mockImages = [{ src: '1.jpg', alt: 'Test' }]
    editor.chain().focus().insertGallery(mockImages).run()

    // Default layout is 'scroll', let's change it to 'grid'
    editor.chain().setGalleryLayout('grid').run()

    // Check if the node attributes are updated
    let html = editor.getHTML()
    expect(html).toContain('data-layout="grid"')

    // Default size is 'medium', let's change it to 'large'
    editor.chain().setGallerySize('large').run()

    html = editor.getHTML()
    expect(html).toContain('data-size="large"')

    editor.destroy()
  })

  it('should parse HTML correctly into node attributes', () => {
    // Initial HTML with custom attributes
    const initialHTML = `
      <div data-type="gallery-layout" data-layout="grid" data-size="large" data-captions="false" data-caption-position="top-left" data-pointer="true" data-lightbox="true" data-images='[{"src":"img1.jpg","alt":"Image 1"}]'></div>
    `

    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: initialHTML,
    })

    // The editor should have parsed the HTML and stored it in the document JSON
    const json = editor.getJSON()
    const galleryNode = json.content?.find((n) => n.type === 'galleryLayout')

    expect(galleryNode).toBeDefined()
    expect(galleryNode?.attrs?.layout).toBe('grid')
    expect(galleryNode?.attrs?.size).toBe('large')
    expect(galleryNode?.attrs?.captions).toBe(false)
    expect(galleryNode?.attrs?.captionPosition).toBe('top-left')
    expect(galleryNode?.attrs?.pointer).toBe(true)
    expect(galleryNode?.attrs?.lightbox).toBe(true)
    expect(galleryNode?.attrs?.images).toEqual([{ src: 'img1.jpg', alt: 'Image 1' }])

    editor.destroy()
  })

  it('should have correct default option values', () => {
    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: '<p></p>',
    })

    const ext = editor.extensionManager.extensions.find((e) => e.name === 'galleryLayout')
    expect(ext).toBeDefined()
    expect(ext?.options.defaultLayout).toBe('scroll')
    expect(ext?.options.defaultSize).toBe('medium')
    expect(ext?.options.defaultCaptions).toBe(true)
    expect(ext?.options.defaultLightbox).toBe(false)
    expect(ext?.options.defaultGap).toBe('16px')
    expect(ext?.options.defaultRadius).toBe('4px')
    expect(ext?.options.defaultCaptionSize).toBe('14px')
    expect(ext?.options.defaultAspectRatio).toBe('auto')

    editor.destroy()
  })

  it('should allow custom defaults via configure()', () => {
    const editor = new Editor({
      extensions: [
        StarterKit,
        GalleryExtension.configure({
          defaultLayout: 'grid',
          defaultSize: 'large',
          defaultCaptions: false,
          defaultLightbox: true,
          defaultGap: '24px',
          defaultRadius: '12px',
        }),
      ],
      content: '<p></p>',
    })

    // Insert a gallery — it should use the custom defaults
    editor
      .chain()
      .focus()
      .insertGallery([{ src: '1.jpg', alt: 'Test' }])
      .run()

    const json = editor.getJSON()
    const galleryNode = json.content?.find((n) => n.type === 'galleryLayout')

    expect(galleryNode).toBeDefined()
    expect(galleryNode?.attrs?.layout).toBe('grid')
    expect(galleryNode?.attrs?.size).toBe('large')
    expect(galleryNode?.attrs?.captions).toBe(false)
    expect(galleryNode?.attrs?.lightbox).toBe(true)
    expect(galleryNode?.attrs?.gap).toBe('24px')
    expect(galleryNode?.attrs?.radius).toBe('12px')

    editor.destroy()
  })

  it('should parse gap, radius, aspectRatio, columns, snap, align from HTML', () => {
    const initialHTML = `
      <div data-type="gallery-layout" data-gap="24px" data-radius="12px" data-aspect-ratio="16/9" data-columns="3" data-snap="true" data-align="center" data-images='[{"src":"img1.jpg","alt":"Test"}]'></div>
    `

    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: initialHTML,
    })

    const json = editor.getJSON()
    const galleryNode = json.content?.find((n) => n.type === 'galleryLayout')

    expect(galleryNode).toBeDefined()
    expect(galleryNode?.attrs?.gap).toBe('24px')
    expect(galleryNode?.attrs?.radius).toBe('12px')
    expect(galleryNode?.attrs?.aspectRatio).toBe('16/9')
    expect(galleryNode?.attrs?.columns).toBe(3)
    expect(galleryNode?.attrs?.snap).toBe(true)
    expect(galleryNode?.attrs?.align).toBe('center')

    editor.destroy()
  })

  it('should render non-default attributes to HTML', () => {
    const editor = new Editor({
      extensions: [StarterKit, GalleryExtension],
      content: '<p></p>',
    })

    editor
      .chain()
      .focus()
      .insertGallery([{ src: '1.jpg', alt: 'Test' }])
      .run()

    // Update attributes to non-default values
    editor
      .chain()
      .updateAttributes('galleryLayout', {
        gap: '32px',
        radius: '16px',
        aspectRatio: '4/3',
      })
      .run()

    const html = editor.getHTML()
    expect(html).toContain('data-gap="32px"')
    expect(html).toContain('data-radius="16px"')
    expect(html).toContain('data-aspect-ratio="4/3"')

    editor.destroy()
  })

  it('should inherit overlay CSS variables in rendered NodeView and forward them to lightbox', () => {
    const editorHost = document.createElement('div')
    editorHost.style.setProperty('--gallery-overlay-bg', 'transparent')
    editorHost.style.setProperty('--gallery-overlay-color', '#f8fafc')
    editorHost.style.setProperty('--gallery-overlay-text-shadow', '0 1px 4px rgba(0, 0, 0, 0.8)')
    document.body.appendChild(editorHost)

    const initialHTML = `
      <div data-type="gallery-layout" data-layout="grid" data-captions="true" data-caption-position="overlay-bottom-center" data-lightbox="true" data-images='[{"src":"img1.jpg","alt":"Image 1","title":"Kyoto Night"}]'></div>
    `

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: initialHTML,
      editable: false,
    })

    const galleryEl = editorHost.querySelector('.gallery-layout') as HTMLElement
    expect(galleryEl).not.toBeNull()
    expect(galleryEl.dataset.captionPosition).toBe('overlay-bottom-center')

    const computed = getComputedStyle(galleryEl)
    expect(computed.getPropertyValue('--gallery-overlay-bg').trim()).toBe('transparent')
    expect(computed.getPropertyValue('--gallery-overlay-color').trim()).toBe('#f8fafc')
    expect(computed.getPropertyValue('--gallery-overlay-text-shadow').trim()).toBe(
      '0 1px 4px rgba(0, 0, 0, 0.8)'
    )

    const img = galleryEl.querySelector('img') as HTMLImageElement
    expect(img).not.toBeNull()
    img.click()

    const lightbox = document.querySelector('.gallery-layout__lightbox') as HTMLElement
    expect(lightbox).not.toBeNull()
    expect(lightbox.dataset.captionPosition).toBe('overlay-bottom-center')
    expect(lightbox.style.getPropertyValue('--gallery-overlay-bg')).toBe('transparent')
    expect(lightbox.style.getPropertyValue('--gallery-overlay-color')).toBe('#f8fafc')
    expect(lightbox.style.getPropertyValue('--gallery-overlay-text-shadow')).toBe(
      '0 1px 4px rgba(0, 0, 0, 0.8)'
    )

    lightbox.remove()
    document.body.style.overflow = ''
    editor.destroy()
    editorHost.remove()
  })

  it('should support defaultAlign and extended defaultSize presets via configure() and setGallerySize()', () => {
    const editor = new Editor({
      extensions: [
        StarterKit,
        GalleryExtension.configure({
          defaultSize: 'extra-small',
          defaultAlign: 'center',
        }),
      ],
      content: '<p></p>',
    })

    editor
      .chain()
      .focus()
      .insertGallery([{ src: '1.jpg', alt: 'Test' }])
      .run()

    let galleryNode = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
    expect(galleryNode?.attrs?.size).toBe('extra-small')
    expect(galleryNode?.attrs?.align).toBe('center')

    editor.chain().setGallerySize('extra-large').run()
    galleryNode = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
    expect(galleryNode?.attrs?.size).toBe('extra-large')

    editor.destroy()
  })

  it('should remove all document mousedown listeners when the editor is destroyed', () => {
    const addSpy = vi.spyOn(document, 'addEventListener')
    const removeSpy = vi.spyOn(document, 'removeEventListener')

    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-images='[{"src":"1.jpg","alt":"Test"}]'></div>`,
    })

    const addedMousedownListeners = addSpy.mock.calls
      .filter(([event]) => event === 'mousedown')
      .map(([, handler]) => handler)

    // NodeView registers 2 document mousedown listeners (dropdowns + settings panel)
    expect(addedMousedownListeners.length).toBeGreaterThanOrEqual(2)

    editor.destroy()

    const removedMousedownListeners = removeSpy.mock.calls
      .filter(([event]) => event === 'mousedown')
      .map(([, handler]) => handler)

    for (const handler of addedMousedownListeners) {
      expect(removedMousedownListeners).toContain(handler)
    }

    addSpy.mockRestore()
    removeSpy.mockRestore()
    editorHost.remove()
  })

  it('should fire only a single update transaction when toggling Scroll Snap checkbox', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-layout="scroll" data-images='[{"src":"1.jpg","alt":"Test"}]'></div>`,
    })

    const onTransaction = vi.fn()
    editor.on('transaction', onTransaction)

    // Find the Scroll Snap checkbox inside the settings panel
    const rows = Array.from(editorHost.querySelectorAll('.settings-row'))
    const snapRow = rows.find((row) => row.textContent?.includes('Scroll Snap'))
    const snapCheckbox = snapRow?.querySelector('input[type="checkbox"]') as HTMLInputElement
    expect(snapCheckbox).not.toBeNull()

    snapCheckbox.checked = false
    snapCheckbox.dispatchEvent(new Event('change'))

    expect(onTransaction).toHaveBeenCalledTimes(1)

    editor.destroy()
    editorHost.remove()
  })

  it('should default defaultLightboxNavigation to false and support enabling lightbox navigation', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [
        StarterKit,
        GalleryExtension.configure({
          defaultLightbox: true,
          defaultLightboxNavigation: true,
        }),
      ],
      content: `<div data-type="gallery-layout" data-lightbox="true" data-lightbox-navigation="true" data-images='[{"src":"img1.jpg","alt":"One"},{"src":"img2.jpg","alt":"Two"}]'></div>`,
      editable: false,
    })

    const json = editor.getJSON()
    const galleryNode = json.content?.find((n) => n.type === 'galleryLayout')
    expect(galleryNode?.attrs?.lightboxNavigation).toBe(true)
    expect(editor.getHTML()).toContain('data-lightbox-navigation="true"')

    const imgs = editorHost.querySelectorAll('.gallery-layout__item img')
    ;(imgs[0] as HTMLImageElement).click()

    expect(document.querySelector('.gallery-layout__lightbox-prev')).not.toBeNull()
    expect(document.querySelector('.gallery-layout__lightbox-next')).not.toBeNull()

    // Destroying editor should also close any open lightbox via gallery.destroy()
    editor.destroy()
    expect(document.querySelector('.gallery-layout__lightbox')).toBeNull()
    editorHost.remove()
  })

  it('should reorder images left and right via item action buttons in edit mode', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const initialHTML = `
      <div data-type="gallery-layout" data-images='[{"src":"a.jpg","alt":"A","title":"First"},{"src":"b.jpg","alt":"B","title":"Second"},{"src":"c.jpg","alt":"C","title":"Third"}]'></div>
    `

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: initialHTML,
      editable: true,
    })

    const getOrderedSrcs = () => {
      const node = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
      return (node?.attrs?.images as { src: string }[]).map((img) => img.src)
    }

    // Boundary disabled states on initial render
    let prevBtns = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-move-prev')
    let nextBtns = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-move-next')
    expect(prevBtns.length).toBe(3)
    expect(nextBtns.length).toBe(3)
    expect(prevBtns[0].disabled).toBe(true)
    expect(prevBtns[1].disabled).toBe(false)
    expect(nextBtns[2].disabled).toBe(true)

    // Move first image right: [a, b, c] -> [b, a, c]
    nextBtns[0].click()
    expect(getOrderedSrcs()).toEqual(['b.jpg', 'a.jpg', 'c.jpg'])

    // Move last image left: [b, a, c] -> [b, c, a]
    prevBtns = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-move-prev')
    prevBtns[2].click()
    expect(getOrderedSrcs()).toEqual(['b.jpg', 'c.jpg', 'a.jpg'])

    editor.destroy()
    editorHost.remove()
  })

  it('should not render reorder controls for single-image galleries or in read-only mode', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    // Single image in edit mode: delete button exists, reorder group does not
    const singleEditor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-images='[{"src":"only.jpg","alt":"Only"}]'></div>`,
      editable: true,
    })
    expect(editorHost.querySelector('.gallery-item-delete-btn')).not.toBeNull()
    expect(editorHost.querySelector('.gallery-item-reorder-group')).toBeNull()
    singleEditor.destroy()

    // Multi image in read-only mode: no action controls at all
    const readOnlyEditor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-images='[{"src":"a.jpg","alt":"A"},{"src":"b.jpg","alt":"B"}]'></div>`,
      editable: false,
    })
    expect(editorHost.querySelector('.gallery-item-actions')).toBeNull()
    readOnlyEditor.destroy()
    editorHost.remove()
  })
})
