import { useRef, useState } from "react"
import {
  FileText,
  Camera,
  Image,
  Music,
  MapPin,
  User,
  Loader2,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { uploadImage } from "@/lib/api"

interface AttachmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImageSent?: (content: string, imageUrl?: string) => void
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

export function AttachmentSheet({ open, onOpenChange, onImageSent }: AttachmentSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleGalleryClick = () => {
    fileInputRef.current?.click()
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
        <div className="grid grid-cols-3 gap-4 py-4">
          {options.map(({ label, icon: Icon, id }) => (
            <Button
              key={id}
              variant="outline"
              className="flex h-24 flex-col gap-2 rounded-xl bg-primary/5 hover:bg-primary/10 border-primary/20"
              onClick={() => (id === "gallery" ? handleGalleryClick() : onOpenChange(false))}
              disabled={id === "gallery" && uploading}
            >
              {id === "gallery" && uploading ? (
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              ) : (
                <Icon className="h-8 w-8 text-primary" />
              )}
              <span className="text-xs font-medium">{label}</span>
            </Button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
