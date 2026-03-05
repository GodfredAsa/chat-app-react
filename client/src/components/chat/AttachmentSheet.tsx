import { useRef, useState } from "react"
import {
  FileText,
  Camera,
  Image,
  Music,
  MapPin,
  User,
  Loader2,
  Mic,
  Square,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { uploadImage, uploadAudio } from "@/lib/api"

interface AttachmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImageSent?: (content: string, imageUrl?: string) => void
  onAudioSent?: (content: string, _imageUrl?: string, audioUrl?: string) => void
}

const options = [
  { label: "Document", icon: FileText, id: "document" },
  { label: "Camera", icon: Camera, id: "camera" },
  { label: "Gallery", icon: Image, id: "gallery" },
  { label: "Audio", icon: Music, id: "audio" },
  { label: "Location", icon: MapPin, id: "location" },
  { label: "Contact", icon: User, id: "contact" },
]

const IMAGE_ACCEPT = "image/jpeg,image/png,image/gif,image/webp"

export function AttachmentSheet({ open, onOpenChange, onImageSent, onAudioSent }: AttachmentSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [recording, setRecording] = useState(false)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const handleGalleryClick = () => {
    fileInputRef.current?.click()
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        if (chunksRef.current.length === 0 || !onAudioSent) {
          setRecording(false)
          return
        }
        const blob = new Blob(chunksRef.current, { type: "audio/webm" })
        const file = new File([blob], "voice.webm", { type: "audio/webm" })
        setUploading(true)
        try {
          const url = await uploadAudio(file)
          onAudioSent(" ", undefined, url)
          onOpenChange(false)
        } catch {
          // error handled by api
        } finally {
          setUploading(false)
          setRecording(false)
        }
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      setRecording(false)
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop()
      mediaRecorderRef.current = null
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !onImageSent) return
    const valid =
      !file.type ||
      IMAGE_ACCEPT.split(",").some((t) => file.type === t.trim()) ||
      /\.(jpe?g|png|gif|webp)$/i.test(file.name)
    if (!valid) return
    setUploading(true)
    try {
      const url = await uploadImage(file)
      onImageSent(" ", url)
      onOpenChange(false)
    } catch {
      // Error handled by api interceptor
    } finally {
      setUploading(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="sr-only">Attach</SheetTitle>
        </SheetHeader>
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          className="hidden"
          aria-hidden
          onChange={handleFileChange}
          disabled={uploading}
        />
        {recording ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <p className="text-sm text-muted-foreground">Recording voice message...</p>
            <Button
              variant="destructive"
              size="lg"
              onClick={stopRecording}
              disabled={uploading}
              className="rounded-full"
            >
              <Square className="h-6 w-6 mr-2" />
              Stop &amp; Send
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 py-4">
            {options.map(({ label, icon: Icon, id }) => (
              <Button
                key={id}
                variant="outline"
                className="flex h-24 flex-col gap-2 rounded-xl bg-primary/5 hover:bg-primary/10 border-primary/20"
                onClick={() => {
                  if (id === "gallery") handleGalleryClick()
                  else if (id === "audio") startRecording()
                  else onOpenChange(false)
                }}
                disabled={(id === "gallery" && uploading) || (id === "audio" && uploading)}
              >
                {id === "gallery" && uploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                ) : id === "audio" ? (
                  <Mic className="h-8 w-8 text-primary" />
                ) : (
                  <Icon className="h-8 w-8 text-primary" />
                )}
                <span className="text-xs font-medium">{label}</span>
              </Button>
            ))}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
