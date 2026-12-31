import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import PostDetail from '@/components/PostDetail'
import { isArticleSlug } from '@/config/links'
import { getMetaConfig } from '@/config/meta'
import { Post } from '@/types'
import { googleDriveService } from '@/utils/googleDrive'
import ArrowLeftIcon from '@heroicons/react/24/outline/ArrowLeftIcon'
import type { GetStaticPaths, GetStaticProps } from 'next'
import Link from 'next/link'

export const getStaticPaths: GetStaticPaths = async () => {
    return {
        paths: [],
        fallback: 'blocking',
    }
}

export const getStaticProps: GetStaticProps = async ({ params }) => {
    const slug = params?.slug
    if (typeof slug !== 'string' || !isArticleSlug(slug))
        return { notFound: true }
    const post = await googleDriveService.getArticle(slug)
    if (!post) return { notFound: true, revalidate: 300 }
    return { props: { post }, revalidate: 3600 }
}

const PostPage = ({ post }: { post: Post }) => {
    const excerpt = post.content
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[#*`_>]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    const description =
        excerpt.length > 160
            ? excerpt.slice(0, 157).replace(/\s+\S*$/, '') + '…'
            : excerpt
    return (
        <>
            <Meta
                title={post.title}
                path={`/bitsofa/${post.slug}`}
                article={post}
                description={
                    description || getMetaConfig('bitsofa').description
                }
            />
            <Menu />
            <div className="text-white min-h-screen flex flex-col">
                <Link
                    href="/bitsofa"
                    className="btn btn-secondary w-auto mx-auto my-4"
                >
                    <ArrowLeftIcon className="h-5 w-5 mr-2" />
                    View all posts
                </Link>
                <main className="px-1 w-full flex-grow">
                    <PostDetail post={post} />
                </main>
            </div>
        </>
    )
}

export default PostPage
