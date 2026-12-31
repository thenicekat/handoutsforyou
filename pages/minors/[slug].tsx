import { minorSlug } from '@/config/links'
import minorData from '@/config/minor_programs.json'
import type { GetStaticPropsContext } from 'next'
import Minors, { getStaticProps as getIndexProps } from './index'

export function getStaticPaths() {
    return {
        paths: minorData.minors.map(({ name }) => ({
            params: { slug: minorSlug(name) },
        })),
        fallback: false,
    }
}

export function getStaticProps({ params }: GetStaticPropsContext) {
    return { props: { ...getIndexProps().props, slug: params!.slug } }
}

export default Minors
