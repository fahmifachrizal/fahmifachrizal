import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { getPreps, getQuestion, getQuestions, orUnavailable, UNAVAILABLE_SLUG } from "@/lib/learn"
import { LearnUnavailable } from "@/components/learn/unavailable"
import { MDXRemote } from "next-mdx-remote/rsc"
import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import "katex/dist/katex.min.css"
import { mdxComponents } from "@/components/mdx-components"
import { SiteHeader } from "@/components/layout/site-header"
import { Footer } from "@/components/layout/footer"
import { FocusMode } from "@/components/learn/focus-mode"

export async function generateStaticParams() {
  const params = await orUnavailable(async () => {
    const params: { prep: string; questionId: string }[] = []
    for (const prep of await getPreps()) {
      for (const question of await getQuestions(prep.id)) {
        params.push({ prep: prep.id, questionId: question.slug })
      }
    }
    return params
  })
  return params ?? [{ prep: UNAVAILABLE_SLUG, questionId: UNAVAILABLE_SLUG }]
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ prep: string; questionId: string }>
}) {
  const { prep, questionId } = await params
  const question = await orUnavailable(() => getQuestion(prep, questionId))

  if (!question) {
    return {}
  }

  return {
    title: question.title,
    description: question.topic,
  }
}

export default async function QuestionPage({
  params,
}: {
  params: Promise<{ prep: string; questionId: string }>
}) {
  const { prep, questionId } = await params
  const loaded = await orUnavailable(async () => {
    const question = await getQuestion(prep, questionId)
    if (!question) return undefined
    const siblingQuestions = (await getQuestions(prep)).map((q) => ({
      slug: q.slug,
      topic: q.topic,
    }))
    return { question, siblingQuestions }
  })

  if (loaded === null) return <LearnUnavailable />
  if (!loaded) notFound()
  const { question, siblingQuestions } = loaded

  return (
    <>
      <SiteHeader />

      <div className="min-h-screen">
        <div className="border-b">
          <div className="page-container py-4">
            <Link
              href={`/learn/${prep}`}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
              Back to {question.prep.toUpperCase()}
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          <article className="w-full border p-6 md:p-12">
            <FocusMode
              prep={prep}
              currentSlug={question.slug}
              currentTopic={question.topic}
              questions={siblingQuestions}
            >
              <header className="mb-8">
                <div className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  <span>{question.topic}</span>
                  <span>•</span>
                  <span className="capitalize">{question.difficulty}</span>
                </div>
                <h1 className="display text-3xl md:text-4xl lg:text-5xl">
                  {question.title}
                </h1>
              </header>

              <div className="prose prose-neutral prose-sm sm:prose-base max-w-none">
                <MDXRemote
                  source={question.content}
                  components={mdxComponents}
                  options={{
                    mdxOptions: {
                      remarkPlugins: [remarkMath],
                      rehypePlugins: [rehypeKatex],
                    },
                  }}
                />
              </div>
            </FocusMode>
          </article>
        </div>
      </div>

      <Footer />
    </>
  )
}
