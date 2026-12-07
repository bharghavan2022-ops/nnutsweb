import Image from "next/image";
import Link from "next/link";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { posts } from "@/content/posts";
import { site } from "@/content/site";
import { formatDate } from "@/lib/format-date";
import { pageMetadata } from "@/lib/seo/metadata";
import { blogCollection, breadcrumb, graph, webPage } from "@/lib/seo/schema";

const DESCRIPTION =
  "Notes from NNUTS Media on brand strategy, content, SEO and growth marketing for Chennai businesses, written for founders and marketing teams.";

export const metadata = pageMetadata({ title: "Journal: Marketing Insights for Chennai Brands", description: DESCRIPTION, path: "/blog" });

export default function BlogIndex() {
  const [lead, ...rest] = posts;

  return (
    <>
      <JsonLd
        data={graph(
          webPage("/blog", { name: `${site.name} Journal`, description: DESCRIPTION, type: "CollectionPage", breadcrumb: true }),
          breadcrumb("/blog", [{ name: "Journal", path: "/blog" }]),
          blogCollection(),
        )}
      />
      <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
        <div className="grid-12 gap-y-8">
          <p className="eyebrow col-span-12 text-muted md:col-span-3">Journal</p>
          <div className="col-span-12 md:col-span-9">
            <h1 className="max-w-[14ch] text-h1 font-semibold">
              What we&rsquo;re <span className="serif-accent">thinking about.</span>
            </h1>
            <p className="mt-6 max-w-[52ch] text-lead text-muted">
              Brand strategy, content, SEO and growth — written for founders and marketing teams in Chennai.
            </p>
          </div>
        </div>

        <h2 className="sr-only">Posts</h2>
        {lead && (
          <Reveal className="mt-14 md:mt-20">
            <Link href={`/blog/${lead.slug}`} className="group grid-12 gap-y-6">
              <div className="col-span-12 overflow-hidden bg-paper-2 md:col-span-7">
                <Image
                  src={lead.cover.src}
                  alt=""
                  width={lead.cover.width}
                  height={lead.cover.height}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(min-width: 768px) 58vw, 100vw"
                  className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
              </div>
              <div className="col-span-12 flex flex-col justify-end md:col-span-5 md:pl-6">
                <PostMeta category={lead.category} published={lead.published} minutes={lead.readingMinutes} />
                <h3 className="mt-4 text-h2 font-semibold">{lead.title}</h3>
                <p className="mt-4 text-lead text-muted">{lead.excerpt}</p>
              </div>
            </Link>
          </Reveal>
        )}

        <ul className="mt-16 grid gap-x-8 gap-y-14 md:mt-24 md:grid-cols-2">
          {rest.map((p, i) => (
            <Reveal as="li" key={p.slug} delay={(i % 2) * 80}>
              <Link href={`/blog/${p.slug}`} className="group block">
                <div className="overflow-hidden bg-paper-2">
                  <Image
                    src={p.cover.src}
                    alt=""
                    width={p.cover.width}
                    height={p.cover.height}
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className="aspect-[3/2] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-5">
                  <PostMeta category={p.category} published={p.published} minutes={p.readingMinutes} />
                  <h3 className="mt-3 text-h3 font-semibold">{p.title}</h3>
                </div>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>

      <CtaBand
        eyebrow="Your brand"
        title="Rather we just did it for you?"
        body="Tell us where your marketing stands today. We'll come back with an honest take on what to fix first."
        primary={{ href: "/contact?type=growth&source=blog", label: "Discuss growth" }}
        secondary={{ href: "/9x-audit", label: "Run the free 9X Audit" }}
      />
    </>
  );
}

function PostMeta({ category, published, minutes }: { category: string; published: string; minutes: number }) {
  return (
    <p className="eyebrow flex flex-wrap gap-x-3 text-muted">
      <span>{category}</span>
      <span aria-hidden>·</span>
      <time dateTime={published}>{formatDate(published)}</time>
      <span aria-hidden>·</span>
      <span>{minutes} min read</span>
    </p>
  );
}
