import {
  FileText,
  Camera,
  Image,
  Music,
  MapPin,
  User,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"

interface AttachmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const options = [
  { label: "Document", icon: FileText },
  { label: "Camera", icon: Camera },
  { label: "Gallery", icon: Image },
  { label: "Audio", icon: Music },
  { label: "Location", icon: MapPin },
  { label: "Contact", icon: User },
]

export function AttachmentSheet({ open, onOpenChange }: AttachmentSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="sr-only">Attach</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-3 gap-4 py-4">
          {options.map(({ label, icon: Icon }) => (
            <Button
              key={label}
              variant="outline"
              className="flex h-24 flex-col gap-2 rounded-xl bg-primary/5 hover:bg-primary/10 border-primary/20"
              onClick={() => onOpenChange(false)}
            >
              <Icon className="h-8 w-8 text-primary" />
              <span className="text-xs font-medium">{label}</span>
            </Button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
