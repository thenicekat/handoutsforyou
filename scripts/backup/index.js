const { createClient } = require('@supabase/supabase-js')
const { writeFile, rename, rm } = require('node:fs/promises')
const { backupTable } = require('./table')
const dotenv = require('dotenv')

dotenv.config()

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('Error: Missing required environment variables.')
    process.exit(1)
}

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// Use stable ordering for tables without an id column.
const tablesToBackup = {
    course_reviews: ['created_at', 'course', 'prof', 'review'],
    course_resources: ['id'],
    course_grading: ['id'],
    higherstudies_resources: ['id'],
    placement_ctcs: ['company', 'academic_year', 'campus'],
    ps1_responses: ['id'],
    ps1_reviews: ['created_at', 'station', 'batch', 'review'],
    ps2_responses: ['id'],
    ps2_reviews: ['created_at', 'station', 'batch', 'review'],
    si_companies: [
        'year',
        'name',
        'roles',
        'eligibility',
        'cgpa_cutoff',
        'stipend',
        'otherdetails',
    ],
}

async function* backupContents() {
    yield `-- Backup created at ${new Date().toISOString()}\n`
    for (const [table, order] of Object.entries(tablesToBackup)) {
        console.log(`Fetching data for table: ${table}`)
        yield `\n-- Data for table ${table}\n`
        yield* backupTable(supabase, table, order)
    }
}

async function backupDatabase() {
    const filename = `backup_${Date.now()}.sql`
    const temporary = filename + '.partial'
    try {
        await writeFile(temporary, backupContents(), { mode: 0o600 })
        await rename(temporary, filename)
        console.log(`Backup completed successfully. File saved as ${filename}`)
    } catch (error) {
        await rm(temporary, { force: true })
        throw error
    }
}

backupDatabase().catch(error => {
    console.error('Error creating backup:', error)
    process.exitCode = 1
})
