import { FlatCompat } from '@eslint/eslintrc'

const compat = new FlatCompat()

const config = [
    {
        ignores: [
            '.next/**',
            'public/**',
            'next-env.d.ts',
            'out/**',
            'build/**',
        ],
    },
    ...compat.extends('next'),
]
export default config
