import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import { FontSize, TextStyle } from '@tiptap/extension-text-style'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react'
import { unggahGambar } from '../lib/cloudinary'
import { validasiGambar } from '../lib/gambar'
import { bersihkanHtml } from '../lib/materiHtml'

const BATAS_FILE = 15 * 1024 * 1024
const BATAS_GAMBAR = 8
const UKURAN_FONT = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px']

function TombolAlat({ aktif = false, disabled = false, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`grid h-8 w-8 place-items-center rounded-lg text-slate-600 transition hover:bg-white hover:text-navy-900 disabled:cursor-not-allowed disabled:opacity-30 ${
        aktif ? 'bg-brand-100 text-brand-700' : ''
      }`}
    >
      {children}
    </button>
  )
}

function Pemisah() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-slate-200" />
}

export default function EditorMateri({ value = '', onChange }) {
  const [memproses, setMemproses] = useState(false)
  const [error, setError] = useState('')
  const inputGambar = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: 'noopener noreferrer nofollow',
            target: '_blank',
          },
        },
      }),
      TextStyle,
      FontSize,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({
        inline: false,
        allowBase64: false,
        HTMLAttributes: { class: 'materi-gambar', loading: 'lazy' },
      }),
      Placeholder.configure({
        placeholder:
          'Tulis materi seperti di Word. Gunakan toolbar untuk bold, ukuran font, daftar, dan gambar.',
      }),
    ],
    content: bersihkanHtml(value || ''),
    editorProps: {
      attributes: {
        class: 'editor-materi-konten',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange?.(ed.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const html = value || ''
    if (editor.getHTML() !== html) {
      editor.commands.setContent(bersihkanHtml(html), { emitUpdate: false })
    }
  }, [editor, value])

  const status = useEditorState({
    editor,
    selector: ({ editor: ed }) => {
      if (!ed) return null
      return {
        bold: ed.isActive('bold'),
        italic: ed.isActive('italic'),
        underline: ed.isActive('underline'),
        strike: ed.isActive('strike'),
        bulletList: ed.isActive('bulletList'),
        orderedList: ed.isActive('orderedList'),
        blockquote: ed.isActive('blockquote'),
        alignLeft: !ed.isActive({ textAlign: 'center' }) && !ed.isActive({ textAlign: 'right' }),
        alignCenter: ed.isActive({ textAlign: 'center' }),
        alignRight: ed.isActive({ textAlign: 'right' }),
        h2: ed.isActive('heading', { level: 2 }),
        h3: ed.isActive('heading', { level: 3 }),
        link: ed.isActive('link'),
        fontSize: ed.getAttributes('textStyle').fontSize || '',
        bisaUndo: ed.can().undo(),
        bisaRedo: ed.can().redo(),
      }
    },
  }) ?? {}

  const pilihGambar = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !editor) return

    setError('')
    const jumlah = (editor.getHTML().match(/<img\b/gi) ?? []).length
    if (jumlah >= BATAS_GAMBAR) {
      setError(`Maksimal ${BATAS_GAMBAR} gambar per materi.`)
      return
    }

    setMemproses(true)
    try {
      validasiGambar(file, BATAS_FILE)
      const meta = await unggahGambar(file)
      editor
        .chain()
        .focus()
        .setImage({ src: meta.src, alt: meta.nama || 'Ilustrasi materi' })
        .run()
    } catch (err) {
      setError(err.message ?? 'Gagal mengunggah gambar.')
    } finally {
      setMemproses(false)
    }
  }

  const aturLink = () => {
    if (!editor) return
    const lama = editor.getAttributes('link').href ?? ''
    const url = window.prompt('Alamat link (contoh: https://...):', lama)
    if (url === null) return
    const bersih = url.trim()
    if (!bersih) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: bersih }).run()
  }

  if (!editor) {
    return (
      <div className="grid min-h-56 place-items-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-400">
        Memuat editor…
      </div>
    )
  }

  return (
    <div className="editor-materi overflow-hidden rounded-2xl border border-slate-200 bg-white focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50/90 p-2">
        <TombolAlat label="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={!status.bisaUndo}>
          <Undo2 size={15} />
        </TombolAlat>
        <TombolAlat label="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={!status.bisaRedo}>
          <Redo2 size={15} />
        </TombolAlat>

        <Pemisah />

        <TombolAlat
          label="Paragraf"
          aktif={editor.isActive('paragraph')}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow size={15} />
        </TombolAlat>
        <TombolAlat
          label="Heading 2"
          aktif={status.h2}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 size={16} />
        </TombolAlat>
        <TombolAlat
          label="Heading 3"
          aktif={status.h3}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 size={16} />
        </TombolAlat>

        <Pemisah />

        <select
          value={status.fontSize || ''}
          onChange={(e) => {
            const nilai = e.target.value
            if (nilai) editor.chain().focus().setFontSize(nilai).run()
            else editor.chain().focus().unsetFontSize().run()
          }}
          aria-label="Ukuran font"
          className="h-8 rounded-lg border border-slate-200 bg-white px-1.5 text-[11px] font-bold text-slate-600 outline-none focus:border-brand-400"
        >
          <option value="">Ukuran</option>
          {UKURAN_FONT.map((ukuran) => (
            <option key={ukuran} value={ukuran}>
              {ukuran.replace('px', '')}
            </option>
          ))}
        </select>

        <Pemisah />

        <TombolAlat label="Bold" aktif={status.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={15} />
        </TombolAlat>
        <TombolAlat label="Italic" aktif={status.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={15} />
        </TombolAlat>
        <TombolAlat label="Underline" aktif={status.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline size={15} />
        </TombolAlat>
        <TombolAlat label="Strikethrough" aktif={status.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough size={15} />
        </TombolAlat>

        <Pemisah />

        <TombolAlat
          label="Daftar poin"
          aktif={status.bulletList}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={16} />
        </TombolAlat>
        <TombolAlat
          label="Daftar bernomor"
          aktif={status.orderedList}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={16} />
        </TombolAlat>
        <TombolAlat
          label="Kutipan"
          aktif={status.blockquote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={15} />
        </TombolAlat>

        <Pemisah />

        <TombolAlat
          label="Rata kiri"
          aktif={status.alignLeft}
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft size={15} />
        </TombolAlat>
        <TombolAlat
          label="Rata tengah"
          aktif={status.alignCenter}
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter size={15} />
        </TombolAlat>
        <TombolAlat
          label="Rata kanan"
          aktif={status.alignRight}
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight size={15} />
        </TombolAlat>

        <Pemisah />

        <TombolAlat label="Link" aktif={status.link} onClick={aturLink}>
          <Link2 size={15} />
        </TombolAlat>
        <TombolAlat
          label="Hapus link"
          disabled={!status.link}
          onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
        >
          <Unlink size={15} />
        </TombolAlat>
        <TombolAlat
          label="Sisipkan gambar"
          disabled={memproses}
          onClick={() => inputGambar.current?.click()}
        >
          <ImagePlus size={16} />
        </TombolAlat>
        <TombolAlat
          label="Hapus format"
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
        >
          <RemoveFormatting size={15} />
        </TombolAlat>

        <input
          ref={inputGambar}
          type="file"
          accept="image/*"
          onChange={pilihGambar}
          className="hidden"
        />
      </div>

      <div className="relative">
        <EditorContent editor={editor} />
        {memproses && (
          <div className="absolute inset-0 grid place-items-center bg-white/75 backdrop-blur-[1px]">
            <span className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-brand-700 shadow-lg ring-1 ring-brand-100">
              <LoaderCircle size={16} className="animate-spin" /> Mengunggah gambar…
            </span>
          </div>
        )}
      </div>

      {error && (
        <p className="border-t border-rose-100 bg-rose-50 px-4 py-2 text-[11px] font-semibold text-rose-700">
          {error}
        </p>
      )}

      <p className="border-t border-slate-100 bg-slate-50/60 px-4 py-2 text-[10px] text-slate-400">
        Ctrl+B bold · Ctrl+I italic · Ctrl+U underline · gambar diunggah ke Cloudinary
      </p>
    </div>
  )
}
