import { SiteHeader } from "@/components/layout/site-header"
import { MainLayout } from "@/components/layout/main-layout"
import { Footer } from "@/components/layout/footer"
import { PageIntro } from "@/components/layout/page-intro"

// What the /learn pages show when the questions database cannot be reached.
// The empty data-learn-unavailable element is how scripts/mark-learn-status.mjs
// tells, after a build, that /learn was built without data.
export function LearnUnavailable() {
  return (
    <>
      <SiteHeader />
      <MainLayout>
        <PageIntro
          eyebrow="Practice"
          title="Learn"
          description="The practice questions are temporarily unavailable. Please try again later."
        />
        <div hidden data-learn-unavailable />
      </MainLayout>
      <Footer />
    </>
  )
}
