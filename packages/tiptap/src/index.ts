import { Node, mergeAttributes } from '@tiptap/core'
import {
  createGallery,
  type GalleryInstance,
  type GalleryOptions,
  type GalleryImage,
  type GallerySize,
} from 'gallery-layout'

export interface GalleryExtensionOptions {
  defaultLayout: 'scroll' | 'grid'
  defaultSize: GallerySize
  defaultAlign?: 'left' | 'center' | 'right'
  defaultGap?: string
  defaultRadius?: string
  defaultCaptionSize?: string
  defaultAspectRatio?: string
  defaultLightbox?: boolean
  defaultLightboxNavigation?: boolean
  defaultCaptions?: boolean
  HTMLAttributes: Record<string, any>
  onUpload?: (files: File[]) => Promise<string[]>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    galleryLayout: {
      insertGallery: (images: GalleryImage[]) => ReturnType
      setGalleryLayout: (layout: 'scroll' | 'grid') => ReturnType
      setGallerySize: (size: GallerySize) => ReturnType
    }
  }
}

export const GalleryExtension = Node.create<GalleryExtensionOptions>({
  name: 'galleryLayout',
  group: 'block',
  atom: true, // It is an atom block because it's managed by gallery-layout internally

  addOptions() {
    return {
      defaultLayout: 'scroll',
      defaultSize: 'medium',
      defaultAlign: 'left',
      defaultGap: '16px',
      defaultRadius: '4px',
      defaultCaptionSize: '14px',
      defaultAspectRatio: 'auto',
      defaultLightbox: false,
      defaultLightboxNavigation: false,
      defaultCaptions: true,
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      images: {
        default: [],
        parseHTML: (element) => JSON.parse(element.getAttribute('data-images') || '[]'),
        renderHTML: (attributes) => {
          return { 'data-images': JSON.stringify(attributes.images) }
        },
      },
      layout: {
        default: this.options.defaultLayout,
        parseHTML: (element) => element.getAttribute('data-layout'),
        renderHTML: (attributes) => {
          return { 'data-layout': attributes.layout }
        },
      },
      size: {
        default: this.options.defaultSize,
        parseHTML: (element) => element.getAttribute('data-size'),
        renderHTML: (attributes) => {
          return { 'data-size': attributes.size }
        },
      },
      captions: {
        default: this.options.defaultCaptions,
        parseHTML: (element) => element.getAttribute('data-captions') === 'true',
        renderHTML: (attributes) =>
          attributes.captions !== undefined ? { 'data-captions': String(attributes.captions) } : {},
      },
      captionPosition: {
        default: undefined,
        parseHTML: (element) => element.getAttribute('data-caption-position'),
        renderHTML: (attributes) =>
          attributes.captionPosition ? { 'data-caption-position': attributes.captionPosition } : {},
      },
      captionSize: {
        default: this.options.defaultCaptionSize,
        parseHTML: (element) => element.getAttribute('data-caption-size'),
        renderHTML: (attributes) => {
          if (attributes.captionSize === this.options.defaultCaptionSize) return {}
          return attributes.captionSize ? { 'data-caption-size': attributes.captionSize } : {}
        },
      },
      pointer: {
        default: undefined,
        parseHTML: (element) => element.getAttribute('data-pointer') === 'true',
        renderHTML: (attributes) =>
          attributes.pointer !== undefined ? { 'data-pointer': String(attributes.pointer) } : {},
      },
      lightbox: {
        default: this.options.defaultLightbox,
        parseHTML: (element) => element.getAttribute('data-lightbox') === 'true',
        renderHTML: (attributes) =>
          attributes.lightbox !== undefined ? { 'data-lightbox': String(attributes.lightbox) } : {},
      },
      lightboxNavigation: {
        default: this.options.defaultLightboxNavigation,
        parseHTML: (element) => element.getAttribute('data-lightbox-navigation') === 'true',
        renderHTML: (attributes) =>
          attributes.lightboxNavigation !== undefined
            ? { 'data-lightbox-navigation': String(attributes.lightboxNavigation) }
            : {},
      },
      gap: {
        default: this.options.defaultGap,
        parseHTML: (element) => element.getAttribute('data-gap'),
        renderHTML: (attributes) => {
          if (attributes.gap === this.options.defaultGap) return {}
          return attributes.gap ? { 'data-gap': attributes.gap } : {}
        },
      },
      radius: {
        default: this.options.defaultRadius,
        parseHTML: (element) => element.getAttribute('data-radius'),
        renderHTML: (attributes) => {
          if (attributes.radius === this.options.defaultRadius) return {}
          return attributes.radius ? { 'data-radius': attributes.radius } : {}
        },
      },
      aspectRatio: {
        default: this.options.defaultAspectRatio,
        parseHTML: (element) => element.getAttribute('data-aspect-ratio'),
        renderHTML: (attributes) => {
          if (attributes.aspectRatio === this.options.defaultAspectRatio) return {}
          return attributes.aspectRatio ? { 'data-aspect-ratio': attributes.aspectRatio } : {}
        },
      },
      columns: {
        default: undefined,
        parseHTML: (element) =>
          element.getAttribute('data-columns')
            ? parseInt(element.getAttribute('data-columns')!)
            : undefined,
        renderHTML: (attributes) =>
          attributes.columns !== undefined ? { 'data-columns': String(attributes.columns) } : {},
      },
      snap: {
        default: undefined,
        parseHTML: (element) => element.getAttribute('data-snap') === 'true',
        renderHTML: (attributes) =>
          attributes.snap !== undefined ? { 'data-snap': String(attributes.snap) } : {},
      },
      align: {
        default: this.options.defaultAlign,
        parseHTML: (element) => element.getAttribute('data-align'),
        renderHTML: (attributes) => (attributes.align ? { 'data-align': attributes.align } : {}),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="gallery-layout"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        'data-type': 'gallery-layout',
      }),
    ]
  },

  addNodeView() {
    return ({ node, HTMLAttributes, getPos, editor }) => {
      const container = document.createElement('div')
      container.classList.add('tiptap-gallery-nodeview')
      container.style.position = 'relative'
      container.addEventListener('dragstart', (e) => {
        if (editor.isEditable && (isDragActive || isPointerDownOnItem)) {
          e.preventDefault()
          e.stopPropagation()
        }
      })

      const galleryWrapper = document.createElement('div')
      container.appendChild(galleryWrapper)

      let syncDOM: ((attrs: Record<string, any>) => void) | null = null
      let toolbarWrapper: HTMLDivElement | null = null
      let closePanelOutside: ((e: MouseEvent) => void) | null = null
      let closeDropdownsOutside: ((e: MouseEvent) => void) | null = null
      let currentGallery: GalleryInstance | null = null
      let cleanupActiveDrag: (() => void) | null = null
      let isDragActive = false
      let isPointerDownOnItem = false
      let pendingFocusIndex: number | null = null
      let suppressClickTimer: ReturnType<typeof setTimeout> | null = null
      let suppressClickHandler: ((e: MouseEvent) => void) | null = null
      const timeouts: Record<string, ReturnType<typeof setTimeout>> = {}
      const resizeObservers: ResizeObserver[] = []

      {
        // Inject styles for the toolbar and settings panel
        const style = document.createElement('style')
        style.innerHTML = `
          .tiptap-gallery-nodeview .gallery-toolbar-wrapper {
            position: relative;
            margin-bottom: 12px;
            z-index: 50;
            display: none;
            flex-direction: column;
            align-items: flex-end;
            gap: 8px;
            width: 100%;
          }
          .ProseMirror-selectednode .gallery-toolbar-wrapper {
            display: flex;
          }
          .gallery-toolbar-main, .gallery-settings-panel {
            background: rgba(20, 20, 20, 0.85);
            padding: 6px;
            border-radius: 8px;
            backdrop-filter: blur(8px);
            border: 1px solid rgba(255, 255, 255, 0.15);
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
          }
          .gallery-toolbar-main {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 4px;
            align-items: center;
          }
          .gallery-toolbar-btn {
            background: transparent;
            color: rgba(255, 255, 255, 0.7);
            border: none;
            border-radius: 6px;
            padding: 6px 10px;
            font-size: 12px;
            font-family: inherit;
            cursor: pointer;
            transition: all 0.2s;
          }
          .gallery-toolbar-btn:hover { background: rgba(255, 255, 255, 0.1); color: white; }
          .gallery-toolbar-btn.active { background: white; color: black; font-weight: 500; }
          .gallery-toolbar-btn.is-disabled, .settings-input.is-disabled {
            opacity: 0.3 !important;
            cursor: not-allowed !important;
          }
          .gallery-toolbar-divider { width: 1px; height: 16px; background: rgba(255, 255, 255, 0.2); margin: 0 4px; }

          /* Prevent Lightbox opening on first click */
          .tiptap-gallery-nodeview:not(.ProseMirror-selectednode) .gallery-layout__item img {
            pointer-events: none;
          }

          /* Image Item Action Controls (Drag Handle + Delete) */
          .gallery-item-actions {
            display: none;
            position: absolute;
            top: 6px;
            right: 6px;
            align-items: center;
            gap: 4px;
            z-index: 10;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.15s ease;
          }
          .ProseMirror-selectednode .gallery-item-actions {
            display: flex;
          }
          .ProseMirror-selectednode .gallery-layout__item:hover .gallery-item-actions,
          .ProseMirror-selectednode .gallery-layout__item:focus-within .gallery-item-actions {
            opacity: 1;
            pointer-events: auto;
          }
          .gallery-layout[data-caption-position="overlay-top-right"] .gallery-item-actions {
            left: 6px;
            right: auto;
          }
          /* Desktop-clean: visually hidden until keyboard-focused, always shown on touch devices */
          .gallery-item-drag-handle {
            position: absolute;
            width: 1px;
            height: 1px;
            opacity: 0;
            overflow: hidden;
            border: 0;
            padding: 0;
            pointer-events: none;
            display: flex;
            background: rgba(20, 20, 20, 0.82);
            backdrop-filter: blur(6px);
            color: rgba(255, 255, 255, 0.9);
            border-radius: 50%;
            align-items: center;
            justify-content: center;
            cursor: grab;
            touch-action: none;
            user-select: none;
            -webkit-user-select: none;
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
            transition: background-color 0.15s, color 0.15s, transform 0.15s, opacity 0.15s;
          }
          .gallery-item-drag-handle:hover {
            background: rgba(35, 35, 35, 0.95);
            color: white;
            transform: scale(1.08);
          }
          .gallery-item-drag-handle:active {
            cursor: grabbing;
          }
          .gallery-item-drag-handle:focus,
          .gallery-item-drag-handle:focus-visible {
            position: static;
            width: 24px;
            height: 24px;
            opacity: 1;
            overflow: visible;
            border: 1px solid rgba(255, 255, 255, 0.16);
            pointer-events: auto;
            outline: 2px solid #3b82f6;
            outline-offset: 2px;
          }
          @media (hover: none), (pointer: coarse) {
            .ProseMirror-selectednode .gallery-item-actions {
              opacity: 1;
              pointer-events: auto;
            }
            .gallery-item-drag-handle {
              position: static;
              width: 24px;
              height: 24px;
              opacity: 1;
              overflow: visible;
              border: 1px solid rgba(255, 255, 255, 0.16);
              pointer-events: auto;
            }
          }
          .ProseMirror-selectednode .gallery-item-draggable,
          .ProseMirror-selectednode .gallery-item-draggable img {
            cursor: grab;
          }
          .gallery-dragging-active,
          .gallery-dragging-active .gallery-item-draggable,
          .gallery-dragging-active .gallery-item-draggable img,
          .gallery-dragging-active .gallery-item-drag-handle {
            cursor: grabbing;
          }
          .gallery-item-dragging {
            opacity: 0.3;
            transform: scale(0.96);
            transition: opacity 0.15s ease, transform 0.15s ease;
          }
          .gallery-item-drag-over {
            outline: 2px dashed rgba(59, 130, 246, 0.9);
            outline-offset: 2px;
            border-radius: var(--gallery-radius, 4px);
          }
          .gallery-track-dragging {
            scroll-snap-type: none;
          }
          .gallery-drag-ghost {
            position: fixed;
            top: 0;
            left: 0;
            pointer-events: none;
            z-index: 99999;
            margin: 0;
            opacity: 0.92;
            border-radius: var(--gallery-radius, 4px);
            box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
            overflow: hidden;
            will-change: transform;
          }
          .gallery-item-delete-btn {
            display: flex;
            width: 24px;
            height: 24px;
            background: #ef4444;
            color: white;
            border: none;
            border-radius: 50%;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 14px;
            line-height: 1;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
            transition: background-color 0.15s, transform 0.15s;
          }
          .gallery-item-delete-btn:hover { background: #dc2626; transform: scale(1.08); }

          .gallery-settings-panel {
            display: none; /* hidden by default */
            position: absolute;
            bottom: calc(100% + 8px);
            right: 0;
            z-index: 100;
            width: 100%;
            min-width: 260px;
            max-width: 600px;
            box-sizing: border-box;
            padding: 12px;
            gap: 16px;
            font-size: 12px;
            color: #ddd;
            font-family: inherit;
          }
          .gallery-settings-panel.open {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          }
          .settings-row {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
          }
          .settings-label { flex: 1 1 100px; }
          .settings-input, .settings-select {
            flex: 1 1 120px;
            max-width: 100%;
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.2);
            color: white;
            border-radius: 4px;
            padding: 4px 6px;
            font-size: 12px;
            outline: none;
          }
          .settings-input:focus, .settings-select:focus { border-color: rgba(255, 255, 255, 0.5); }
          .settings-checkbox { cursor: pointer; }
          .gallery-custom-dropdown {
            position: relative;
            flex: 1 1 120px;
            max-width: 100%;
          }
          .gallery-custom-dropdown-btn {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.2);
            color: white;
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 12px;
            outline: none;
            cursor: pointer;
            transition: all 0.2s;
          }
          .gallery-custom-dropdown-btn:hover {
            border-color: rgba(255, 255, 255, 0.5);
          }
          .gallery-custom-dropdown-btn svg {
            width: 14px;
            height: 14px;
            color: rgba(255, 255, 255, 0.5);
          }
          .gallery-custom-dropdown-menu {
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            margin-top: 4px;
            max-height: 200px;
            overflow-y: auto;
            background: #171717;
            border: 1px solid #262626;
            border-radius: 6px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
            z-index: 50;
            display: none;
          }
          .gallery-custom-dropdown-menu::-webkit-scrollbar {
            width: 4px;
          }
          .gallery-custom-dropdown-menu::-webkit-scrollbar-thumb {
            background-color: #525252;
            border-radius: 4px;
          }
          .gallery-custom-dropdown-item {
            width: 100%;
            text-align: left;
            padding: 6px 10px;
            font-size: 12px;
            background: none;
            border: none;
            color: #a3a3a3;
            cursor: pointer;
            transition: all 0.2s;
          }
          .gallery-custom-dropdown-item:hover, .gallery-custom-dropdown-item.active {
            background: rgba(255, 255, 255, 0.1);
            color: white;
          }
          .gallery-multi-alt-modal {
            position: absolute;
            top: calc(100% + 8px);
            right: 0;
            background: #171717;
            border: 1px solid #262626;
            border-radius: 6px;
            padding: 12px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
            z-index: 60;
            display: none;
            flex-direction: column;
            gap: 12px;
            width: 320px;
            max-height: 400px;
            overflow-y: auto;
          }
          .gallery-multi-alt-modal::-webkit-scrollbar {
            width: 4px;
          }
          .gallery-multi-alt-modal::-webkit-scrollbar-thumb {
            background-color: #525252;
            border-radius: 4px;
          }
          .gallery-alt-item {
            display: flex;
            gap: 10px;
            align-items: center;
          }
          .gallery-alt-item img {
            width: 48px;
            height: 48px;
            object-fit: cover;
            border-radius: 4px;
            background: #262626;
            flex-shrink: 0;
          }
          .gallery-alt-item input {
            flex-grow: 1;
            background: #262626;
            border: 1px solid #404040;
            color: white;
            padding: 6px 10px;
            border-radius: 4px;
            font-size: 12px;
            outline: none;
            min-width: 0;
          }
          .gallery-alt-item input:focus {
            border-color: #737373;
          }
          .gallery-modal-actions {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-top: 4px;
          }
          .gallery-modal-btn {
            background: #262626;
            border: 1px solid #404040;
            color: white;
            padding: 6px 12px;
            border-radius: 4px;
            font-size: 12px;
            cursor: pointer;
            outline: none;
          }
          .gallery-modal-btn:hover {
            background: #404040;
          }
          .gallery-modal-btn.primary {
            background: white;
            color: black;
            border-color: white;
          }
          .gallery-modal-btn.primary:hover {
            background: #e5e5e5;
          }
        `
        container.appendChild(style)

        toolbarWrapper = document.createElement('div')
        toolbarWrapper.className = 'gallery-toolbar-wrapper'
        toolbarWrapper.style.display = editor.isEditable ? '' : 'none'
        container.insertBefore(toolbarWrapper, galleryWrapper)

        // Global click listener to close custom dropdowns
        closeDropdownsOutside = (e: MouseEvent) => {
          const target = e.target as HTMLElement | null
          if (toolbarWrapper && (!target?.closest || !target.closest('.gallery-custom-dropdown'))) {
            const allMenus = toolbarWrapper.querySelectorAll('.gallery-custom-dropdown-menu')
            allMenus.forEach((m) => ((m as HTMLElement).style.display = 'none'))
          }
        }
        document.addEventListener('mousedown', closeDropdownsOutside)

        // Main Toolbar
        const mainToolbar = document.createElement('div')
        mainToolbar.className = 'gallery-toolbar-main'
        toolbarWrapper.appendChild(mainToolbar)

        // Create main buttons
        const btnScroll = document.createElement('button')
        btnScroll.className = 'gallery-toolbar-btn'
        btnScroll.textContent = 'Scroll'
        const btnGrid = document.createElement('button')
        btnGrid.className = 'gallery-toolbar-btn'
        btnGrid.textContent = 'Grid'
        const div1 = document.createElement('div')
        div1.className = 'gallery-toolbar-divider'
        const btnXS = document.createElement('button')
        btnXS.className = 'gallery-toolbar-btn'
        btnXS.textContent = 'XS'
        const btnS = document.createElement('button')
        btnS.className = 'gallery-toolbar-btn'
        btnS.textContent = 'S'
        const btnM = document.createElement('button')
        btnM.className = 'gallery-toolbar-btn'
        btnM.textContent = 'M'
        const btnL = document.createElement('button')
        btnL.className = 'gallery-toolbar-btn'
        btnL.textContent = 'L'
        const btnXL = document.createElement('button')
        btnXL.className = 'gallery-toolbar-btn'
        btnXL.textContent = 'XL'
        const div2 = document.createElement('div')
        div2.className = 'gallery-toolbar-divider'
        const btnSettings = document.createElement('button')
        btnSettings.className = 'gallery-toolbar-btn'
        btnSettings.textContent = '⚙️'

        const btnAddImage = document.createElement('button')
        btnAddImage.className = 'gallery-toolbar-btn'
        btnAddImage.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px;"><path d="M5 12h14"/><path d="M12 5v14"/></svg> Image`

        const sizeGroup = [div1, btnXS, btnS, btnM, btnL, btnXL, div2, btnAddImage]
        mainToolbar.append(btnScroll, btnGrid, ...sizeGroup, btnSettings)

        // Settings Panel
        const settingsPanel = document.createElement('div')
        settingsPanel.className = 'gallery-settings-panel'
        toolbarWrapper.appendChild(settingsPanel)

        // Toggle panel logic
        let isSettingsOpen = false
        btnSettings.addEventListener('click', (e) => {
          e.preventDefault()
          isSettingsOpen = !isSettingsOpen

          if (isSettingsOpen) {
            const rect = btnSettings.getBoundingClientRect()
            if (rect.top < 200) {
              settingsPanel.style.bottom = 'auto'
              settingsPanel.style.top = 'calc(100% + 8px)'
            } else {
              settingsPanel.style.top = 'auto'
              settingsPanel.style.bottom = 'calc(100% + 8px)'
            }
          }

          settingsPanel.classList.toggle('open', isSettingsOpen)
          btnSettings.classList.toggle('active', isSettingsOpen)
        })

        // Click outside to close
        closePanelOutside = (e: MouseEvent) => {
          if (
            isSettingsOpen &&
            toolbarWrapper &&
            !toolbarWrapper.contains(e.target as HTMLElement)
          ) {
            isSettingsOpen = false
            settingsPanel.classList.remove('open')
            btnSettings.classList.remove('active')
          }
        }
        document.addEventListener('mousedown', closePanelOutside)

        // Add Image Feature
        const altModal = document.createElement('div')
        altModal.className = 'gallery-multi-alt-modal'
        toolbarWrapper.appendChild(altModal)

        const fileInput = document.createElement('input')
        fileInput.type = 'file'
        fileInput.accept = 'image/*'
        fileInput.multiple = true
        fileInput.style.display = 'none'
        toolbarWrapper.appendChild(fileInput)

        btnAddImage.addEventListener('click', (e) => {
          e.preventDefault()
          fileInput.value = '' // Reset
          fileInput.click()
        })

        fileInput.addEventListener('change', async (e) => {
          const files = Array.from((e.target as HTMLInputElement).files || [])
          if (!files.length) return

          let imageUrls: string[] = []

          if (this.options.onUpload) {
            try {
              btnAddImage.style.opacity = '0.5'
              btnAddImage.style.pointerEvents = 'none'
              imageUrls = await this.options.onUpload(files)
            } catch (err) {
              console.error('[Gallery Layout] onUpload failed:', err)
              btnAddImage.style.opacity = '1'
              btnAddImage.style.pointerEvents = 'auto'
              return
            } finally {
              btnAddImage.style.opacity = '1'
              btnAddImage.style.pointerEvents = 'auto'
            }
          } else {
            console.warn(
              "[Gallery Layout] Warning: You are using local images without an 'onUpload' handler. " +
                'The images are converted to Base64, which is discouraged in production because it can heavily degrade editor performance and bloat your database. ' +
                "Please provide an 'onUpload' function in your GalleryExtension config."
            )
            imageUrls = await Promise.all(
              files.map((file) => {
                return new Promise<string>((resolve, reject) => {
                  const reader = new FileReader()
                  reader.onload = () => resolve(reader.result as string)
                  reader.onerror = reject
                  reader.readAsDataURL(file)
                })
              })
            )
          }

          // Build Alt Text Modal
          altModal.innerHTML = ''
          const inputs: HTMLInputElement[] = []

          const titleEl = document.createElement('div')
          titleEl.textContent = `Add Alt Text for ${files.length} image(s)`
          titleEl.style.color = 'white'
          titleEl.style.fontSize = '13px'
          titleEl.style.fontWeight = '600'
          titleEl.style.marginBottom = '4px'
          altModal.appendChild(titleEl)

          imageUrls.forEach((url) => {
            const row = document.createElement('div')
            row.className = 'gallery-alt-item'

            const img = document.createElement('img')
            img.src = url

            const input = document.createElement('input')
            input.type = 'text'
            input.placeholder = 'Enter alt text (required)...'
            inputs.push(input)

            row.appendChild(img)
            row.appendChild(input)
            altModal.appendChild(row)
          })

          const actions = document.createElement('div')
          actions.className = 'gallery-modal-actions'

          const btnCancel = document.createElement('button')
          btnCancel.className = 'gallery-modal-btn'
          btnCancel.textContent = 'Cancel'

          const btnSave = document.createElement('button')
          btnSave.className = 'gallery-modal-btn primary'
          btnSave.textContent = 'Add Images'

          btnCancel.addEventListener('click', (e) => {
            e.preventDefault()
            altModal.style.display = 'none'
          })

          btnSave.addEventListener('click', (e) => {
            e.preventDefault()

            // Validate all inputs
            let hasError = false
            inputs.forEach((inp) => {
              if (inp.value.trim() === '') {
                inp.style.borderColor = '#ef4444'
                hasError = true
              } else {
                inp.style.borderColor = '#404040'
              }
            })

            if (hasError) return

            const newImagesToAdd = imageUrls.map((url, idx) => ({
              src: url,
              alt: inputs[idx].value.trim(),
              title: '',
            }))

            // Prevent errors if node is destroyed while waiting for upload
            if (typeof getPos !== 'function' || getPos() === undefined) {
              altModal.style.display = 'none'
              return
            }

            const newImages = [...node.attrs.images, ...newImagesToAdd]
            editor.chain().updateAttributes(this.name, { images: newImages }).run()
            altModal.style.display = 'none'
          })

          actions.appendChild(btnCancel)
          actions.appendChild(btnSave)
          altModal.appendChild(actions)

          // Show modal
          altModal.style.display = 'flex'
          // Close settings panel if open
          isSettingsOpen = false
          settingsPanel.classList.remove('open')
          btnSettings.classList.remove('active')
        })

        // Helper to create setting row
        const createSettingRow = (labelText: string, el: HTMLElement) => {
          const row = document.createElement('div')
          row.className = 'settings-row'
          const label = document.createElement('div')
          label.className = 'settings-label'
          label.textContent = labelText
          row.append(label, el)
          return row
        }

        // Settings Controls (Inputs)
        const inpGap = document.createElement('input')
        inpGap.className = 'settings-input'
        inpGap.placeholder = 'e.g. 16px'
        const inpRadius = document.createElement('input')
        inpRadius.className = 'settings-input'
        inpRadius.placeholder = 'e.g. 8px'
        const inpRatio = document.createElement('input')
        inpRatio.className = 'settings-input'
        inpRatio.placeholder = 'e.g. 1/1'
        const inpCustomWidth = document.createElement('input')
        inpCustomWidth.className = 'settings-input'
        inpCustomWidth.placeholder = 'e.g. 360px'
        const inpColumns = document.createElement('input')
        inpColumns.className = 'settings-input'
        inpColumns.placeholder = 'e.g. 3 (number only)'
        inpColumns.type = 'number'
        const inpCaptionSize = document.createElement('input')
        inpCaptionSize.className = 'settings-input'
        inpCaptionSize.placeholder = 'e.g. 12px'

        // Captions Setup
        const chkCaptions = document.createElement('input')
        chkCaptions.type = 'checkbox'
        chkCaptions.className = 'settings-checkbox'

        // Helper for Custom Dropdown
        const createCustomDropdown = (
          options: { value: string; label: string }[],
          initialValue: string,
          onChange: (val: string) => void
        ) => {
          const container = document.createElement('div')
          container.className = 'gallery-custom-dropdown'

          const btn = document.createElement('button')
          btn.className = 'gallery-custom-dropdown-btn'

          const label = document.createElement('span')
          label.textContent = options.find((o) => o.value === initialValue)?.label || initialValue

          const icon = document.createElement('div')
          icon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`
          icon.style.display = 'flex'

          btn.appendChild(label)
          btn.appendChild(icon)

          const menu = document.createElement('div')
          menu.className = 'gallery-custom-dropdown-menu'

          const items: HTMLButtonElement[] = []
          options.forEach((opt) => {
            const item = document.createElement('button')
            item.className = 'gallery-custom-dropdown-item'
            if (opt.value === initialValue) item.classList.add('active')
            item.textContent = opt.label

            item.addEventListener('click', (e) => {
              e.preventDefault()
              e.stopPropagation()
              items.forEach((i) => i.classList.remove('active'))
              item.classList.add('active')
              label.textContent = opt.label
              menu.style.display = 'none'
              onChange(opt.value)
            })
            items.push(item)
            menu.appendChild(item)
          })

          btn.addEventListener('click', (e) => {
            e.preventDefault()
            e.stopPropagation()
            const isOpen = menu.style.display === 'block'
            const allMenus = toolbarWrapper?.querySelectorAll('.gallery-custom-dropdown-menu')
            if (allMenus) allMenus.forEach((m) => ((m as HTMLElement).style.display = 'none'))
            menu.style.display = isOpen ? 'none' : 'block'
          })

          container.appendChild(btn)
          container.appendChild(menu)

          return {
            element: container,
            setValue: (val: string) => {
              label.textContent = options.find((o) => o.value === val)?.label || val
              items.forEach((i) => i.classList.remove('active'))
              const activeOpt = options.find((o) => o.value === val)
              if (activeOpt) {
                const activeIndex = options.indexOf(activeOpt)
                if (items[activeIndex]) items[activeIndex].classList.add('active')
              }
            },
          }
        }

        // Align Setup
        const alignOpts = [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ]
        const customAlign = createCustomDropdown(alignOpts, node.attrs.align || 'left', (val) => {
          updateAttr('align', val || undefined)
        })

        // Pointer Setup
        const chkPointer = document.createElement('input')
        chkPointer.type = 'checkbox'
        chkPointer.className = 'settings-checkbox'
        const chkLightbox = document.createElement('input')
        chkLightbox.type = 'checkbox'
        chkLightbox.className = 'settings-checkbox'
        const chkLightboxNav = document.createElement('input')
        chkLightboxNav.type = 'checkbox'
        chkLightboxNav.className = 'settings-checkbox'
        const chkSnap = document.createElement('input')
        chkSnap.type = 'checkbox'
        chkSnap.className = 'settings-checkbox'

        const captionPositions = [
          { label: 'Default (Bottom Center)', value: '' },
          { label: 'Top Left', value: 'top-left' },
          { label: 'Top Center', value: 'top-center' },
          { label: 'Top Right', value: 'top-right' },
          { label: 'Bottom Left', value: 'bottom-left' },
          { label: 'Bottom Center', value: 'bottom-center' },
          { label: 'Bottom Right', value: 'bottom-right' },
          { label: 'Overlay Top Left', value: 'overlay-top-left' },
          { label: 'Overlay Top Center', value: 'overlay-top-center' },
          { label: 'Overlay Top Right', value: 'overlay-top-right' },
          { label: 'Overlay Bottom Left', value: 'overlay-bottom-left' },
          { label: 'Overlay Bottom Center', value: 'overlay-bottom-center' },
          { label: 'Overlay Bottom Right', value: 'overlay-bottom-right' },
        ]
        const customCaptionPos = createCustomDropdown(
          captionPositions,
          node.attrs.captionPosition || '',
          (val) => {
            updateAttr('captionPosition', val || undefined)
          }
        )

        const rowCustomWidth = createSettingRow('Custom Width', inpCustomWidth)
        const rowAlign = createSettingRow('Align', customAlign.element)
        const rowColumns = createSettingRow('Columns', inpColumns)
        const rowSnap = createSettingRow('Scroll Snap', chkSnap)
        const rowLightboxNav = createSettingRow('Lightbox Navigation', chkLightboxNav)

        settingsPanel.append(
          rowCustomWidth,
          rowAlign,
          createSettingRow('Gap', inpGap),
          createSettingRow('Radius', inpRadius),
          createSettingRow('Aspect Ratio', inpRatio),
          rowColumns,
          rowSnap,
          createSettingRow('Captions (On/Off)', chkCaptions),
          createSettingRow('Caption Size', inpCaptionSize),
          createSettingRow('Caption Position', customCaptionPos.element),
          createSettingRow('Hover Pointer', chkPointer),
          createSettingRow('Enable Lightbox', chkLightbox),
          rowLightboxNav
        )

        // Event Listeners for State Updates
        const updateAttr = (key: string, value: any) => {
          if (typeof getPos === 'function') {
            editor
              .chain()
              .updateAttributes(this.name, { [key]: value })
              .run()
          }
        }

        btnScroll.addEventListener('click', (e) => {
          e.preventDefault()
          updateAttr('layout', 'scroll')
        })
        btnGrid.addEventListener('click', (e) => {
          e.preventDefault()
          updateAttr('layout', 'grid')
        })
        btnXS.addEventListener('click', (e) => {
          e.preventDefault()
          if (btnXS.classList.contains('is-disabled')) return
          updateAttr('size', 'extra-small')
        })
        btnS.addEventListener('click', (e) => {
          e.preventDefault()
          if (btnS.classList.contains('is-disabled')) return
          updateAttr('size', 'small')
        })
        btnM.addEventListener('click', (e) => {
          e.preventDefault()
          if (btnM.classList.contains('is-disabled')) return
          updateAttr('size', 'medium')
        })
        btnL.addEventListener('click', (e) => {
          e.preventDefault()
          if (btnL.classList.contains('is-disabled')) return
          updateAttr('size', 'large')
        })
        btnXL.addEventListener('click', (e) => {
          e.preventDefault()
          if (btnXL.classList.contains('is-disabled')) return
          updateAttr('size', 'extra-large')
        })

        const debounceUpdate = (key: string, val: any) => {
          clearTimeout(timeouts[key])
          timeouts[key] = setTimeout(() => updateAttr(key, val), 400)
        }

        inpCustomWidth.addEventListener('input', () => {
          if (inpCustomWidth.classList.contains('is-disabled')) return
          debounceUpdate('size', inpCustomWidth.value || undefined)
        })
        inpGap.addEventListener('input', () => debounceUpdate('gap', inpGap.value || undefined))
        inpRadius.addEventListener('input', () =>
          debounceUpdate('radius', inpRadius.value || undefined)
        )
        inpRatio.addEventListener('input', () =>
          debounceUpdate('aspectRatio', inpRatio.value || undefined)
        )
        inpColumns.addEventListener('input', () => {
          const parsed = parseInt(inpColumns.value)
          debounceUpdate('columns', isNaN(parsed) ? undefined : parsed)
        })
        inpCaptionSize.addEventListener('input', () =>
          debounceUpdate('captionSize', inpCaptionSize.value || undefined)
        )

        chkCaptions.addEventListener('change', () => updateAttr('captions', chkCaptions.checked))
        chkPointer.addEventListener('change', () => updateAttr('pointer', chkPointer.checked))
        chkLightbox.addEventListener('change', () => updateAttr('lightbox', chkLightbox.checked))
        chkLightboxNav.addEventListener('change', () =>
          updateAttr('lightboxNavigation', chkLightboxNav.checked)
        )
        chkSnap.addEventListener('change', () => updateAttr('snap', chkSnap.checked))

        // Sync Function: Tiptap Attrs -> DOM State
        syncDOM = (attrs: Record<string, any>) => {
          btnScroll.classList.toggle('active', attrs.layout === 'scroll' || !attrs.layout)
          btnGrid.classList.toggle('active', attrs.layout === 'grid')

          const currentSize = attrs.size || 'medium'
          const isGrid = attrs.layout === 'grid'

          // Disabled state for Size buttons if Custom Columns is active
          const hasCustomColumns = isGrid && attrs.columns !== undefined && attrs.columns !== ''
          const sizeButtons = [btnXS, btnS, btnM, btnL, btnXL, inpCustomWidth]
          sizeButtons.forEach((btn) => {
            if (hasCustomColumns) {
              btn.classList.add('is-disabled')
              btn.style.pointerEvents = '' // Let the element receive hover events
              btn.title =
                'Size is disabled because Custom Columns is in use. Clear the Custom Columns field to re-enable it.'
            } else {
              btn.classList.remove('is-disabled')
              btn.style.pointerEvents = ''
              btn.title = ''
            }
          })
          inpCustomWidth.readOnly = hasCustomColumns

          btnXS.classList.toggle('active', currentSize === 'extra-small')
          btnS.classList.toggle('active', currentSize === 'small')
          btnM.classList.toggle('active', currentSize === 'medium')
          btnL.classList.toggle('active', currentSize === 'large')
          btnXL.classList.toggle('active', currentSize === 'extra-large')

          // Dynamic UI toggling based on Layout
          const isCustomSize = !['extra-small', 'small', 'medium', 'large', 'extra-large'].includes(
            currentSize
          )
          rowAlign.style.display = isGrid && isCustomSize ? 'flex' : 'none'
          rowColumns.style.display = isGrid ? 'flex' : 'none'
          rowSnap.style.display = !isGrid ? 'flex' : 'none'

          // Placeholder logic for Custom Width
          const presets: Record<string, string> = {
            'extra-small': 'e.g. 140px',
            small: 'e.g. 220px',
            medium: 'e.g. 360px',
            large: 'e.g. 520px',
            'extra-large': 'e.g. 720px',
          }
          inpCustomWidth.placeholder = presets[currentSize] || 'e.g. 360px'

          // Only update input values if they are NOT currently focused.
          if (document.activeElement !== inpCustomWidth) {
            inpCustomWidth.value = presets[currentSize] ? '' : currentSize
          }
          if (document.activeElement !== inpGap) inpGap.value = attrs.gap || ''
          if (document.activeElement !== inpRadius) inpRadius.value = attrs.radius || ''
          if (document.activeElement !== inpRatio) inpRatio.value = attrs.aspectRatio || ''
          if (document.activeElement !== inpColumns) inpColumns.value = attrs.columns || ''
          if (document.activeElement !== inpCaptionSize)
            inpCaptionSize.value = attrs.captionSize || ''

          chkCaptions.checked = !!attrs.captions
          chkPointer.checked = !!attrs.pointer
          chkLightbox.checked = !!attrs.lightbox
          chkLightboxNav.checked = !!attrs.lightboxNavigation
          rowLightboxNav.style.display = attrs.lightbox ? 'flex' : 'none'
          chkSnap.checked = attrs.snap !== false // snap is implicitly true by default in core

          customCaptionPos.setValue(attrs.captionPosition || '')
          customAlign.setValue(attrs.align || 'left')
        }

        syncDOM(node.attrs)
      }

      const clearSuppressClick = () => {
        if (suppressClickHandler) {
          galleryWrapper.removeEventListener('click', suppressClickHandler, true)
          suppressClickHandler = null
        }
        if (suppressClickTimer) {
          clearTimeout(suppressClickTimer)
          suppressClickTimer = null
        }
      }

      const suppressNextClick = () => {
        clearSuppressClick()
        suppressClickHandler = (clickEvent: MouseEvent) => {
          clickEvent.preventDefault()
          clickEvent.stopPropagation()
          clearSuppressClick()
        }
        galleryWrapper.addEventListener('click', suppressClickHandler, true)
        suppressClickTimer = setTimeout(clearSuppressClick, 50)
      }

      // Helper to render gallery
      const renderGallery = (attrs: Record<string, any>) => {
        // Cancel any active drag, disconnect existing observers, and destroy previous gallery instance before re-rendering
        cleanupActiveDrag?.()
        resizeObservers.forEach((obs) => obs.disconnect())
        resizeObservers.length = 0
        currentGallery?.destroy()
        currentGallery = null

        const options: GalleryOptions = {
          images: attrs.images,
          layout: attrs.layout,
          size: attrs.size,
          lightbox: attrs.lightbox
            ? attrs.lightboxNavigation
              ? { navigation: true }
              : true
            : false,
          pointer: attrs.pointer,
          gap: attrs.gap,
          radius: attrs.radius,
          aspectRatio: attrs.aspectRatio,
          captions: attrs.captions,
          captionPosition: attrs.captionPosition,
          captionSize: attrs.captionSize,
          columns: attrs.columns,
          snap: attrs.snap,
          align: attrs.align,
          lazyLoad: false, // MUST BE FALSE inside Tiptap to prevent the 0-height lazy-load rendering cancellation bug!
        }
        currentGallery = createGallery(galleryWrapper, options)

        if (editor.isEditable) {
          const items = Array.from(
            galleryWrapper.querySelectorAll<HTMLElement>('.gallery-layout__item')
          )
          const track = galleryWrapper.querySelector<HTMLElement>('.gallery-layout__track')

          const reorderImages = (fromIndex: number, toIndex: number) => {
            if (
              fromIndex === toIndex ||
              fromIndex < 0 ||
              toIndex < 0 ||
              fromIndex >= attrs.images.length ||
              toIndex >= attrs.images.length
            ) {
              return
            }
            const newImages = [...attrs.images]
            const [moved] = newImages.splice(fromIndex, 1)
            newImages.splice(toIndex, 0, moved)
            const pos = typeof getPos === 'function' ? getPos() : undefined
            if (typeof pos === 'number') {
              editor
                .chain()
                .setNodeSelection(pos)
                .updateAttributes(node.type.name, { images: newImages })
                .run()
            }
          }

          const findDropTargetIndex = (clientX: number, clientY: number): number | null => {
            if (typeof document.elementFromPoint === 'function') {
              const el = document.elementFromPoint(clientX, clientY)
              const hoveredItem = el?.closest?.('.gallery-layout__item') as HTMLElement | null
              if (hoveredItem && galleryWrapper.contains(hoveredItem)) {
                const idx = items.indexOf(hoveredItem)
                if (idx !== -1) return idx
              }
            }
            for (let i = 0; i < items.length; i++) {
              const rect = items[i].getBoundingClientRect()
              if (
                rect.width > 0 &&
                rect.height > 0 &&
                clientX >= rect.left &&
                clientX <= rect.right &&
                clientY >= rect.top &&
                clientY <= rect.bottom
              ) {
                return i
              }
            }
            return null
          }

          items.forEach((item, index) => {
            const img = item.querySelector('img')
            if (img) {
              item.style.position = 'relative'
              img.draggable = false

              const actionsEl = document.createElement('div')
              actionsEl.className = 'gallery-item-actions'

              if (attrs.images.length > 1) {
                item.classList.add('gallery-item-draggable')

                const dragHandle = document.createElement('button')
                dragHandle.type = 'button'
                dragHandle.className = 'gallery-item-drag-handle'
                dragHandle.title = 'Drag to reorder (or press ← / →)'
                dragHandle.setAttribute(
                  'aria-label',
                  'Drag to reorder image, or use Left and Right arrow keys'
                )
                dragHandle.innerHTML =
                  '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="2.5" r="1.1"/><circle cx="8.5" cy="2.5" r="1.1"/><circle cx="3.5" cy="6" r="1.1"/><circle cx="8.5" cy="6" r="1.1"/><circle cx="3.5" cy="9.5" r="1.1"/><circle cx="8.5" cy="9.5" r="1.1"/></svg>'

                dragHandle.addEventListener('keydown', (e) => {
                  if (e.key === 'ArrowLeft' && index > 0) {
                    e.preventDefault()
                    e.stopPropagation()
                    pendingFocusIndex = index - 1
                    reorderImages(index, index - 1)
                  } else if (e.key === 'ArrowRight' && index < attrs.images.length - 1) {
                    e.preventDefault()
                    e.stopPropagation()
                    pendingFocusIndex = index + 1
                    reorderImages(index, index + 1)
                  }
                })

                const initiateDrag = (e: PointerEvent, fromHandle: boolean) => {
                  if (e.pointerType === 'mouse' && e.button !== 0) return
                  const target = e.target as HTMLElement | null
                  if (!fromHandle) {
                    if (e.pointerType !== 'mouse') return
                    if (target?.closest('figcaption') || target?.closest('.gallery-item-actions')) {
                      return
                    }
                  } else {
                    e.preventDefault()
                    e.stopPropagation()
                  }

                  cleanupActiveDrag?.()

                  const startX = e.clientX
                  const startY = e.clientY
                  let lastClientX = startX
                  let lastClientY = startY
                  let hasStarted = false
                  let currentTargetIndex: number | null = null
                  let ghost: HTMLDivElement | null = null
                  let autoScrollRaf: number | null = null
                  let offsetX = 0
                  let offsetY = 0
                  const prevUserSelect = document.body.style.userSelect
                  const prevBodyCursor = document.body.style.cursor
                  const prevContainerDraggable = container.draggable
                  isPointerDownOnItem = true
                  container.draggable = false

                  const computeEdgeDelta = (
                    pos: number,
                    minBound: number,
                    maxBound: number,
                    edgeZone: number,
                    minSpeed: number,
                    maxSpeed: number
                  ): number => {
                    if (pos < minBound + edgeZone) {
                      const ratio = Math.min(1, Math.max(0, (minBound + edgeZone - pos) / edgeZone))
                      return -(minSpeed + ratio * (maxSpeed - minSpeed))
                    }
                    if (pos > maxBound - edgeZone) {
                      const ratio = Math.min(
                        1,
                        Math.max(0, (pos - (maxBound - edgeZone)) / edgeZone)
                      )
                      return minSpeed + ratio * (maxSpeed - minSpeed)
                    }
                    return 0
                  }

                  const findScrollableParent = (el: HTMLElement | null): HTMLElement | null => {
                    let current = el?.parentElement || null
                    while (
                      current &&
                      current !== document.body &&
                      current !== document.documentElement
                    ) {
                      const style = window.getComputedStyle(current)
                      if (
                        /(auto|scroll)/.test(style.overflowY) &&
                        current.scrollHeight > current.clientHeight + 1
                      ) {
                        return current
                      }
                      current = current.parentElement
                    }
                    return null
                  }

                  const updateTargetHighlight = (clientX: number, clientY: number) => {
                    const targetIdx = findDropTargetIndex(clientX, clientY)
                    currentTargetIndex = targetIdx
                    items.forEach((el, idx) => {
                      el.classList.toggle(
                        'gallery-item-drag-over',
                        targetIdx !== null && idx === targetIdx && idx !== index
                      )
                    })
                  }

                  const tickAutoScroll = () => {
                    autoScrollRaf = null
                    if (!hasStarted || !isDragActive) return

                    let scrolled = false

                    // 1. Vertical edge auto-scroll (scrollable parent container or window viewport)
                    const scrollableParent = findScrollableParent(container)
                    if (scrollableParent) {
                      const parentRect = scrollableParent.getBoundingClientRect()
                      const parentDeltaY = computeEdgeDelta(
                        lastClientY,
                        parentRect.top,
                        parentRect.bottom,
                        80,
                        4,
                        18
                      )
                      if (parentDeltaY !== 0) {
                        const prevTop = scrollableParent.scrollTop
                        scrollableParent.scrollTop += parentDeltaY
                        if (scrollableParent.scrollTop !== prevTop) {
                          scrolled = true
                        }
                      }
                    }

                    if (!scrolled) {
                      const viewportHeight =
                        window.innerHeight || document.documentElement.clientHeight || 0
                      if (viewportHeight > 0) {
                        const deltaY = computeEdgeDelta(lastClientY, 0, viewportHeight, 80, 4, 18)
                        if (deltaY !== 0) {
                          window.scrollBy?.(0, deltaY)
                          scrolled = true
                        }
                      }
                    }

                    // 2. Horizontal edge auto-scroll for Scroll layout track
                    if (attrs.layout !== 'grid' && track && track.scrollWidth > track.clientWidth) {
                      const trackRect = track.getBoundingClientRect()
                      const deltaX = computeEdgeDelta(
                        lastClientX,
                        trackRect.left,
                        trackRect.right,
                        56,
                        4,
                        16
                      )
                      if (deltaX !== 0) {
                        const prevLeft = track.scrollLeft
                        track.scrollLeft += deltaX
                        if (track.scrollLeft !== prevLeft) {
                          scrolled = true
                        }
                      }
                    }

                    if (scrolled) {
                      updateTargetHighlight(lastClientX, lastClientY)
                    }

                    autoScrollRaf = window.requestAnimationFrame(tickAutoScroll)
                  }

                  const activateDrag = (clientX: number, clientY: number) => {
                    if (hasStarted) return
                    hasStarted = true
                    isDragActive = true
                    lastClientX = clientX
                    lastClientY = clientY
                    document.body.style.userSelect = 'none'
                    document.body.style.cursor = 'grabbing'
                    container.classList.add('gallery-dragging-active')
                    window.getSelection?.()?.removeAllRanges()

                    const imgRect = img.getBoundingClientRect()
                    const width = imgRect.width || 120
                    const height = imgRect.height || 90
                    const hasRect = imgRect.width > 0 && imgRect.height > 0
                    offsetX = hasRect
                      ? Math.min(Math.max(startX - imgRect.left, 0), width)
                      : width / 2
                    offsetY = hasRect
                      ? Math.min(Math.max(startY - imgRect.top, 0), height)
                      : height / 2

                    ghost = document.createElement('div')
                    ghost.className = 'gallery-drag-ghost'
                    ghost.style.width = `${width}px`
                    ghost.style.height = `${height}px`
                    ghost.style.transform = `translate3d(${clientX - offsetX}px, ${clientY - offsetY}px, 0) scale(1.03)`

                    const ghostImg = img.cloneNode(false) as HTMLImageElement
                    ghostImg.style.width = '100%'
                    ghostImg.style.height = '100%'
                    ghostImg.style.objectFit = 'cover'
                    ghostImg.style.display = 'block'
                    ghostImg.draggable = false
                    ghost.appendChild(ghostImg)
                    document.body.appendChild(ghost)

                    item.classList.add('gallery-item-dragging')
                    track?.classList.add('gallery-track-dragging')
                    updateTargetHighlight(clientX, clientY)
                    if (autoScrollRaf === null) {
                      autoScrollRaf = window.requestAnimationFrame(tickAutoScroll)
                    }
                  }

                  const cleanup = () => {
                    if (autoScrollRaf !== null) {
                      window.cancelAnimationFrame(autoScrollRaf)
                      autoScrollRaf = null
                    }
                    window.removeEventListener('pointermove', onPointerMove)
                    window.removeEventListener('pointerup', onPointerUp)
                    window.removeEventListener('pointercancel', onPointerCancel)
                    window.removeEventListener('keydown', onKeyDown, true)
                    ghost?.remove()
                    ghost = null
                    item.classList.remove('gallery-item-dragging')
                    items.forEach((el) => el.classList.remove('gallery-item-drag-over'))
                    track?.classList.remove('gallery-track-dragging')
                    container.classList.remove('gallery-dragging-active')
                    container.draggable = prevContainerDraggable
                    document.body.style.userSelect = prevUserSelect
                    document.body.style.cursor = prevBodyCursor
                    isDragActive = false
                    isPointerDownOnItem = false
                    if (cleanupActiveDrag === cleanup) {
                      cleanupActiveDrag = null
                    }
                  }

                  const onPointerMove = (moveEvent: PointerEvent) => {
                    lastClientX = moveEvent.clientX
                    lastClientY = moveEvent.clientY

                    if (!hasStarted) {
                      const dist = Math.hypot(
                        moveEvent.clientX - startX,
                        moveEvent.clientY - startY
                      )
                      if (dist <= 6) return
                      activateDrag(moveEvent.clientX, moveEvent.clientY)
                    }

                    moveEvent.preventDefault()
                    if (ghost) {
                      ghost.style.transform = `translate3d(${moveEvent.clientX - offsetX}px, ${moveEvent.clientY - offsetY}px, 0) scale(1.03)`
                    }
                    updateTargetHighlight(moveEvent.clientX, moveEvent.clientY)
                  }

                  const onPointerUp = (upEvent: PointerEvent) => {
                    const didDrag = hasStarted
                    const targetIdx = didDrag
                      ? (findDropTargetIndex(upEvent.clientX, upEvent.clientY) ??
                        currentTargetIndex)
                      : null
                    cleanup()
                    if (didDrag) {
                      suppressNextClick()
                      if (targetIdx !== null && targetIdx !== index) {
                        reorderImages(index, targetIdx)
                      }
                    }
                  }

                  const onPointerCancel = () => {
                    cleanup()
                  }

                  const onKeyDown = (keyEvent: KeyboardEvent) => {
                    if (keyEvent.key === 'Escape') {
                      keyEvent.preventDefault()
                      keyEvent.stopPropagation()
                      cleanup()
                    }
                  }

                  cleanupActiveDrag = cleanup
                  window.addEventListener('pointermove', onPointerMove, { passive: false })
                  window.addEventListener('pointerup', onPointerUp)
                  window.addEventListener('pointercancel', onPointerCancel)
                  window.addEventListener('keydown', onKeyDown, true)

                  if (fromHandle) {
                    activateDrag(startX, startY)
                  }
                }

                dragHandle.addEventListener('pointerdown', (e) => initiateDrag(e, true))
                item.addEventListener('pointerdown', (e) => initiateDrag(e, false))
                // Prevent ProseMirror / browser native HTML5 drag on selected gallery items
                // (which otherwise fires pointercancel before our Pointer Events drag starts)
                item.addEventListener('mousedown', (e) => {
                  if (e.button !== 0) return
                  const target = e.target as HTMLElement | null
                  if (target?.closest('figcaption') || target?.closest('.gallery-item-actions')) {
                    return
                  }
                  if (container.classList.contains('ProseMirror-selectednode')) {
                    e.preventDefault()
                  }
                })
                item.addEventListener('dragstart', (e) => {
                  const target = e.target as HTMLElement | null
                  if (target?.closest('figcaption')) return
                  e.preventDefault()
                  e.stopPropagation()
                })

                actionsEl.appendChild(dragHandle)
              }

              const delBtn = document.createElement('button')
              delBtn.type = 'button'
              delBtn.innerHTML = '&times;'
              delBtn.className = 'gallery-item-delete-btn'
              delBtn.title = 'Delete image'
              delBtn.setAttribute('aria-label', 'Delete image')
              delBtn.onclick = (e) => {
                e.preventDefault()
                e.stopPropagation()
                const newImages = [...attrs.images]
                newImages.splice(index, 1)
                if (newImages.length === 0) {
                  if (typeof getPos === 'function') {
                    editor.commands.deleteRange({ from: getPos(), to: getPos() + node.nodeSize })
                  }
                } else {
                  const pos = typeof getPos === 'function' ? getPos() : undefined
                  if (typeof pos === 'number') {
                    editor
                      .chain()
                      .setNodeSelection(pos)
                      .updateAttributes(node.type.name, { images: newImages })
                      .run()
                  }
                }
              }
              actionsEl.appendChild(delBtn)
              item.appendChild(actionsEl)

              // Dynamically position the action controls exactly at the top of the image
              const ro = new ResizeObserver(() => {
                if (img) {
                  actionsEl.style.top = `${img.offsetTop + 6}px`
                }
              })
              ro.observe(item)
              resizeObservers.push(ro)

              let figcaption = item.querySelector('figcaption')

              if (!figcaption && attrs.captions !== false) {
                figcaption = document.createElement('figcaption')
                if (attrs.captionPosition?.startsWith('top')) {
                  item.insertBefore(figcaption, img)
                } else {
                  item.appendChild(figcaption)
                }
              }

              if (figcaption) {
                figcaption.setAttribute('contenteditable', 'true')
                figcaption.style.outline = 'none'
                figcaption.style.cursor = 'text'
                figcaption.dataset.placeholder = 'Enter caption...'
                if (!figcaption.textContent?.trim()) {
                  figcaption.style.minHeight = '1em'
                }

                figcaption.addEventListener('keydown', (e) => {
                  e.stopPropagation()
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    figcaption.blur()
                  }
                })

                figcaption.addEventListener('blur', () => {
                  const newText = figcaption.textContent?.trim() || ''
                  if (newText !== (attrs.images[index].title || '')) {
                    const newImages = [...attrs.images]
                    newImages[index].title = newText
                    if (typeof getPos === 'function') {
                      editor.chain().updateAttributes(node.type.name, { images: newImages }).run()
                    }
                  }
                })
              }
            }
          })

          if (pendingFocusIndex !== null) {
            const handles = galleryWrapper.querySelectorAll<HTMLButtonElement>(
              '.gallery-item-drag-handle'
            )
            handles[pendingFocusIndex]?.focus()
            pendingFocusIndex = null
          }
        }
      }

      renderGallery(node.attrs)

      let isEditableState = editor.isEditable
      let observer: MutationObserver | null = null

      if (editor.view && editor.view.dom) {
        observer = new MutationObserver(() => {
          if (editor.isEditable !== isEditableState) {
            isEditableState = editor.isEditable
            if (toolbarWrapper) {
              toolbarWrapper.style.display = isEditableState ? '' : 'none'
            }
            renderGallery(node.attrs)
          }
        })
        observer.observe(editor.view.dom, {
          attributes: true,
          attributeFilter: ['contenteditable'],
        })
      }

      return {
        dom: container,
        // CRITICAL FIX: Prevent Tiptap from stealing focus when interacting with our Settings Panel
        stopEvent: (event) => {
          if (isDragActive || (event.type === 'dragstart' && isPointerDownOnItem)) {
            return true
          }
          if (toolbarWrapper && toolbarWrapper.contains(event.target as HTMLElement)) {
            return true
          }
          // Prevent Tiptap from stealing focus or capturing Backspace/Enter in the editable caption or item controls
          const target = event.target as HTMLElement
          if (
            target &&
            target.closest &&
            (target.closest("figcaption[contenteditable='true']") ||
              target.closest('.gallery-item-actions'))
          ) {
            return true
          }
          // Prevent ProseMirror from starting native NodeSelection drag when dragging photos on desktop
          if (
            editor.isEditable &&
            target &&
            target.closest &&
            target.closest('.gallery-item-draggable') &&
            (event.type === 'dragstart' ||
              (event.type === 'mousedown' &&
                container.classList.contains('ProseMirror-selectednode')))
          ) {
            return true
          }
          return false
        },
        update: (updatedNode) => {
          if (updatedNode.type.name !== this.name) {
            return false
          }

          node = updatedNode
          renderGallery(node.attrs)

          if (syncDOM) {
            syncDOM(node.attrs)
          }

          return true
        },
        destroy: () => {
          cleanupActiveDrag?.()
          clearSuppressClick()
          currentGallery?.destroy()
          currentGallery = null
          if (closePanelOutside) {
            document.removeEventListener('mousedown', closePanelOutside)
          }
          if (closeDropdownsOutside) {
            document.removeEventListener('mousedown', closeDropdownsOutside)
          }
          Object.values(timeouts).forEach((t) => clearTimeout(t))
          if (observer) {
            observer.disconnect()
          }
          resizeObservers.forEach((obs) => obs.disconnect())
          resizeObservers.length = 0
        },
      }
    }
  },

  addCommands() {
    return {
      insertGallery:
        (images: GalleryImage[]) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: { images },
          })
        },
      setGalleryLayout:
        (layout: 'scroll' | 'grid') =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, { layout })
        },
      setGallerySize:
        (size: GallerySize) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, { size })
        },
    }
  },
})
