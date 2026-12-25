import Menu from '@/components/Menu'
import Meta from '@/components/Meta'
import PostDetail from '@/components/PostDetail'
import { getMetaConfig } from '@/config/meta'
import { PostPageProps } from '@/types'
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
    try {
        const slug = params?.slug as string
        if (!slug) {
            return {
                props: {
                    post: null,
                },
                revalidate: 300,
            }
        }

        const post = await googleDriveService.getArticle(slug)
        if (!post) {
            return {
                props: {
                    post: null,
                },
                revalidate: 300,
            }
        }

        return {
            props: {
                post,
            },
            revalidate: 60 * 60 * 24 * 90, // Regenerate article every 90 days.
        }
    } catch (error) {
        console.error('Error fetching post:', error)
        return {
            props: {
                post: null,
            },
            revalidate: 300,
        }
    }
}

const PostPage = ({ post }: PostPageProps) => {
    if (!post) {
        return (
            <>
                <Meta title="Post not found | handoutsforyou." />
                <Menu />
                <div className="text-white min-h-screen pt-16 flex items-center justify-center">
                    <h1 className="text-4xl font-bold">Post not found</h1>
                </div>
            </>
        )
    }

    return (
        <>
            <Meta
                title={`${post.title} | handoutsforyou.`}
                keywords={getMetaConfig('bitsofa').keywords.concat(post.tags)}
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
