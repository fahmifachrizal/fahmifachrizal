import { Github, Globe, Linkedin, Mail } from "lucide-react"
import { email, github, linkedin, website } from "@/lib/constant"

// Closing slide of the About presentation. Contact details come from
// lib/constant.ts, the same source as the home page's contact section.
export function ThankYou() {
  const host = website.replace(/^https?:\/\//, "")
  const link =
    "inline-flex items-center gap-3 text-lg underline-offset-[6px] decoration-1 hover:underline"

  return (
    <div className="flex flex-col justify-center gap-14 py-4">
      <h2 className="display text-6xl md:text-8xl">Thank you</h2>

      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <p className="eyebrow text-muted-foreground">Contact</p>
          <ul className="mt-5 space-y-3">
            <li>
              <a href={`mailto:${email}`} className={link}>
                <Mail aria-hidden className="size-5" strokeWidth={1.75} />
                {email}
              </a>
            </li>
            <li>
              <a href={linkedin} target="_blank" rel="noopener noreferrer" className={link}>
                <Linkedin aria-hidden className="size-5" strokeWidth={1.75} />
                LinkedIn
              </a>
            </li>
            <li>
              <a href={github} target="_blank" rel="noopener noreferrer" className={link}>
                <Github aria-hidden className="size-5" strokeWidth={1.75} />
                GitHub
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-muted-foreground">Website</p>
          <ul className="mt-5">
            <li>
              <a href={website} target="_blank" rel="noopener noreferrer" className={link}>
                <Globe aria-hidden className="size-5" strokeWidth={1.75} />
                {host}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
