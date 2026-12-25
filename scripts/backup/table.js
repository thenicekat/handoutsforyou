const quoteColumn = name => '"' + name.replaceAll('"', '""') + '"'

function insertStatement(table, row) {
    const columns = Object.keys(row).map(quoteColumn).join(', ')
    const values = Object.values(row)
        .map(value =>
            value === null ? 'NULL' : `'${String(value).replaceAll("'", "''")}'`
        )
        .join(', ')
    return `INSERT INTO ${quoteColumn(table)} (${columns}) VALUES (${values});`
}

// Supabase caps each response. Use the actual row count to advance, even
// when the configured cap is smaller than our requested page.
async function* backupTable(client, table, order) {
    let offset = 0
    let total
    do {
        const query = client
            .from(table)
            .select('*', offset ? {} : { count: 'exact' })
        for (const column of order) query.order(column)
        const { data, count, error } = await query.range(offset, offset + 999)
        if (error) throw new Error(`Failed to read ${table}: ${error.message}`)
        if (!offset) total = count
        if (total == null || (!data.length && offset < total)) {
            throw new Error(`Incomplete backup for ${table}`)
        }
        if (data.length)
            yield data.map(row => insertStatement(table, row)).join('\n') + '\n'
        offset += data.length
    } while (offset < total)
}

module.exports = { backupTable }
