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

    const overlay = document.querySelector('.gallery-layout__lightbox') as HTMLElement
    const prevBtn = document.querySelector('.gallery-layout__lightbox-prev')
    const nextBtn = document.querySelector('.gallery-layout__lightbox-next')
    const closeBtn = document.querySelector('.gallery-layout__lightbox-close')

    expect(overlay?.dataset.navigation).toBe('true')
    expect(prevBtn?.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    expect(nextBtn?.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    expect(closeBtn?.querySelector('svg[aria-hidden="true"]')).not.toBeNull()

    // Destroying editor should also close any open lightbox via gallery.destroy()
    editor.destroy()
    expect(document.querySelector('.gallery-layout__lightbox')).toBeNull()
    editorHost.remove()
  })

  const createPointerEvent = (
    type: string,
    init: {
      clientX?: number
      clientY?: number
      pointerType?: string
      button?: number
    } = {}
  ) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: init.clientX ?? 0,
      clientY: init.clientY ?? 0,
      button: init.button ?? 0,
    })
    Object.defineProperty(event, 'pointerType', {
      value: init.pointerType ?? 'mouse',
      configurable: true,
    })
    return event
  }

  const mockItemRects = (
    items: NodeListOf<HTMLElement>,
    rects: Array<{ left: number; top: number; width: number; height: number }>
  ) => {
    items.forEach((item, idx) => {
      const r = rects[idx]
      const domRect = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        right: r.left + r.width,
        bottom: r.top + r.height,
        x: r.left,
        y: r.top,
        toJSON: () => {},
      }
      vi.spyOn(item, 'getBoundingClientRect').mockReturnValue(domRect)
      const img = item.querySelector('img')
      if (img) {
        vi.spyOn(img, 'getBoundingClientRect').mockReturnValue(domRect)
      }
    })
  }

  it('should freely reorder images across Grid rows and Scroll items via drag handle', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const initialHTML = `
      <div data-type="gallery-layout" data-layout="grid" data-images='[{"src":"a.jpg","alt":"A","title":"First"},{"src":"b.jpg","alt":"B","title":"Second"},{"src":"c.jpg","alt":"C","title":"Third"},{"src":"d.jpg","alt":"D","title":"Fourth"}]'></div>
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

    // Simulate a 2x2 Grid layout:
    // Row 1: [0: (0,0)] [1: (120,0)]
    // Row 2: [2: (0,120)] [3: (120,120)]
    const gridRects = [
      { left: 0, top: 0, width: 100, height: 100 },
      { left: 120, top: 0, width: 100, height: 100 },
      { left: 0, top: 120, width: 100, height: 100 },
      { left: 120, top: 120, width: 100, height: 100 },
    ]

    let items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    let handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    expect(items.length).toBe(4)
    expect(handles.length).toBe(4)
    mockItemRects(items, gridRects)

    // Drag bottom-right photo (index 3: d.jpg) via handle straight to top-left (index 0: a.jpg)
    handles[3].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 160, clientY: 160, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 50, clientY: 50, pointerType: 'mouse' })
    )

    // Visual drag feedback should be active mid-drag
    expect(document.querySelector('.gallery-drag-ghost')).not.toBeNull()
    expect(items[3].classList.contains('gallery-item-dragging')).toBe(true)
    expect(items[0].classList.contains('gallery-item-drag-over')).toBe(true)

    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 50, clientY: 50, pointerType: 'mouse' })
    )

    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    expect(getOrderedSrcs()).toEqual(['d.jpg', 'a.jpg', 'b.jpg', 'c.jpg'])

    // Switch to scroll layout and drag index 0 -> index 2 via handle
    editor.chain().setGalleryLayout('scroll').run()
    items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    const scrollRects = [
      { left: 0, top: 0, width: 100, height: 100 },
      { left: 120, top: 0, width: 100, height: 100 },
      { left: 240, top: 0, width: 100, height: 100 },
      { left: 360, top: 0, width: 100, height: 100 },
    ]
    mockItemRects(items, scrollRects)

    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 40, clientY: 40, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 280, clientY: 40, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 280, clientY: 40, pointerType: 'mouse' })
    )

    expect(getOrderedSrcs()).toEqual(['a.jpg', 'b.jpg', 'd.jpg', 'c.jpg'])

    editor.destroy()
    editorHost.remove()
  })

  it('should keep image body free for Lightbox clicks and touch scroll while allowing handle drag', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-layout="scroll" data-lightbox="true" data-images='[{"src":"a.jpg","alt":"A"},{"src":"b.jpg","alt":"B"},{"src":"c.jpg","alt":"C"}]'></div>`,
      editable: true,
    })

    const getOrderedSrcs = () => {
      const node = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
      return (node?.attrs?.images as { src: string }[]).map((img) => img.src)
    }

    const rects = [
      { left: 0, top: 0, width: 100, height: 100 },
      { left: 120, top: 0, width: 100, height: 100 },
      { left: 240, top: 0, width: 100, height: 100 },
    ]

    const items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    mockItemRects(items, rects)

    // 1. Mouse or touch drag on image body should NOT initiate drag or hijack scrolling/clicking
    for (const pointerType of ['mouse', 'touch']) {
      items[0].dispatchEvent(
        createPointerEvent('pointerdown', { clientX: 40, clientY: 40, pointerType })
      )
      window.dispatchEvent(
        createPointerEvent('pointermove', { clientX: 260, clientY: 40, pointerType })
      )
      expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
      window.dispatchEvent(
        createPointerEvent('pointerup', { clientX: 260, clientY: 40, pointerType })
      )
    }
    expect(getOrderedSrcs()).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])

    // 2. Clicking the image body opens Lightbox cleanly without drag interference
    const firstImg = items[0].querySelector('img') as HTMLImageElement
    firstImg.click()
    expect(document.querySelector('.gallery-layout__lightbox')).not.toBeNull()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(document.querySelector('.gallery-layout__lightbox')).toBeNull()

    // 3. Touch drag from the dedicated drag handle should reorder freely
    const handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    expect(handles.length).toBe(3)
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 80, clientY: 20, pointerType: 'touch' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).not.toBeNull()
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 260, clientY: 50, pointerType: 'touch' })
    )
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 260, clientY: 50, pointerType: 'touch' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    expect(getOrderedSrcs()).toEqual(['b.jpg', 'c.jpg', 'a.jpg'])

    editor.destroy()
    editorHost.remove()
  })

  it('should support keyboard arrow reordering on drag handle with focus preservation', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-images='[{"src":"a.jpg","alt":"A"},{"src":"b.jpg","alt":"B"},{"src":"c.jpg","alt":"C"}]'></div>`,
      editable: true,
    })

    const getOrderedSrcs = () => {
      const node = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
      return (node?.attrs?.images as { src: string }[]).map((img) => img.src)
    }

    let handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    handles[0].focus()

    // Move first item right: [a, b, c] -> [b, a, c] and keep focus on index 1
    handles[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    expect(getOrderedSrcs()).toEqual(['b.jpg', 'a.jpg', 'c.jpg'])
    handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    expect(document.activeElement).toBe(handles[1])

    // Move back left: [b, a, c] -> [a, b, c] and keep focus on index 0
    handles[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    expect(getOrderedSrcs()).toEqual(['a.jpg', 'b.jpg', 'c.jpg'])
    handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    expect(document.activeElement).toBe(handles[0])

    editor.destroy()
    editorHost.remove()
  })

  it('should ignore caption drags and clean up on Escape, same-index drop, or destroy mid-drag', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-captions="true" data-images='[{"src":"a.jpg","alt":"A","title":"Cap A"},{"src":"b.jpg","alt":"B","title":"Cap B"}]'></div>`,
      editable: true,
    })

    const onTransaction = vi.fn()
    editor.on('transaction', onTransaction)

    const items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    const handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    mockItemRects(items, [
      { left: 0, top: 0, width: 100, height: 100 },
      { left: 120, top: 0, width: 100, height: 100 },
    ])

    // 1. Drag starting inside figcaption should be ignored to preserve text selection
    const caption = items[0].querySelector('figcaption') as HTMLElement
    expect(caption).not.toBeNull()
    caption.dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 20, clientY: 90, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 160, clientY: 50, pointerType: 'mouse' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 160, clientY: 50, pointerType: 'mouse' })
    )
    expect(onTransaction).not.toHaveBeenCalled()

    // 2. Dropping handle onto the same index fires 0 transactions
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 50, clientY: 20, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 50, clientY: 20, pointerType: 'mouse' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    expect(onTransaction).not.toHaveBeenCalled()

    // 3. Pressing Escape mid-drag cancels and cleans up ghost + classes
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 50, clientY: 20, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 160, clientY: 50, pointerType: 'mouse' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).not.toBeNull()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    expect(items[0].classList.contains('gallery-item-dragging')).toBe(false)
    expect(items[1].classList.contains('gallery-item-drag-over')).toBe(false)
    expect(onTransaction).not.toHaveBeenCalled()

    // 4. Destroying editor mid-drag cleans up active ghost safely
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 50, clientY: 20, pointerType: 'mouse' })
    )
    expect(document.querySelector('.gallery-drag-ghost')).not.toBeNull()
    editor.destroy()
    expect(document.querySelector('.gallery-drag-ghost')).toBeNull()
    editorHost.remove()
  })

  it('should not render drag handle for single-image galleries or in read-only mode', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    // Single image in edit mode: delete button exists, drag handle does not
    const singleEditor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-images='[{"src":"only.jpg","alt":"Only"}]'></div>`,
      editable: true,
    })
    expect(editorHost.querySelector('.gallery-item-delete-btn')).not.toBeNull()
    expect(editorHost.querySelector('.gallery-item-drag-handle')).toBeNull()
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

  it('should prevent ProseMirror native node drag while dragging from the drag handle', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-captions="true" data-images='[{"src":"a.jpg","alt":"A","title":"First"},{"src":"b.jpg","alt":"B","title":"Second"}]'></div>`,
      editable: true,
    })

    // Simulate ProseMirror selecting the atom NodeView (sets class + draggable = true)
    const nodeViewContainer = editorHost.querySelector('.tiptap-gallery-nodeview') as HTMLElement
    expect(nodeViewContainer).not.toBeNull()
    nodeViewContainer.classList.add('ProseMirror-selectednode')
    nodeViewContainer.draggable = true

    const items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    const handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    mockItemRects(items, [
      { left: 0, top: 0, width: 100, height: 100 },
      { left: 120, top: 0, width: 100, height: 100 },
    ])

    // Pressing handle temporarily disables ancestor draggable & blocks native dragstart
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 80, clientY: 20, pointerType: 'mouse' })
    )
    expect(nodeViewContainer.draggable).toBe(false)

    const dragStartEvent = new Event('dragstart', { bubbles: true, cancelable: true })
    nodeViewContainer.dispatchEvent(dragStartEvent)
    expect(dragStartEvent.defaultPrevented).toBe(true)

    // Complete drag to second item and ensure draggable is restored
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 160, clientY: 50, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 160, clientY: 50, pointerType: 'mouse' })
    )
    expect(nodeViewContainer.draggable).toBe(true)

    const node = editor.getJSON().content?.find((n) => n.type === 'galleryLayout')
    expect((node?.attrs?.images as { src: string }[]).map((img) => img.src)).toEqual([
      'b.jpg',
      'a.jpg',
    ])

    editor.destroy()
    editorHost.remove()
  })

  it('should auto-scroll vertically near viewport edges and horizontally in scroll mode while dragging', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    let rafIdCounter = 1
    const rafCallbacks = new Map<number, FrameRequestCallback>()
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      const id = rafIdCounter++
      rafCallbacks.set(id, cb)
      return id
    })
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      rafCallbacks.delete(id)
    })
    const scrollBySpy = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})
    const originalInnerHeight = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })

    const flushOneFrame = () => {
      const entries = Array.from(rafCallbacks.entries())
      rafCallbacks.clear()
      for (const [, cb] of entries) {
        cb(performance.now())
      }
    }

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `<div data-type="gallery-layout" data-layout="grid" data-images='[{"src":"a.jpg","alt":"A"},{"src":"b.jpg","alt":"B"}]'></div>`,
      editable: true,
    })

    const items = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    const handles = editorHost.querySelectorAll<HTMLButtonElement>('.gallery-item-drag-handle')
    mockItemRects(items, [
      { left: 0, top: 200, width: 200, height: 200 },
      { left: 220, top: 200, width: 200, height: 200 },
    ])

    // 1. Vertical auto-scroll UP when dragging handle near top edge (clientY = 10 < 80)
    handles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 100, clientY: 300, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 100, clientY: 10, pointerType: 'mouse' })
    )
    flushOneFrame()
    expect(scrollBySpy).toHaveBeenCalled()
    const [upX, upY] = scrollBySpy.mock.calls[scrollBySpy.mock.calls.length - 1] as [number, number]
    expect(upX).toBe(0)
    expect(upY).toBeLessThan(0)

    // 2. Vertical auto-scroll DOWN when dragging handle near bottom edge (clientY = 790 > 720)
    scrollBySpy.mockClear()
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 100, clientY: 790, pointerType: 'mouse' })
    )
    flushOneFrame()
    expect(scrollBySpy).toHaveBeenCalled()
    const [downX, downY] = scrollBySpy.mock.calls[scrollBySpy.mock.calls.length - 1] as [
      number,
      number,
    ]
    expect(downX).toBe(0)
    expect(downY).toBeGreaterThan(0)

    // Releasing drag cancels rAF loop cleanly
    window.dispatchEvent(
      createPointerEvent('pointerup', { clientX: 100, clientY: 300, pointerType: 'mouse' })
    )
    expect(cancelRafSpy).toHaveBeenCalled()
    expect(rafCallbacks.size).toBe(0)

    // 3. Horizontal auto-scroll in scroll mode near right edge of track
    editor.chain().setGalleryLayout('scroll').run()
    const scrollTrack = editorHost.querySelector('.gallery-layout__track') as HTMLElement
    expect(scrollTrack).not.toBeNull()
    Object.defineProperty(scrollTrack, 'scrollWidth', { value: 1200, configurable: true })
    Object.defineProperty(scrollTrack, 'clientWidth', { value: 400, configurable: true })
    scrollTrack.scrollLeft = 0
    vi.spyOn(scrollTrack, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 200,
      right: 400,
      bottom: 400,
      width: 400,
      height: 200,
      x: 0,
      y: 200,
      toJSON: () => {},
    })

    const scrollItems = editorHost.querySelectorAll<HTMLElement>('.gallery-layout__item')
    const scrollHandles = editorHost.querySelectorAll<HTMLButtonElement>(
      '.gallery-item-drag-handle'
    )
    mockItemRects(scrollItems, [
      { left: 0, top: 200, width: 200, height: 200 },
      { left: 220, top: 200, width: 200, height: 200 },
    ])

    scrollHandles[0].dispatchEvent(
      createPointerEvent('pointerdown', { clientX: 100, clientY: 300, pointerType: 'mouse' })
    )
    window.dispatchEvent(
      createPointerEvent('pointermove', { clientX: 390, clientY: 300, pointerType: 'mouse' })
    )
    flushOneFrame()
    expect(scrollTrack.scrollLeft).toBeGreaterThan(0)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(rafCallbacks.size).toBe(0)

    // 4. Verify handle-only CSS keeps drag handle visible at 24px (touch + desktop hover) and does not override image cursor
    const injectedStyle = document.getElementById('tiptap-gallery-layout-styles')?.innerHTML || ''
    expect(injectedStyle).toMatch(/\.gallery-item-drag-handle\s*\{[\s\S]*?width:\s*24px/)
    expect(injectedStyle).toMatch(
      /@media \(hover: none\), \(pointer: coarse\)[\s\S]*?\.gallery-item-actions\s*\{[\s\S]*?opacity:\s*1/
    )
    expect(injectedStyle).not.toContain('.gallery-item-draggable')

    Object.defineProperty(window, 'innerHeight', { value: originalInnerHeight, configurable: true })
    rafSpy.mockRestore()
    cancelRafSpy.mockRestore()
    scrollBySpy.mockRestore()
    editor.destroy()
    editorHost.remove()
  })

  it('should inject toolbar styles only once in document.head across multiple galleries', () => {
    const editorHost = document.createElement('div')
    document.body.appendChild(editorHost)

    const editor = new Editor({
      element: editorHost,
      extensions: [StarterKit, GalleryExtension],
      content: `
        <div data-type="gallery-layout" data-images='[{"src":"a.jpg","alt":"A"}]'></div>
        <div data-type="gallery-layout" data-images='[{"src":"b.jpg","alt":"B"}]'></div>
      `,
      editable: true,
    })

    expect(document.querySelectorAll('#tiptap-gallery-layout-styles').length).toBe(1)
    expect(editorHost.querySelectorAll('style').length).toBe(0)

    editor.destroy()
    editorHost.remove()
  })
})
