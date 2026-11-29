import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand } from "@/components/sections/CtaBand";
import { Arrow } from "@/components/ui/Button";
import { PlaceholderTag } from "@/components/ui/Placeholder";
import { getPost, posts, type PostBlock } from "@/content/posts";
import { site } from "@/content/site";
import { formatDate } from "@/lib/format-date";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.published,
      images: [{ url: post.cover.src, width: post.cover.width, height: post.cover.height }],
    },
  };
}

function Block({ block }: { block: PostBlock }) {
  switch (block.type) {
    case "h2":
      return <h2 className="mt-14 text-h3 font-semibold first:mt-0">{block.text}</h2>;
    case "h3":
      return <h3 className="mt-10 text-xl font-semibold tracking-[-0.02em]">{block.text}</h3>;
    case "p":
      return <p className="mt-5">{block.text}</p>;
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        <List className="mt-5 grid gap-2.5">
          {block.items.map((item, i) => (
            <li key={i} className="flex gap-4">
              {block.type === "ol" ? (
                <span className="w-5 shrink-0 text-sm tabular-nums leading-[1.9] text-muted">{String(i + 1).padStart(2, "0")}</span>
              ) : (
                <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-ink/40" />
              )}
              <span>{item}</span>
            </li>
          ))}
        </List>
      );
    }
    case "img":
      return (
        <figure className="my-12">
          <Image src={block.src} alt={block.alt} width={block.width} height={block.height} sizes="(min-width: 768px) 720px, 100vw" className="w-full" />
        </figure>
      );
  }
}

export default async function PostPage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 2);
  const url = `${site.url}/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published,
    image: `${site.url}${post.cover.src}`,
    author: { "@type": "Organization", name: site.name, url: site.url },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    mainEntityOfPage: url,
    url,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <header className="container-x pb-12 pt-10 md:pb-16 md:pt-20">
        <nav aria-label="Breadcrumb" className="eyebrow flex flex-wrap items-center gap-3 text-muted">
          <Link href="/blog" className="link-underline hit-area hover:text-ink">Journal</Link>
          <span aria-hidden>/</span>
          <span>{post.category}</span>
          {post.needsReview && site.showPlaceholders && <PlaceholderTag className="ml-2">Source the figures before launch</PlaceholderTag>}
        </nav>
        <h1 className="mt-8 max-w-[22ch] text-h1 font-semibold">{post.title}</h1>
        <p className="eyebrow mt-8 flex flex-wrap gap-x-3 text-muted">
          <time dateTime={post.published}>{formatDate(post.published)}</time>
          <span aria-hidden>·</span>
          <span>{post.readingMinutes} min read</span>
        </p>
      </header>

      <div className="container-x">
        <div className="mx-auto max-w-5xl bg-paper-2">
          <Image
            src={post.cover.src}
            alt=""
            width={post.cover.width}
            height={post.cover.height}
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1100px) 1024px, 100vw"
            className="w-full"
          />
        </div>
      </div>

      <div className="container-x py-16 md:py-24">
        <div className="mx-auto max-w-[68ch] text-[1.12rem] leading-[1.7] text-ink/85">
          {post.body.map((b, i) => (
            <Block key={i} block={b} />
          ))}
        </div>
      </div>

      {more.length > 0 && (
        <section className="border-t border-line">
          <div className="container-x py-20 md:py-28">
            <div className="flex items-end justify-between gap-6">
              <h2 className="text-h2 font-semibold">Keep reading</h2>
              <Link href="/blog" className="group hidden items-center gap-3 font-medium md:flex">
                All posts <Arrow />
              </Link>
            </div>
            <ul className="mt-12 grid gap-10 md:grid-cols-2 md:gap-8">
              {more.map((p) => (
                <li key={p.slug}>
                  <Link href={`/blog/${p.slug}`} className="group block border-t border-ink pt-5">
                    <p className="eyebrow text-muted">{p.category}</p>
                    <h3 className="mt-3 text-h3 font-semibold">{p.title}</h3>
                    <span className="mt-4 inline-flex items-center gap-3 font-medium">
                      Read <Arrow />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand
        eyebrow="Your brand"
        title="Want this thinking applied to your brand?"
        body="Tell us where things stand. We'll come back with an honest take on what to fix first."
        primary={{ href: `/contact?type=growth&source=blog-${post.slug}`.slice(0, 200), label: "Discuss growth" }}
        secondary={{ href: "/9x-audit", label: "Run the free 9X Audit" }}
      />
    </article>
  );
}
